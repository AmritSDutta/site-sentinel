// Registers site-sentinel's page-local actions with the agent runtime.
// agent-manifest.json loads this module through "actions.module". The actions are
// read-only and hold no page state, so there is no page object to import.
import { SentinelActions } from "./sentinel/actions.js";

/**
 * The runtime calls the module's registerActions export.
 *
 * :param actions: The runtime registry facade with a register(definition) method.
 */
export function registerActions(actions) {
  SentinelActions.register(actions);
}
