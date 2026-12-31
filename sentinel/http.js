// A bounded, read-only GET. It never throws: every failure becomes a result.

/**
 * Fetches text over GET with a timeout, a size cap and a same-origin redirect rule.
 */
export class Http {
  static DEFAULT_TIMEOUT_MS = 10000;
  static DEFAULT_MAX_BYTES = 1000000;

  /**
   * Fetch one URL as text.
   *
   * :param url: The address to read.
   * :param options: {fetch, timeoutMs, maxBytes}. fetch defaults to globalThis.fetch.
   * :return: A promise of {url, ok, status, headers, text, error, message}. error is one of
   *   "network", "timeout", "too_large", "redirect" or "http" (a non-2xx status), or null.
   */
  static async getText(url, options = {}) {
    const doFetch = options.fetch ?? globalThis.fetch;
    const timeoutMs = options.timeoutMs ?? Http.DEFAULT_TIMEOUT_MS;
    const maxBytes = options.maxBytes ?? Http.DEFAULT_MAX_BYTES;
    const result = { url: url, ok: false, status: 0, headers: null, text: "", error: null, message: "" };
    if (typeof doFetch !== "function") {
      return Http.fail(result, "network", "No fetch function is available.");
    }
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      const response = await doFetch(url, {
        method: "GET",
        signal: controller.signal,
        credentials: "omit",
        cache: "no-store",
        redirect: "follow",
      });
      result.status = response.status;
      result.headers = response.headers ?? null;
      if (response.url && new URL(response.url).origin !== new URL(url).origin) {
        return Http.fail(result, "redirect", "The address redirected to another origin.");
      }
      if (!response.ok) {
        return Http.fail(result, "http", `HTTP ${response.status}.`);
      }
      const declared = Number(response.headers?.get?.("content-length"));
      if (Number.isFinite(declared) && declared > maxBytes) {
        return Http.fail(result, "too_large", "The file is larger than the size limit.");
      }
      const text = await response.text();
      if (text.length > maxBytes) {
        return Http.fail(result, "too_large", "The file is larger than the size limit.");
      }
      result.text = text;
      result.ok = true;
      return result;
    } catch (error) {
      if (timedOut) {
        return Http.fail(result, "timeout", "The request timed out.");
      }
      return Http.fail(result, "network", "The request was blocked or the host is unreachable.");
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Record a failure on a result.
   *
   * :param result: The result object.
   * :param error: The error code.
   * :param message: A fixed, human-readable message.
   * :return: The same result.
   */
  static fail(result, error, message) {
    result.ok = false;
    result.error = error;
    result.message = message;
    return result;
  }

  /**
   * Parse JSON text without throwing.
   *
   * :param text: The text.
   * :return: {ok: true, value} or {ok: false}.
   */
  static parseJson(text) {
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch {
      return { ok: false, value: null };
    }
  }
}
