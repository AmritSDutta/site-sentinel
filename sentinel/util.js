// Small helpers shared by the checks.

/**
 * Helpers for handling untrusted text.
 */
export class Util {
  /**
   * Make an untrusted string safe to echo in a report: no control characters, short, quoted.
   *
   * :param value: Any value.
   * :param max: Longest result before an ellipsis.
   * :return: A JSON-quoted, truncated string.
   */
  static safe(value, max = 80) {
    // eslint-disable-next-line no-control-regex
    const text = String(value).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, " ");
    return JSON.stringify(text.length > max ? `${text.slice(0, max)}…` : text);
  }

  /**
   * Walk a JSON value and list every string with its path.
   *
   * :param value: The JSON value.
   * :param path: The path so far.
   * :param out: The list to fill.
   * :return: A list of {path, key, text}.
   */
  static strings(value, path = "$", out = [], key = "") {
    if (typeof value === "string") {
      out.push({ path: path, key: key, text: value });
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => Util.strings(item, `${path}[${index}]`, out, key));
    } else if (value && typeof value === "object") {
      for (const [name, item] of Object.entries(value)) {
        Util.strings(item, `${path}.${name}`, out, name);
      }
    }
    return out;
  }

  /**
   * Parse a string as an origin if it is an absolute http(s) URL.
   *
   * :param text: Candidate text.
   * :return: The URL object or null.
   */
  static url(text) {
    try {
      const url = new URL(text);
      return url.protocol === "http:" || url.protocol === "https:" ? url : null;
    } catch {
      return null;
    }
  }

  /**
   * Pick the worse of statuses in order.
   *
   * :param values: Values from best to worst order given by ranking.
   * :param ranking: The order, best first.
   * :return: The worst value, or the first ranking value for an empty list.
   */
  static worst(values, ranking) {
    let index = 0;
    for (const value of values) {
      index = Math.max(index, ranking.indexOf(value));
    }
    return ranking[index];
  }
}
