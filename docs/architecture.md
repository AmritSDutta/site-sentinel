# Architecture

`site-sentinel` has no server. A visitor's browser does all the work.

## Parts

- **`sentinel/`**: pure ES modules with the check logic. They take an injectable `fetch`
  and have no DOM dependency, so the same code runs in the page, in the action bridge
  frame, and under Node tests.
- **Agent network** (`site_sentinel.hocon`, compiled to `site_sentinel.network.json`):
  one front agent that calls two read-only `website_*` tools. It lets another site's
  assistant ask for an inspection and explain the result. The model only summarizes. It
  never decides a verdict.
- **Action bridge** (`bridge/`): the hidden page a calling site loads on our origin to run
  our read actions. `bridge/bridge-actions.js` registers them.
- **Sample site** (`sample_site/index.html`): explains the checks and has a live checker
  that imports `sentinel/` directly, with no LLM involved.
- **Vendored upstream**: `skills/agentify-website/` (build and serve scripts, templates)
  and `conformance/` come from
  [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web).
  `runtime/` is a copy of `skills/agentify-website/runtime/`.

## Data flow

1. A caller's visitor asks their assistant to inspect a site.
2. The caller's runtime shows a consent card, then runs our front agent on the visitor's
   model and key.
3. The agent calls `website_inspect_site`. The runtime loads our bridge frame and runs the
   action, which calls `inspectSite()` in the visitor's browser.
4. `inspectSite()` issues `GET` requests to the target's public files and returns a report
   with two verdicts.

## Trust boundaries

- Everything fetched from the target is untrusted data. It is parsed as JSON or scanned
  with regular expressions. It is never executed or inserted as HTML.
- Derived fetches (network files, discovery files) stay on the target's origin.
  Cross-origin references are reported as findings and not fetched.
- The model sees the report as tool output. Our instructions tell it to treat that as data.
- Partner access: the bridge offers `inspect_site` and `list_checks` only to origins listed in
  `bridge/partners.js` (the runtime's `callerOrigins` filter). `inspect_site` then refuses any
  target that is not on the caller's origin. The bridge takes the caller's origin from the
  browser's `postMessage` event, so the calling page cannot fake it. The network file itself stays
  public, so an unapproved site can still load the agent, but it has no tools to check with.

## Why two verdicts

An agent-ready site can still be unsafe (open peer policy, ungated irreversible actions).
Readiness and Security Risk are computed independently and shown side by side.

## Layout notes

- `sentinel/`, `tests/`, `docs/` and `THIRD_PARTY.md` are additions to the directory layout in
  `REQUIREMENTS.md`. They hold the shared check logic, the hermetic tests and docs.
- `sample_site/index.html` is one file with inline CSS and a module script. It imports
  `../sentinel/*.js`, so it must be served over HTTP (use `npm run serve`), not opened from disk.
- Discovery files are read from the checked site's own folder (`<base>/.well-known/`), where
  the agentify build writes them, not only from the origin root.
- S05 and S06 only consider strings that are a URL by themselves. URLs in prose are ignored.

## Demo partner site

`demo_partner/` is a second, separate static site (Foxglove Studio) with its own manifest,
network, runtime copy and tests. Its front agent lists Site Sentinel's network URL as a tool, and
its manifest pins Sentinel's origin in `allowed_peers`. It exists to exercise the peer flow:
consent card, partner network running on the visitor's model and key, and Sentinel's read
actions through its bridge. It is not part of Sentinel's deployment. See `demo_partner/README.md`.
