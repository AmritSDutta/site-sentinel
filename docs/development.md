# Development

Requires Node.js 22 or newer. No `npm install` is needed: there are no dependencies.

```shell
npm test                 # hermetic tests
npm run build            # regenerate network.json, agent-mcp.json, .well-known, bridge
npm run check:network    # build with --check (Sentinel and demo); fails on errors or drift
npm run build:demo       # regenerate the demo site's network files
npm run demo             # serve Sentinel (:8080) and the demo (:8081) together
npm run serve            # http://localhost:8080 with CORS headers
```

Open `http://127.0.0.1:8080/sample_site/` for the live checker.

## Editing rules

- Edit `site_sentinel.hocon` or `agent-manifest.json`, then `npm run build`. Never hand edit
  `*.network.json`, `agent-mcp.json`, `.well-known/`, `bridge/action-bridge.html` or
  `bridge/agent-manifest.json`.
- Do not edit `runtime/`, `skills/` or `conformance/`. To update them, re-copy from upstream.
- Add or change a check in `sentinel/`, update `docs/checks.md` and `sentinel/catalog.js`,
  and add a passing and a failing test.

## Tests are hermetic

Tests inject a fake `fetch`. The only socket opened is a loopback server for the conformance
file check. Tests never call an LLM and need no key or browser. The test runner is
[`node:test`](https://nodejs.org/docs/latest-v22.x/api/test.html); run a subset with
`node --test "tests/readiness.test.mjs"`.

## Conformance

```shell
npm run serve &
node conformance/check_site.mjs http://127.0.0.1:8080/sample_site/ --local-site --files-only
```

The full page check needs Chrome and is not part of CI.

## Updating vendored upstream

```shell
git clone --depth 1 https://github.com/cognizant-ai-labs/agentic-web.git /tmp/agentic-web
rm -rf skills conformance runtime
cp -R /tmp/agentic-web/skills skills && cp -R /tmp/agentic-web/conformance conformance
cp -R skills/agentify-website/runtime runtime
npm run build && npm test
```
