// The reads site-sentinel shares with other agent sites through its action bridge.
// The build names this file in bridge/agent-manifest.json. The bridge loads it in a
// hidden frame on this site's origin. It has no page and no per-visitor state.
import { SentinelActions } from "../sentinel/actions.js";

/**
 * Shares the reads with every site, and lets each site inspect only its own origin.
 * The runtime's bridge passes the caller's origin, taken from the browser's message
 * event, to execute, so a site cannot ask Site Sentinel to check a different site.
 */
export class BridgeActions {
  static EVERY_SITE = ["*"];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    SentinelActions.register(actions, {
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
    }, {}, { selfOnly: true });
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
