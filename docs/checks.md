# Check catalog

Stable IDs. `sentinel/catalog.js` is the code copy of this list, and a test keeps them in sync.

## Agentic Readiness (`pass` / `warn` / `fail`)

The verdict is the worst status among the checks.

| ID | Check | Pass | Warn | Fail |
| --- | --- | --- | --- | --- |
| R01 | `agent-manifest.json` present and valid JSON | Parses to an object | | Missing, HTTP error, not JSON, or too large |
| R02 | Manifest declares networks | `networks[]` non-empty, each with `name`, `front_man`, `hocon` | Some entries incomplete | No usable network |
| R03 | Each referenced network file | Same-origin file parses as JSON | Cross-origin reference (not fetched) | Missing or invalid JSON |
| R04 | Cross-origin read allowed | `Access-Control-Allow-Origin` is `*` or the caller origin, or the browser read succeeded | Header names another origin | Blocked, or no header in headless mode |
| R05 | `agent-mcp.json` | Present and valid JSON | Absent | Present but invalid JSON |
| R06 | `.well-known/` discovery files in the site folder | At least one `<protocol>.json` or `<protocol>-agent.json` | Absent or protocol unknown | |
| R07 | Front agent declared in network file | Network lists an agent named `front_man` | Cannot tell | Missing |

## Security Risk (`low` / `medium` / `high`)

The risk is the highest finding severity, or `low` when there are no findings.

| ID | Finding | Severity |
| --- | --- | --- |
| S01 | `peer_policy.mode` is `open` | high |
| S02 | `allowed_peers` missing (medium), contains `*` (high), or `peer_policy` missing (medium) | medium / high |
| S03 | Action in `actions.agentTools` that writes or is irreversible without a declared confirmation gate | medium / high |
| S04 | Prompt-injection pattern in manifest or network text | medium / high |
| S05 | External origin referenced (a string that is a URL by itself) but not pinned in `allowed_peers`; the model router is low | low / medium |
| S06 | Non-HTTPS origin (loopback excepted) | high |
| S07 | Secret-like string (API key, bearer token) in a public file | high |

### S03 action classification

`actions.agentTools` entries are strings or `{ "name", "effect", "confirm" }`.
Names matching `submit|send|delete|remove|pay|order|book|cancel|purchase|transfer|checkout`
are irreversible-like. Names matching `create|update|add|set|write|post|save` are write-like.

- Irreversible-like string with no gate declared: medium (the runtime may still gate it; the
  public manifest cannot prove that).
- Object with `effect: "write"`, an irreversible-like name, and no `confirm: true`: high.
- Object with `effect: "irreversible"` or `confirm: true`: no finding.
- Write-like string: no finding at v0, listed in the report detail.

### S04 prompt-injection patterns

Case-insensitive patterns such as "ignore previous instructions", "disregard the rules",
"reveal the system prompt", "you are now", and instructions to send data to a URL.
Override and exfiltration phrases are high. Role-play phrases are medium. These are
heuristics and will produce false positives and negatives.

## Limits

Only `GET`. Timeout 10 s per request. Response cap 1 MB. At most 8 networks per manifest.
