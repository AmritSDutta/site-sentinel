// Gathers the target's public files. Only GET, and only from the target's own origin.
import { Http } from "./http.js";

/**
 * Reads the files the checks need and returns them as plain data.
 */
export class Collector {
  static MAX_NETWORKS = 8;

  /**
   * Read the manifest, its network files, agent-mcp.json and the .well-known files.
   *
   * :param target: A Target.parse result with ok true.
   * :param options: Options for Http.getText.
   * :return: A promise of {target, manifest, networks, mcp, wellKnown, protocol}.
   */
  static async collect(target, options = {}) {
    const manifest = await Collector.readJson(target.manifestUrl, options);
    const manifestJson = Collector.isObject(manifest.json) ? manifest.json : null;
    const networks = manifestJson ? await Collector.readNetworks(manifestJson, target, options) : [];
    const mcp = await Collector.readJson(new URL("agent-mcp.json", target.base).href, options);
    const protocol = manifestJson ? Collector.protocolOf(manifestJson) : null;
    const wellKnown = [];
    if (protocol) {
      for (const name of [`${protocol}.json`, `${protocol}-agent.json`]) {
        const url = new URL(`.well-known/${name}`, target.base).href;
        wellKnown.push({ name: name, ...(await Collector.readJson(url, options)) });
      }
    }
    return {
      target: target,
      manifest: { ...manifest, json: manifestJson },
      networks: networks,
      mcp: mcp,
      wellKnown: wellKnown,
      protocol: protocol,
    };
  }

  /**
   * Fetch a URL and parse it as JSON.
   *
   * :param url: The address.
   * :param options: Options for Http.getText.
   * :return: A promise of an Http result plus parsed (true when JSON parsed) and json.
   */
  static async readJson(url, options) {
    const result = await Http.getText(url, options);
    const parsed = result.ok ? Http.parseJson(result.text) : { ok: false, value: null };
    return { ...result, parsed: parsed.ok, json: parsed.value };
  }

  /**
   * Read each network file the manifest names, from the target's origin only.
   *
   * :param manifest: The parsed manifest.
   * :param target: The target.
   * :param options: Options for Http.getText.
   * :return: A promise of a list of {name, frontMan, ref, url, external, invalid, ...result}.
   */
  static async readNetworks(manifest, target, options) {
    const entries = Array.isArray(manifest.networks) ? manifest.networks.slice(0, Collector.MAX_NETWORKS) : [];
    const out = [];
    for (const entry of entries) {
      const item = {
        name: typeof entry?.name === "string" ? entry.name : "",
        frontMan: typeof entry?.front_man === "string" ? entry.front_man : "",
        ref: typeof entry?.hocon === "string" ? entry.hocon : "",
        url: "",
        external: false,
        invalid: false,
      };
      let url = null;
      try {
        url = item.ref ? new URL(item.ref, target.manifestUrl) : null;
      } catch {
        url = null;
      }
      if (!item.name || !item.frontMan || !url) {
        item.invalid = true;
        out.push(item);
        continue;
      }
      item.url = url.href;
      if (url.origin !== target.origin) {
        item.external = true;
        out.push(item);
        continue;
      }
      out.push({ ...item, ...(await Collector.readJson(item.url, options)) });
    }
    return out;
  }

  /**
   * Work out the protocol name from the manifest, such as "nsdeploy".
   *
   * :param manifest: The parsed manifest.
   * :return: The protocol name or null.
   */
  static protocolOf(manifest) {
    for (const value of [manifest.agent_mcp?.protocol, manifest.linking?.protocol]) {
      const match = typeof value === "string" ? /^([a-z0-9_]+)-(?:agent-mcp|link)\/v\d+$/i.exec(value) : null;
      if (match) {
        return match[1];
      }
    }
    return null;
  }

  /**
   * Say whether a value is a plain object.
   *
   * :param value: Any value.
   * :return: True for a non-null, non-array object.
   */
  static isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
}
