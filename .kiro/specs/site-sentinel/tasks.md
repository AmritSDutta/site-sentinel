# Tasks: site-sentinel

Mark done with `[x]` as PR 2 lands.

- [ ] 1. Vendor `skills/agentify-website/` and `conformance/` from upstream agentic-web; copy `runtime/`.
- [ ] 2. `sentinel/target.js`, `sentinel/http.js` with tests (scheme rules, timeout, size cap).
- [ ] 3. `sentinel/readiness.js` (R01-R07) with pass/warn/fail tests per check.
- [ ] 4. `sentinel/security.js` (S01-S07) with tests per finding.
- [ ] 5. `sentinel/inspect.js`, `render.js`, `catalog.js`; orchestration and verdict-independence tests.
- [ ] 6. `site-actions.js` and `bridge/bridge-actions.js` registering `inspect_site`, `list_checks`; registry tests.
- [ ] 7. `agent-manifest.json`, `site_sentinel.hocon`, `links.json`; run build; commit generated files.
- [ ] 8. `sample_site/index.html` with explanation, snippets, live checker; DOM-free logic tests + static HTML tests.
- [ ] 9. Tests: generated files in sync, runtime identical to skill copy, no keys in repo, conformance file check on loopback.
- [ ] 10. CI workflow running `npm test` and `npm run check:network`.
- [ ] 11. Update README and docs for any drift.
