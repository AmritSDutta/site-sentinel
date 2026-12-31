// The partner sites that may use Site Sentinel's actions through the bridge, as exact
// origins with the port. Every other site gets no actions: its visitors can still load the
// public network file, but the agent has nothing to inspect with.
// A partner can inspect only its own origin (sentinel/actions.js, selfOnly).
// Never put "*" here. To approve a partner, add its origin and redeploy.

/**
 * Approved partner origins.
 */
export class Partners {
  static ORIGINS = [
    // Foxglove Studio demo (demo_partner/), served by `npm run demo`.
    "http://127.0.0.1:8081",
  ];
}
