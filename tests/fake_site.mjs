// A fake network for hermetic tests. It answers from a table and never opens a socket.
import { readFile } from "node:fs/promises";

/**
 * Builds a fetch function backed by an in-memory table of files.
 */
export class FakeSite {
  /**
   * Build a fake fetch.
   *
   * :param files: Map of absolute URL to a string body, an object (sent as JSON), or
   *   {status, body, headers}.
   * :param options: {cors: header value or null, log: array that receives each request}.
   * :return: A fetch function. Unknown URLs answer 404.
   */
  static fetch(files, options = {}) {
    const cors = options.cors === undefined ? "*" : options.cors;
    return async (url, init = {}) => {
      options.log?.push({ url: String(url), method: init.method ?? "GET" });
      const entry = files[String(url)];
      if (entry === undefined) {
        return FakeSite.response(String(url), 404, "not found", cors);
      }
      if (entry instanceof Error) {
        throw entry;
      }
      if (typeof entry === "function") {
        return entry(init);
      }
      const spec = entry && entry.body !== undefined && entry.status !== undefined ? entry : { status: 200, body: entry };
      const body = typeof spec.body === "string" ? spec.body : JSON.stringify(spec.body);
      return FakeSite.response(String(url), spec.status, body, cors, spec.headers);
    };
  }

  /**
   * Build a Response with a url, which the browser sets after redirects.
   *
   * :param url: The final URL.
   * :param status: HTTP status.
   * :param body: Body text.
   * :param cors: Access-Control-Allow-Origin value or null.
   * :param headers: Extra headers.
   * :return: A Response.
   */
  static response(url, status, body, cors, headers = {}) {
    const response = new Response(status === 204 ? null : body, {
      status: status,
      headers: { ...(cors ? { "access-control-allow-origin": cors } : {}), ...headers },
    });
    Object.defineProperty(response, "url", { value: url });
    return response;
  }

  /**
   * A well-formed site at an origin, with every discovery file.
   *
   * :param origin: The origin, such as https://good.test.
   * :param overrides: Manifest fields to replace.
   * :return: A files table.
   */
  static goodSite(origin, overrides = {}) {
    const manifest = {
      brand: "Good",
      networks: [{ name: "good", front_man: "good_front", hocon: "./good.network.json" }],
      allowed_peers: [],
      peer_policy: { mode: "closed", deny_origins: [], note: "none" },
      agent_mcp: { protocol: "nsdeploy-agent-mcp/v1" },
      actions: { agentTools: ["get_state"] },
      ...overrides,
    };
    return {
      [`${origin}/agent-manifest.json`]: manifest,
      [`${origin}/good.network.json`]: { tools: [{ name: "good_front", instructions: "Help visitors." }] },
      [`${origin}/agent-mcp.json`]: { available: false },
      [`${origin}/.well-known/nsdeploy.json`]: { ok: true },
      [`${origin}/.well-known/nsdeploy-agent.json`]: { ok: true },
    };
  }

  /**
   * Serve this repository's own published files at an origin.
   *
   * :param origin: The origin to pretend to be.
   * :return: A promise of a files table.
   */
  static async repoSite(origin) {
    const root = new URL("../", import.meta.url);
    const read = async (path) => readFile(new URL(path, root), "utf8");
    return {
      [`${origin}/agent-manifest.json`]: await read("agent-manifest.json"),
      [`${origin}/site_sentinel.network.json`]: await read("site_sentinel.network.json"),
      [`${origin}/agent-mcp.json`]: await read("agent-mcp.json"),
      [`${origin}/.well-known/nsdeploy.json`]: await read(".well-known/nsdeploy.json"),
      [`${origin}/.well-known/nsdeploy-agent.json`]: await read(".well-known/nsdeploy-agent.json"),
    };
  }
}
