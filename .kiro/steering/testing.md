---
inclusion: always
---
# Testing rules

- Tests are hermetic: no real network, no real LLM, no browser, no API keys.
- Inject a fake `fetch` into `sentinel/` functions. Never patch `globalThis.fetch` globally
  when injection works. The only socket allowed is a loopback server started by the test.
- Every check ID in `docs/checks.md` has at least one pass and one failing test.
- A test must fail if generated files drift from the `.hocon`/manifest (`--check`).
- Do not document exact test or check counts in docs; say "about N" or omit.
