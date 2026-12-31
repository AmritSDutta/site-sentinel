// Turns what a user typed into the origin and folder site-sentinel inspects.
// Only https is allowed, plus http on this computer for local development.

/**
 * Parses and validates inspection targets.
 */
export class Target {
  /**
   * Hosts where plain http is allowed.
   */
  static LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

  /**
   * File names that mark the end of a site folder in a pasted address.
   */
  static MANIFEST_FILE = "agent-manifest.json";

  /**
   * Say whether a host is a loopback host.
   *
   * :param hostname: A URL hostname.
   * :return: True for localhost, 127.0.0.1 and [::1].
   */
  static isLoopback(hostname) {
    return Target.LOOPBACK_HOSTS.includes(hostname);
  }

  /**
   * Parse a user-supplied address.
   *
   * The address may be an origin, a page, a folder, or the manifest file itself. The
   * result's base is the folder that should hold agent-manifest.json.
   *
   * :param input: The address text.
   * :return: {ok: true, origin, base, manifestUrl} or {ok: false, reason}.
   */
  static parse(input) {
    if (typeof input !== "string" || input.trim() === "") {
      return { ok: false, reason: "Enter the address of the site to check." };
    }
    let url;
    try {
      url = new URL(input.trim());
    } catch {
      return { ok: false, reason: "That is not a valid URL." };
    }
    if (url.username || url.password) {
      return { ok: false, reason: "Addresses with a user name or password are not allowed." };
    }
    const loopback = Target.isLoopback(url.hostname);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) {
      return { ok: false, reason: "Only https addresses are allowed (http only on localhost)." };
    }
    url.hash = "";
    url.search = "";
    let path = url.pathname;
    const last = path.slice(path.lastIndexOf("/") + 1);
    if (last !== "") {
      path = last.includes(".") ? path.slice(0, path.lastIndexOf("/") + 1) : `${path}/`;
    }
    url.pathname = path;
    const base = url.href;
    return {
      ok: true,
      origin: url.origin,
      base: base,
      manifestUrl: new URL(Target.MANIFEST_FILE, base).href,
    };
  }
}
