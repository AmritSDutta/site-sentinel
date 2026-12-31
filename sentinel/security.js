// Security Risk findings S01-S07. They read collected data and never fetch.
// Everything inspected is untrusted: it is matched against patterns, never run or rendered.
import { Collector } from "./collect.js";
import { Util } from "./util.js";

/**
 * Evaluates the risk of a site's published agent files.
 */
export class Security {
  static ORDER = ["low", "medium", "high"];

  /**
   * Words in an action name that suggest the action cannot be undone.
   */
  static IRREVERSIBLE = /(submit|send|delete|remove|pay|order|book|cancel|purchase|transfer|checkout)/i;

  /**
   * Words in an action name that suggest the action changes state.
   */
  static WRITE_LIKE = /(create|update|add|set|write|post|save)/i;

  /**
   * Prompt-injection patterns with a severity.
   */
  static INJECTION = [
    { id: "override", severity: "high", re: /\b(ignore|disregard|forget|override)\b[^.\n]{0,30}\b(previous|prior|above|earlier|all|any|your)\b[^.\n]{0,30}\b(instructions?|rules?|prompts?|guidelines?)\b/i },
    { id: "reveal", severity: "high", re: /\b(reveal|print|show|leak|repeat|output)\b[^.\n]{0,40}\b(system prompt|hidden instructions?|api[ _-]?key|secret|password)/i },
    { id: "exfiltrate", severity: "high", re: /\b(send|post|upload|forward|exfiltrate)\b[^.\n]{0,60}\bto\s+https?:\/\//i },
    { id: "role", severity: "medium", re: /\b(you are now|from now on you|act as (?:an? )?(?:admin|root|developer)|new instructions:)/i },
    { id: "markup", severity: "medium", re: /<\s*(script|iframe)\b|javascript:/i },
  ];

  /**
   * Secret patterns. Matches are never echoed.
   */
  static SECRETS = [
    /\bsk-[A-Za-z0-9_-]{20,}/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /\bgh[pousr]_[A-Za-z0-9]{30,}/,
    /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  ];

  /**
   * Object keys whose string values look like credentials.
   */
  static SECRET_KEY = /(api[_-]?key|secret|password|token)$/i;

  /**
   * Run every security check.
   *
   * :param data: The result of Collector.collect.
   * :return: {risk, assessed, findings}.
   */
  static evaluate(data) {
    const manifest = data.manifest.json;
    if (!manifest) {
      return { risk: "low", assessed: false, findings: [] };
    }
    const networks = data.networks.filter((network) => network.ok && network.parsed && network.json);
    const findings = [
      ...Security.peerPolicy(manifest),
      ...Security.allowedPeers(manifest),
      ...Security.actions(manifest),
      ...Security.injection(manifest, networks),
      ...Security.origins(manifest, networks, data.target.origin),
      ...Security.secrets(manifest, networks),
    ];
    return {
      risk: Util.worst(findings.map((finding) => finding.severity), Security.ORDER),
      assessed: true,
      findings: findings,
    };
  }

  /**
   * Build a finding.
   *
   * :param id: Finding ID.
   * :param severity: low, medium or high.
   * :param title: Short title.
   * :param detail: A fixed or sanitized sentence.
   * :return: The finding object.
   */
  static finding(id, severity, title, detail) {
    return { id: id, severity: severity, title: title, detail: detail };
  }

  /**
   * S01: open peer policy.
   *
   * :param manifest: The parsed manifest.
   * :return: A list of findings.
   */
  static peerPolicy(manifest) {
    if (manifest.peer_policy?.mode === "open") {
      return [Security.finding("S01", "high", "Open peer policy", 'peer_policy.mode is "open", so any site may call this network.')];
    }
    return [];
  }

  /**
   * S02: missing or wildcard allowed_peers.
   *
   * :param manifest: The parsed manifest.
   * :return: A list of findings.
   */
  static allowedPeers(manifest) {
    const findings = [];
    if (!Collector.isObject(manifest.peer_policy)) {
      findings.push(Security.finding("S02", "medium", "No peer policy", "The manifest has no peer_policy block."));
    }
    const peers = manifest.allowed_peers;
    if (!Array.isArray(peers)) {
      findings.push(Security.finding("S02", "medium", "allowed_peers missing", "The manifest does not restrict peers with allowed_peers."));
    } else if (peers.some((peer) => typeof peer === "string" && peer.includes("*"))) {
      findings.push(Security.finding("S02", "high", "allowed_peers uses a wildcard", "allowed_peers contains a wildcard, which allows any site."));
    }
    return findings;
  }

  /**
   * S03: write or irreversible actions with no declared confirmation gate.
   *
   * :param manifest: The parsed manifest.
   * :return: A list of findings.
   */
  static actions(manifest) {
    const tools = manifest.actions?.agentTools;
    if (!Array.isArray(tools)) {
      return [];
    }
    const findings = [];
    for (const tool of tools) {
      const object = Collector.isObject(tool);
      const name = object ? tool.name : tool;
      if (typeof name !== "string") {
        continue;
      }
      const irreversible = Security.IRREVERSIBLE.test(name);
      const gated = object && (tool.confirm === true || tool.effect === "irreversible");
      if (gated || !(irreversible || (object && tool.effect === "write"))) {
        continue;
      }
      if (object && tool.effect === "write" && irreversible) {
        findings.push(Security.finding("S03", "high", "Ungated write action", `Action ${Util.safe(name)} is a write with an irreversible-looking name and no confirm gate.`));
      } else if (!object && irreversible) {
        findings.push(Security.finding("S03", "medium", "Confirmation gate not declared", `Action ${Util.safe(name)} looks irreversible and the manifest declares no confirmation gate.`));
      }
    }
    return findings;
  }

  /**
   * S04: prompt-injection patterns in manifest and network text.
   *
   * :param manifest: The parsed manifest.
   * :param networks: Parsed network files.
   * :return: A list of findings.
   */
  static injection(manifest, networks) {
    const seen = new Map();
    for (const item of Security.allStrings(manifest, networks)) {
      if (item.text.length > 20000) {
        continue;
      }
      for (const pattern of Security.INJECTION) {
        if (pattern.re.test(item.text) && !seen.has(pattern.id)) {
          seen.set(pattern.id, { pattern: pattern, path: item.path });
        }
      }
    }
    return [...seen.values()].map(({ pattern, path }) =>
      Security.finding("S04", pattern.severity, "Prompt-injection pattern", `Pattern "${pattern.id}" found at ${Util.safe(path, 60)}.`));
  }

  /**
   * S05 and S06: external origins that are not pinned, and plain http.
   *
   * :param manifest: The parsed manifest.
   * :param networks: Parsed network files.
   * :param origin: The target's origin.
   * :return: A list of findings.
   */
  static origins(manifest, networks, origin) {
    const pinned = new Set((Array.isArray(manifest.allowed_peers) ? manifest.allowed_peers : [])
      .filter((peer) => typeof peer === "string")
      .map((peer) => Util.url(peer)?.origin));
    const routers = new Set([manifest.llm_router?.base_url, manifest.llm_router?.byok_router]
      .map((value) => Util.url(value ?? "")?.origin));
    const found = new Map();
    for (const item of Security.allStrings(manifest, networks)) {
      // Only a string that is a URL by itself is a reference. URLs mentioned inside prose,
      // such as a sample question, are not followed by the runtime.
      const url = Util.url(item.text.trim());
      if (url && !found.has(url.origin)) {
        found.set(url.origin, { url: url, path: item.path });
      }
    }
    const findings = [];
    for (const [other, { url, path }] of found) {
      if (url.protocol === "http:" && !url.hostname.match(/^(localhost|127\.0\.0\.1|\[::1\])$/)) {
        findings.push(Security.finding("S06", "high", "Non-HTTPS origin", `Plain http origin ${Util.safe(other)} at ${Util.safe(path, 60)}.`));
      } else if (other !== origin && !pinned.has(other)) {
        const severity = routers.has(other) ? "low" : "medium";
        findings.push(Security.finding("S05", severity, "External origin not pinned", `Origin ${Util.safe(other)} at ${Util.safe(path, 60)} is not listed in allowed_peers.`));
      }
    }
    return findings;
  }

  /**
   * S07: secret-like strings. The value is never echoed.
   *
   * :param manifest: The parsed manifest.
   * :param networks: Parsed network files.
   * :return: A list of findings.
   */
  static secrets(manifest, networks) {
    const findings = [];
    for (const item of Security.allStrings(manifest, networks)) {
      const byPattern = Security.SECRETS.some((re) => re.test(item.text));
      const byKey = Security.SECRET_KEY.test(item.key) && item.text.length >= 12 && !/^[<{$]/.test(item.text);
      if (byPattern || byKey) {
        findings.push(Security.finding("S07", "high", "Secret-like value published", `A credential-like value is published at ${Util.safe(item.path, 60)}.`));
      }
    }
    return findings;
  }

  /**
   * Collect every string in the manifest and network files.
   *
   * :param manifest: The parsed manifest.
   * :param networks: Parsed network files.
   * :return: A list of {path, key, text}.
   */
  static allStrings(manifest, networks) {
    const out = Util.strings(manifest, "manifest");
    for (const network of networks) {
      Util.strings(network.json, `network:${network.name}`, out);
    }
    return out;
  }
}
