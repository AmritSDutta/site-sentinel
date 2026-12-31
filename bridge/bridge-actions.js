// The reads site-sentinel shares with other agent sites through its action bridge.
// The build names this file in bridge/agent-manifest.json. The bridge loads it in a
// hidden frame on this site's origin. It has no page and no per-visitor state.
import { SentinelActions } from "../sentinel/actions.js";

/**
 * Both reads return only public facts about the address the caller asks for, and fetch
 * with GET only, so every site may call them.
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
    });
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
