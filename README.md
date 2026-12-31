# site-sentinel

A static agent network that checks a website's **Agentic Readiness** and **Security Risk**
in the visitor's browser. It needs no backend and spends no LLM tokens: the checks are plain
JavaScript. It is a peer network for
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web).

Two separate verdicts:

- **Agentic Readiness**: `Pass`, `Warn` or `Fail`, with itemized checks.
- **Security Risk**: `Low`, `Medium` or `High`, with specific findings.

An agent-ready site is not necessarily a safe one, so the verdicts are never merged.

## Run and test

Requires Node.js 22 or newer. There is nothing to install.

### Run the live checker locally

```shell
npm run serve
```

Open <http://127.0.0.1:8080/sample_site/>, then press **Check**. The address box starts with this
site's own manifest (`../agent-manifest.json`). To check another site, paste its address. That site
must send CORS headers for its public files (`Access-Control-Allow-Origin`), or the browser blocks
the read and the result is a readiness `fail`. Use `http://localhost:<port>` for sites on your machine.
The server prints only the root address (`http://127.0.0.1:8080/`), which shows "not found" because
the page is under `/sample_site/`. Stop the server with Ctrl+C.

You can also open the sample page from any static host. Serve the whole repo folder, because the
page imports `../sentinel/*.js`. Opening the file directly from disk does not work.

### Run the tests

```shell
npm test                # all hermetic tests: no network, no LLM, no key, no browser
npm run check:network   # fails if the generated network files (Sentinel or demo) are out of date
```

Run one file or one test by name:

```shell
node --test tests/security.test.mjs
node --test --test-name-pattern="S03" tests/security.test.mjs
```

### Rebuild after editing the network

Edit `site_sentinel.hocon` or `agent-manifest.json`, never the generated files, then run
`npm run build`. For the demo, edit `demo_partner/foxglove_studio.hocon` and run `npm run build:demo`.
Then run:

```shell
npm run check:network
```

### Run the upstream conformance check

With the server running in another terminal:

```shell
node conformance/check_site.mjs http://127.0.0.1:8080/ --files-only
```

`--files-only` checks the published files and needs no browser. The overall line says `FAIL`
because the page check is skipped, so read the per-criterion lines: none should say `FAIL`.
Use `127.0.0.1` rather than `localhost`, which may resolve to IPv6 where the server does not
listen. The full page check needs Chrome or Chromium:

```shell
node conformance/check_site.mjs http://127.0.0.1:8080/ --local-site
```

It uses your site's actions with made-up values. All of this site's actions are read-only.

### Troubleshooting

| Symptom | Cause |
| --- | --- |
| Sample page shows a blank or script error when opened from disk | ES modules need HTTP. Use `npm run serve`. |
| Checking another site gives readiness `fail` on R04 | That site does not send CORS headers. Nothing to fix here. |
| `npm run check:network` says a file is out of date | Run `npm run build` and commit the changes. |
| Browser shows "not found" at `http://127.0.0.1:8080/` | There is no page at the root. Open `/sample_site/`. |
| `npm run demo` says a port is in use | The demo needs 8080 (Sentinel) and 8081 (demo). Stop what uses them. |
| Port 8080 is in use | `node skills/agentify-website/scripts/serve_site.mjs . --port 8081` |

## Demo partner site

`demo_partner/` is Foxglove Studio, a themed demo site with a chat panel. Its assistant calls Site
Sentinel to check a visitor's site, so you can see the whole peer flow. Run both sites with:

```shell
npm run demo
```

Then open the Foxglove Studio address it prints (<http://127.0.0.1:8081/>) and add your own provider
key in the chat settings. For the step-by-step test of the partner call, see
[Test the partner flow end to end](demo_partner/README.md#test-the-partner-flow-end-to-end).

## Who may use the network

Other sites reach Site Sentinel's checks only through its action bridge, and only if their origin
is listed in [`bridge/partners.js`](bridge/partners.js). An approved partner can check only its own
origin. Every other site gets no actions, so its assistant cannot run a check. The network file
stays public, because the agentic-web protocol needs it to be readable. This repo's own live
checker page (`sample_site/`) still checks any CORS-enabled address.

## What it checks

See [docs/checks.md](docs/checks.md). In short: manifest and network files exist and parse,
cross-origin reads work, discovery files exist, the peer policy is closed, actions that write
or cannot be undone are gated, fetched text has no prompt-injection patterns, and no external
origin, plain-HTTP origin or secret is embedded.

## Use it from your site

See [docs/integration.md](docs/integration.md) for the `allowed_peers` and `.hocon` snippets.

## Documentation

- [Architecture](docs/architecture.md)
- [Check catalog](docs/checks.md)
- [Integration](docs/integration.md)
- [Development](docs/development.md)
- [Demo partner site](demo_partner/README.md)
- [References](docs/references.md)
- [Requirements](REQUIREMENTS.md)

Design specs live in [.kiro/specs/site-sentinel/](.kiro/specs/site-sentinel/).

## Hosting

Any static host that serves HTTPS and CORS headers for the public files works, for example
GitHub Pages or Cloudflare Pages. The repo's `serve_site.mjs` shows the exact headers.

## Out of scope (v0)

Backends, databases, central registries, paid LLM proxies, author-funded keys, and any
write action against an inspected site.

## License

See [LICENSE](LICENSE). Vendored upstream files in `skills/`, `conformance/` and `runtime/`
keep their own licenses; see [THIRD_PARTY.md](THIRD_PARTY.md).
