// The reads site-sentinel shares with other agent sites through its action bridge.
// The build names this file in bridge/agent-manifest.json. The bridge loads it in a
// hidden frame on this site's origin. It has no page and no per-visitor state.
import { SentinelActions } from "../sentinel/actions.js";
import { Partners } from "./partners.js";

/**
 * Shares the reads with approved partners only (bridge/partners.js), and lets each one
 * inspect only its own origin. The runtime's bridge offers an action only to callers
 * listed in its callerOrigins, and passes the caller's origin, taken from the browser's
 * message event, to execute.
 */
export class BridgeActions {
  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    SentinelActions.register(actions, {
      availability: "bridge",
      callerOrigins: [...Partners.ORIGINS],
    }, {}, { selfOnly: true });
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
