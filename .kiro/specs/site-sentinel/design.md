# Design: site-sentinel

## Overview
One pure ES-module library (`sentinel/`) holds all check logic. Three consumers share it:
the sample page (live checker), the page-local action module (`site-actions.js`), and the
bridge action module (`bridge/bridge-actions.js`) that calling sites load in a hidden frame.
An agent network (`site_sentinel.hocon`) exposes the actions as `website_*` tools so a
calling site's model can run a check and summarize; the checks themselves never use a model.

```text
caller site chat --(consent card)--> site_sentinel network
                                         | website_inspect_site
                                         v
                      bridge/action-bridge.html (our origin, hidden frame)
                                         v
                      bridge/bridge-actions.js -> sentinel/inspect.js
                                         v
                      fetch(target /agent-manifest.json ...)  (visitor's browser)
```

## Modules (`sentinel/`)
| File | Responsibility |
| --- | --- |
| `target.js` | Normalize a user URL to an origin and base path. Allow `https:` and loopback `http:`. |
| `http.js` | `fetchText(url, {fetch, timeoutMs, maxBytes})` GET with timeout and size cap; never throws, returns `{ok,status,headers,text,error}`. |
| `readiness.js` | Readiness checks (R-xx IDs). |
| `security.js` | Security findings (S-xx IDs). |
| `inspect.js` | `inspectSite(url, options)` orchestrates and builds the report. |
| `render.js` | `toText(report)` plain text; page uses `textContent` only. |
| `catalog.js` | Static list of check IDs, titles and descriptions. Single source for docs and `list_checks`. |

All functions take an injected `fetch` (default `globalThis.fetch`). `inspectSite` also takes
`environment: "browser" | "headless"` which decides how a missing CORS header is read (see below).

## Report shape
```json
{
  "target": "https://example.com/",
  "checkedAt": "ISO-8601",
  "readiness": { "verdict": "pass|warn|fail", "checks": [{"id":"R01","status":"pass","title":"","detail":""}] },
  "security":  { "risk": "low|medium|high", "findings": [{"id":"S01","severity":"high","title":"","detail":""}] }
}
```
The two sections never feed each other.

## Check catalog
See `docs/checks.md` for IDs, thresholds and rationale.

### CORS in a browser
Browsers hide `Access-Control-Allow-Origin` from scripts unless exposed. A cross-origin read
that succeeds already proves CORS allows it, so in `browser` mode a readable response with no
visible header is `pass`. A thrown `TypeError` is `fail` ("blocked or unreachable"). In
`headless` mode (Node, tests) the header must be visible: `*` or the caller origin passes,
absent is `fail`, other value is `warn`.

### Action gates
`actions.agentTools` entries may be strings or `{name, effect, confirm}`. The public manifest
has no effect metadata for strings, so name heuristics classify them (`submit|send|delete|pay|
order|book|cancel|purchase|transfer` irreversible-like; `create|update|add|set|write|post`
write-like). Irreversible-like with no declared gate is `medium`; an object with `effect:"write"`
and an irreversible-like name without `confirm` is `high`.

## Our own agent network
- One front agent `site_sentinel`, no specialists, no CRUSE needed beyond template default.
- Tools: `website_inspect_site` (read), `website_list_checks` (read). Both `availability: "bridge"`
  with `callerOrigins: ["*"]` because they return only public facts and fetch only what the caller asks for.
- `peer_policy.mode: "closed"`, `allowed_peers: []` (we call no partners).
- Model: small default model from the template; the visitor's model overrides it.

## Error handling
Network errors, bad JSON, oversize bodies and timeouts become check results, never exceptions.
Invalid target input returns `{ok:false, reason}` from the actions (a refusal, not a throw).

## Testing strategy
Hermetic `node:test`: fake fetch tables per scenario; real parser/validator from `runtime/`
for network checks; a loopback `serve_site.mjs` run for the conformance file check. See `docs/development.md`.
