# Requirements: site-sentinel

Derived from `/REQUIREMENTS.md`. Acceptance criteria use EARS wording.

## R1 Zero-LLM execution
**User story:** As a site publisher, I want checks to run without LLM calls, so inspection costs me nothing.
1. WHEN a check runs, THE system SHALL use only `fetch()`, JSON parsing and text/DOM heuristics.
2. THE system SHALL NOT bundle a provider API key or a paid router; `llm_router.mock` SHALL be `false` and no key SHALL appear in any file.
3. WHEN invoked as a peer network, THE agent SHALL inherit the calling site's provider and key.

## R2 Agentic readiness checks (read-only)
1. THE system SHALL verify `agent-manifest.json` exists and parses as JSON.
2. THE system SHALL verify each `networks[].hocon` file the manifest references exists and parses as JSON.
3. THE system SHALL verify the manifest is readable cross-origin (`Access-Control-Allow-Origin`).
4. THE system SHALL check for `agent-mcp.json` and `.well-known/` discovery files.
5. THE system SHALL report each check as `pass`, `warn` or `fail`, with a stable ID and a detail.

## R3 Security risk checks (read-only)
1. IF `peer_policy.mode` is `open`, or `allowed_peers` is missing or contains `*`, THEN THE system SHALL raise a finding.
2. THE system SHALL inspect `actions.agentTools` and flag write or irreversible actions with no declared confirmation gate.
3. THE system SHALL treat manifests and page text as untrusted and flag prompt-injection patterns.
4. THE system SHALL flag external origins not pinned in `allowed_peers`, non-HTTPS origins, and embedded secrets.
5. Each finding SHALL have an ID, a `low`/`medium`/`high` severity, and a detail.

## R4 Output
1. THE system SHALL emit Readiness (`pass`/`warn`/`fail`) and Security Risk (`low`/`medium`/`high`) as two independent verdicts.
2. THE readiness verdict SHALL be the worst check status; THE risk SHALL be the highest finding severity (`low` when none).

## R5 Non-functional
1. THE site SHALL deploy to any CORS-enabled static host over HTTPS with no backend.
2. `sample_site/` SHALL use only plain HTML, CSS and vanilla JS.
3. THE site SHALL run locally via `node skills/agentify-website/scripts/serve_site.mjs .`.
4. THE site SHALL pass `build_network.mjs site_sentinel.hocon --manifest agent-manifest.json --check` and `conformance/check_site.mjs`.

## R6 Sample site
1. THE page SHALL explain the checks and the zero-LLM cost model.
2. THE page SHALL show copy-paste snippets for a partner's `.hocon` `tools` entry and `allowed_peers`.
3. THE page SHALL include a live checker defaulting to `../agent-manifest.json`, accepting any CORS-enabled origin.

## R7 Safety limits
1. THE system SHALL only issue `GET` requests, with a timeout and a response size cap.
2. THE system SHALL fetch derived files only from the target's own origin.

## R8 Partner access
**User story:** As the Sentinel owner, I want only sites I approve to use my network, and only on themselves.
1. THE bridge SHALL share its actions only with origins listed in `bridge/partners.js`, never `*`.
2. WHEN a partner calls `inspect_site`, IF the target's origin differs from the caller's origin, THEN THE system SHALL refuse without sending any request.
3. IF the caller's origin is unknown, THEN THE system SHALL refuse.
4. THE page-local checker on Sentinel's own site MAY check any address (R6.3).

## Out of scope (v0)
Backends, databases, registries, paid LLM proxies, author-funded keys, and any write action against inspected sites.
