// The read actions site-sentinel offers. The page-local module and the bridge module both
// use these definitions, so the assistant and other sites get the same behavior.
import { Catalog } from "./catalog.js";
import { Inspector } from "./inspect.js";
import { Target } from "./target.js";

/**
 * Builds action definitions for the runtime's action registry.
 */
export class SentinelActions {
  /**
   * Describe both actions.
   *
   * :param extra: Fields merged into each definition, such as availability and callerOrigins.
   * :param inspectOptions: Options passed to Inspector.inspect, such as a fake fetch in tests.
   * :param policy: {selfOnly: true} lets a caller inspect only its own origin. The bridge
   *   sets it, so a partner site can check itself and nothing else.
   * :return: A list of action definitions.
   */
  static definitions(extra = {}, inspectOptions = {}, policy = {}) {
    const selfOnly = policy.selfOnly === true;
    return [
      {
        name: "inspect_site",
        description: selfOnly
          ? "Inspect the calling site itself with no model call: url must be on the calling site's own origin, any other address is refused. Reads agent-manifest.json, its network files and discovery files with GET requests only. Returns two separate verdicts: Agentic Readiness (pass, warn or fail, with itemized checks) and Security Risk (low, medium or high, with findings). Changes nothing. If it returns ok false, pass on the reason."
          : "Inspect a website's published agent files with no model call. Reads agent-manifest.json, its network files and discovery files with GET requests only. Returns two separate verdicts: Agentic Readiness (pass, warn or fail, with itemized checks) and Security Risk (low, medium or high, with findings). Changes nothing. Call it when the visitor gives a site address to check. If it returns ok false, pass on the reason.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["url"],
          properties: {
            url: {
              type: "string",
              minLength: 1,
              maxLength: 2048,
              description: selfOnly
                ? "The calling site's own address, on its own origin."
                : "The https address of the site to inspect, as the visitor gave it. http works only for localhost.",
            },
          },
        },
        execute: (args, context = {}) => SentinelActions.inspectSite(args, inspectOptions, selfOnly ? context.callerOrigin : null, selfOnly),
        ...extra,
      },
      {
        name: "list_checks",
        description: "List every check site-sentinel runs, with its ID and title. Call it when the visitor asks what is checked. Changes nothing.",
        effect: "read",
        inputSchema: { type: "object", additionalProperties: false, properties: {} },
        execute: () => ({ ok: true, checks: Catalog.list() }),
        ...extra,
      },
    ];
  }

  /**
   * Run an inspection for the agent.
   *
   * With selfOnly, the target must be on callerOrigin. The bridge takes callerOrigin from the
   * browser's postMessage event, so the calling page cannot choose it.
   *
   * :param args: The validated arguments with url.
   * :param options: Options for Inspector.inspect.
   * :param callerOrigin: The calling page's origin, or null.
   * :param selfOnly: True to refuse every target that is not on callerOrigin.
   * :return: A promise of {ok: true, report} or {ok: false, reason}.
   */
  static async inspectSite(args, options, callerOrigin = null, selfOnly = false) {
    if (selfOnly) {
      const refusal = SentinelActions.selfOnlyRefusal(args.url, callerOrigin);
      if (refusal) {
        return { ok: false, reason: refusal };
      }
    }
    return Inspector.inspect(args.url, options);
  }

  /**
   * Say why a partner may not inspect a target, or null when it may.
   *
   * :param url: The requested target.
   * :param callerOrigin: The calling page's origin.
   * :return: A refusal reason, or null.
   */
  static selfOnlyRefusal(url, callerOrigin) {
    if (typeof callerOrigin !== "string" || callerOrigin === "") {
      return "Site Sentinel could not tell which site is asking, so it checked nothing.";
    }
    const target = Target.parse(url);
    if (!target.ok) {
      return target.reason;
    }
    if (target.origin !== callerOrigin) {
      return `Site Sentinel checks only the site that asks, ${callerOrigin}. It did not check ${target.origin}.`;
    }
    return null;
  }

  /**
   * Register all actions with a registry facade.
   *
   * :param actions: The runtime registry facade with register(definition).
   * :param extra: Fields merged into each definition.
   * :param inspectOptions: Options for Inspector.inspect.
   * :param policy: Passed to definitions().
   */
  static register(actions, extra = {}, inspectOptions = {}, policy = {}) {
    for (const definition of SentinelActions.definitions(extra, inspectOptions, policy)) {
      actions.register(definition);
    }
  }
}
