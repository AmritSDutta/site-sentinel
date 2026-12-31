# site-sentinel

A static agent network that checks a website's **Agentic Readiness** and **Security Risk**
in the visitor's browser. It needs no backend and spends no LLM tokens: the checks are plain
JavaScript. It is a peer network for
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web).

Two separate verdicts:

- **Agentic Readiness**: `Pass`, `Warn` or `Fail`, with itemized checks.
- **Security Risk**: `Low`, `Medium` or `High`, with specific findings.

An agent-ready site is not necessarily a safe one, so the verdicts are never merged.

## Quick start

Requires Node.js 22 or newer.

```shell
npm run serve        # serves this folder on http://localhost:8080 with CORS headers
```

Open <http://localhost:8080/sample_site/>. The live checker starts with `../agent-manifest.json`.
Enter any CORS-enabled origin to check another site.

```shell
npm test             # hermetic tests, no network or API key
npm run check:network
```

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
