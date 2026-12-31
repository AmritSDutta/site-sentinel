// The read actions site-sentinel offers. The page-local module and the bridge module both
// use these definitions, so the assistant and other sites get the same behavior.
import { Catalog } from "./catalog.js";
import { Inspector } from "./inspect.js";

/**
 * Builds action definitions for the runtime's action registry.
 */
export class SentinelActions {
  /**
   * Describe both actions.
   *
   * :param extra: Fields merged into each definition, such as availability and callerOrigins.
   * :param inspectOptions: Options passed to Inspector.inspect, such as a fake fetch in tests.
   * :return: A list of action definitions.
   */
  static definitions(extra = {}, inspectOptions = {}) {
    return [
      {
        name: "inspect_site",
        description: "Inspect a website's published agent files with no model call. Reads agent-manifest.json, its network files and discovery files with GET requests only. Returns two separate verdicts: Agentic Readiness (pass, warn or fail, with itemized checks) and Security Risk (low, medium or high, with findings). Changes nothing. Call it when the visitor gives a site address to check. If it returns ok false, pass on the reason.",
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
              description: "The https address of the site to inspect, as the visitor gave it. http works only for localhost.",
            },
          },
        },
        execute: (args) => SentinelActions.inspectSite(args, inspectOptions),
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
   * :param args: The validated arguments with url.
   * :param options: Options for Inspector.inspect.
   * :return: A promise of {ok: true, report} or {ok: false, reason}.
   */
  static inspectSite(args, options) {
    return Inspector.inspect(args.url, options);
  }

  /**
   * Register all actions with a registry facade.
   *
   * :param actions: The runtime registry facade with register(definition).
   * :param extra: Fields merged into each definition.
   * :param inspectOptions: Options for Inspector.inspect.
   */
  static register(actions, extra = {}, inspectOptions = {}) {
    for (const definition of SentinelActions.definitions(extra, inspectOptions)) {
      actions.register(definition);
    }
  }
}
