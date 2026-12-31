---
inclusion: always
---
# Tech stack and commands

- Plain HTML, CSS, vanilla JavaScript (ES modules). No bundler, no runtime npm dependencies.
- Node.js 22+ for scripts and tests (`node:test`, `node:assert/strict`).
- Style: classes with static methods and docstring-style comments, matching upstream
  agentic-web templates. Two-space indent, double quotes, semicolons.

Commands:
```shell
npm test                          # hermetic test suite
npm run build                     # rebuild generated network files
npm run check:network             # build_network.mjs --check
npm run serve                     # local static server with CORS headers on :8080
node conformance/check_site.mjs http://localhost:8080/sample_site/ --local-site --files-only
```

Use Context7 for current library/API docs (Node.js test runner, etc.) before relying on memory.
