// Entry point: inspect a site and return two independent verdicts.
import { Collector } from "./collect.js";
import { Readiness } from "./readiness.js";
import { Security } from "./security.js";
import { Target } from "./target.js";

/**
 * Runs a full, read-only inspection.
 */
export class Inspector {
  /**
   * Inspect a site.
   *
   * :param input: The site address.
   * :param options: {fetch, timeoutMs, maxBytes, environment, callerOrigin, now}.
   *   environment is "browser" or "headless"; it defaults to "browser" when a window exists.
   * :return: A promise of {ok: true, report} or {ok: false, reason}. Bad input is a refusal.
   */
  static async inspect(input, options = {}) {
    const target = Target.parse(input);
    if (!target.ok) {
      return { ok: false, reason: target.reason };
    }
    const environment = options.environment ?? (typeof window === "undefined" ? "headless" : "browser");
    const data = await Collector.collect(target, options);
    const readiness = Readiness.evaluate(data, { environment: environment, callerOrigin: options.callerOrigin });
    const security = Security.evaluate(data);
    const now = options.now ? options.now() : new Date();
    return {
      ok: true,
      report: {
        target: target.base,
        checkedAt: now.toISOString(),
        readiness: readiness,
        security: security,
      },
    };
  }
}
