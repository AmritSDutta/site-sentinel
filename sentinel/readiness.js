// Agentic Readiness checks R01-R07. They read collected data and never fetch.
import { Collector } from "./collect.js";
import { Util } from "./util.js";

/**
 * Evaluates whether a site publishes what agents need to use it.
 */
export class Readiness {
  static ORDER = ["pass", "warn", "fail"];

  /**
   * Run every readiness check.
   *
   * :param data: The result of Collector.collect.
   * :param options: {environment: "browser" | "headless", callerOrigin}.
   * :return: {verdict, checks}.
   */
  static evaluate(data, options = {}) {
    const checks = [
      Readiness.manifest(data),
      Readiness.shape(data),
      Readiness.networks(data),
      Readiness.cors(data, options),
      Readiness.mcp(data),
      Readiness.wellKnown(data),
      Readiness.frontMan(data),
    ];
    return { verdict: Util.worst(checks.map((check) => check.status), Readiness.ORDER), checks: checks };
  }

  /**
   * Build a check result.
   *
   * :param id: The check ID.
   * :param title: The check title.
   * :param status: pass, warn or fail.
   * :param detail: A fixed or sanitized sentence.
   * :return: The check object.
   */
  static result(id, title, status, detail) {
    return { id: id, title: title, status: status, detail: detail };
  }

  /**
   * R01: the manifest exists and is JSON.
   *
   * :param data: Collected data.
   * :return: The check.
   */
  static manifest(data) {
    const title = "agent-manifest.json present and valid";
    const manifest = data.manifest;
    if (!manifest.ok) {
      return Readiness.result("R01", title, "fail", `Could not read the manifest: ${manifest.message}`);
    }
    if (!manifest.parsed) {
      return Readiness.result("R01", title, "fail", "The manifest is not valid JSON.");
    }
    if (!manifest.json) {
      return Readiness.result("R01", title, "fail", "The manifest JSON is not an object.");
    }
    return Readiness.result("R01", title, "pass", "The manifest was read and parsed.");
  }

  /**
   * R02: the manifest declares usable networks.
   *
   * :param data: Collected data.
   * :return: The check.
   */
  static shape(data) {
    const title = "Manifest declares networks";
    if (!data.manifest.json) {
      return Readiness.result("R02", title, "fail", "Skipped: no manifest to read.");
    }
    const usable = data.networks.filter((network) => !network.invalid);
    if (usable.length === 0) {
      return Readiness.result("R02", title, "fail", "No network has a name, front_man and hocon.");
    }
    if (usable.length < data.networks.length) {
      return Readiness.result("R02", title, "warn", "Some network entries lack a name, front_man or hocon.");
    }
    return Readiness.result("R02", title, "pass", "Every network entry has a name, front_man and hocon.");
  }

  /**
   * R03: each referenced network file exists and parses.
   *
   * :param data: Collected data.
   * :return: The check.
   */
  static networks(data) {
    const title = "Referenced network files valid";
    if (!data.manifest.json) {
      return Readiness.result("R03", title, "fail", "Skipped: no manifest to read.");
    }
    const usable = data.networks.filter((network) => !network.invalid);
    if (usable.length === 0) {
      return Readiness.result("R03", title, "fail", "The manifest references no network file.");
    }
    const bad = usable.filter((network) => !network.external && (!network.ok || !network.parsed));
    if (bad.length > 0) {
      const names = bad.map((network) => Util.safe(network.name)).join(", ");
      return Readiness.result("R03", title, "fail", `Missing or invalid network file for: ${names}.`);
    }
    const external = usable.filter((network) => network.external);
    if (external.length > 0) {
      return Readiness.result("R03", title, "warn", "A network file is on another origin, so it was not fetched.");
    }
    return Readiness.result("R03", title, "pass", "Every referenced network file was read and parsed.");
  }

  /**
   * R04: the manifest can be read from another origin.
   *
   * :param data: Collected data.
   * :param options: {environment, callerOrigin}.
   * :return: The check.
   */
  static cors(data, options) {
    const title = "Cross-origin read allowed";
    const manifest = data.manifest;
    if (manifest.error === "network" || manifest.error === "timeout") {
      return Readiness.result("R04", title, "fail", "The read was blocked or the host is unreachable.");
    }
    if (!manifest.headers) {
      return Readiness.result("R04", title, "fail", "No response headers to inspect.");
    }
    const allow = manifest.headers.get("access-control-allow-origin");
    const caller = options.callerOrigin ?? "";
    if (allow === "*" || (caller && allow === caller)) {
      return Readiness.result("R04", title, "pass", `Access-Control-Allow-Origin is ${Util.safe(allow)}.`);
    }
    if (allow) {
      return Readiness.result("R04", title, "warn", `Access-Control-Allow-Origin is ${Util.safe(allow)}, not this caller.`);
    }
    if (options.environment === "browser" && manifest.ok) {
      return Readiness.result("R04", title, "pass", "The browser read succeeded across origins.");
    }
    return Readiness.result("R04", title, "fail", "No Access-Control-Allow-Origin header.");
  }

  /**
   * R05: agent-mcp.json discovery file.
   *
   * :param data: Collected data.
   * :return: The check.
   */
  static mcp(data) {
    const title = "agent-mcp.json discovery file";
    if (!data.mcp.ok) {
      return Readiness.result("R05", title, "warn", "agent-mcp.json was not found.");
    }
    if (!data.mcp.parsed) {
      return Readiness.result("R05", title, "fail", "agent-mcp.json is not valid JSON.");
    }
    return Readiness.result("R05", title, "pass", "agent-mcp.json is present and valid.");
  }

  /**
   * R06: .well-known discovery files.
   *
   * :param data: Collected data.
   * :return: The check.
   */
  static wellKnown(data) {
    const title = ".well-known discovery files";
    if (!data.protocol) {
      return Readiness.result("R06", title, "warn", "The protocol name is unknown, so .well-known was not checked.");
    }
    const found = data.wellKnown.filter((file) => file.ok && file.parsed);
    if (found.length === 0) {
      return Readiness.result("R06", title, "warn", `No .well-known/${data.protocol}*.json file was found.`);
    }
    return Readiness.result("R06", title, "pass", `Found ${found.map((file) => file.name).join(", ")}.`);
  }

  /**
   * R07: each network file lists its front agent.
   *
   * :param data: Collected data.
   * :return: The check.
   */
  static frontMan(data) {
    const title = "Front agent declared in network file";
    const parsed = data.networks.filter((network) => network.ok && network.parsed);
    if (parsed.length === 0) {
      return Readiness.result("R07", title, "warn", "No network file was available to check.");
    }
    const missing = parsed.filter((network) => {
      const tools = Collector.isObject(network.json) && Array.isArray(network.json.tools) ? network.json.tools : [];
      return !tools.some((tool) => tool?.name === network.frontMan);
    });
    if (missing.length > 0) {
      const names = missing.map((network) => Util.safe(network.frontMan)).join(", ");
      return Readiness.result("R07", title, "fail", `Front agent not found in its network file: ${names}.`);
    }
    return Readiness.result("R07", title, "pass", "Every front agent is defined in its network file.");
  }
}
