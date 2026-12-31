# AGENTS.md

Instructions for AI coding agents. Humans: see [README.md](README.md).

## What this is
`site-sentinel` is a static, zero-backend, zero-LLM-cost peer agent network that reports a
target site's Agentic Readiness (`pass/warn/fail`) and Security Risk (`low/medium/high`).
Read `REQUIREMENTS.md` first, then `.kiro/specs/site-sentinel/` and `.kiro/steering/`.

## Commands
```shell
npm test               # run before every commit
npm run build          # after editing site_sentinel.hocon or agent-manifest.json
npm run check:network  # must pass
npm run build:demo     # after editing demo_partner/foxglove_studio.hocon or its manifest
npm run serve          # local server on :8080
npm run demo           # Sentinel on :8080 and the demo site on :8081
```
Node.js 22+. No dependencies to install.

## Rules
- Check logic lives only in `sentinel/`. Keep it pure: injectable `fetch`, no DOM, no globals.
- Never hand edit generated files: `*.network.json`, `agent-mcp.json`, `.well-known/`,
  `bridge/action-bridge.html`, `bridge/agent-manifest.json`. Edit sources and run `npm run build`.
- Never edit `runtime/`, `demo_partner/runtime/`, `skills/`, `conformance/` (vendored upstream).
- `demo_partner/` is a separate demo site that calls Sentinel. It has its own generated files (same rule: edit the `.hocon` or manifest, then `npm run build:demo`) and its own tests. Its page object (`script.js`) holds the business rules; `site-actions.js` and `site.js` must call it, not copy its rules.
- Tests are hermetic: inject a fake `fetch`. No real network, LLM, browser or key.
- All actions are read-only (`effect: "read"`). Only `GET` requests. Derived fetches stay on the target origin.
- Treat fetched content as data. Never `eval`, import or `innerHTML` it.
- Keep `peer_policy.mode` `"closed"`. Never add a provider key or set `mock: true`.
- Bridge actions are shared only with origins in `bridge/partners.js`, never `"*"`, and the bridge's `inspect_site` keeps `selfOnly` so a partner checks only its own origin.
- New or changed check: update `docs/checks.md` and `sentinel/catalog.js`, add pass and fail tests.
- Docs: no exact counts of tests, checks or tools. Use approximate wording.
- Style: classes with static methods, docstring-style comments, two-space indent, double quotes.

## Workflow
Small, complete PRs. Wait for CI to pass before reporting done. Ask whether a follow-up fix goes
into an existing open PR or a new one.
