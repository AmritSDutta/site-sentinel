# Tasks: site-sentinel

Status: all tasks landed with the implementation PR.

- [x] 1. Vendor `skills/agentify-website/` and `conformance/` from upstream agentic-web; copy `runtime/`.
- [x] 2. `sentinel/target.js`, `sentinel/http.js` with tests (scheme rules, timeout, size cap).
- [x] 3. `sentinel/readiness.js` (R01-R07) with pass/warn/fail tests per check.
- [x] 4. `sentinel/security.js` (S01-S07) with tests per finding.
- [x] 5. `sentinel/inspect.js`, `render.js`, `catalog.js`; orchestration and verdict-independence tests.
- [x] 6. `site-actions.js` and `bridge/bridge-actions.js` registering `inspect_site`, `list_checks`; registry tests.
- [x] 7. `agent-manifest.json`, `site_sentinel.hocon`, `links.json`; run build; commit generated files.
- [x] 8. `sample_site/index.html` with explanation, snippets, live checker; DOM-free logic tests + static HTML tests.
- [x] 9. Tests: generated files in sync, runtime identical to skill copy, no keys in repo, conformance file check on loopback.
- [x] 10. CI workflow running `npm test` and `npm run check:network`.
- [x] 11. Update README and docs for any drift.
- [x] 12. `demo_partner/`: themed Foxglove Studio site with chat panel, four site actions, partner call to Site Sentinel, hermetic tests, `npm run demo`.
- [x] 13. Partner access: any site may call the bridge, but `inspect_site` checks only the caller's own origin; tests and docs.
