# Project Requirements: `site-sentinel`

## 1. Overview
`site-sentinel` is a static, CORS-enabled `cognizant-ai-labs/agentic-web` peer agent network that lets other websites inspect a target site's **Agentic Readiness** and **Security Risk** directly in the visitor's browser—with **zero backend** and **zero LLM token cost** to the publisher.

## 2. Directory Layout
```text
site-sentinel/
├── REQUIREMENTS.md
├── agent-manifest.json          # Network manifest (read-only tools, peer policy)
├── site_sentinel.hocon          # Source agent network definition
├── site_sentinel.network.json   # Compiled via build_network.mjs
├── agent-mcp.json               # Generated discovery artifact
├── .well-known/                 # Generated well-known metadata
├── bridge/                      # Generated cross-origin bridge page
├── runtime/                     # Copied from skills/agentify-website/runtime/
└── sample_site/
    └── index.html               # Single-page UI explaining usage + live zero-LLM checker
```

## 3. Core Functional Requirements
1. **Zero-LLM Execution:**
   - All primary readiness and security checks run as deterministic client-side JavaScript (`fetch()`, JSON schema checks, and text/DOM heuristics).
   - No default paid inference router or author API key is bundled. When invoked as a peer network, execution inherits the calling site's or visitor's active provider and key.
2. **Agentic Readiness Checks (Read-Only):**
   - Verify presence and valid JSON of `agent-manifest.json` and referenced `*.network.json`.
   - Verify CORS headers (`Access-Control-Allow-Origin`) allow cross-origin browser reads.
   - Check for `agent-mcp.json` and `.well-known/` discovery files.
3. **Security Risk Checks (Read-Only):**
   - Flag `peer_policy: "open"` or missing `allowed_peers` restrictions.
   - Inspect `actions.agentTools` to flag write/irreversible actions lacking explicit user confirmation gates.
   - Treat all fetched manifests and page text as untrusted data; flag suspicious prompt-injection patterns and unpinned external origins.
4. **Output Format:**
   - Emit two separate verdicts so a site that is "agent-ready" is not conflated with "safe":
     - **Agentic Readiness:** `Pass / Warn / Fail` with itemized checks.
     - **Security Risk:** `Low / Medium / High` with specific findings.

## 4. Non-Functional Requirements
- **Static Hosting Only:** Deployable on any CORS-enabled static host (e.g., GitHub Pages, Cloudflare Pages) over HTTPS.
- **Minimal Dependencies:** Plain HTML, CSS, and vanilla JavaScript—no build bundler or backend server required for `sample_site/`.
- **Local Development:** Runnable locally via `node skills/agentify-website/scripts/serve_site.mjs .` (CORS headers enabled).
- **Conformance Gate:** Must pass:
  - `node skills/agentify-website/scripts/build_network.mjs site_sentinel.hocon --manifest agent-manifest.json --check`
  - `node conformance/check_site.mjs <url>` (use `--local-site` for localhost).

## 5. Sample Site (`sample_site/index.html`)
- Must be a self-contained single-page UI located inside `sample_site/`.
- Explains what `site-sentinel` checks and why it runs at zero LLM cost.
- Provides copy-paste integration snippets for partner sites (`tools` entry in `.hocon` and `allowed_peers` in `agent-manifest.json`).
- Includes a live zero-LLM manifest checker referencing `../agent-manifest.json` by default or any user-supplied CORS-enabled origin.

## 6. Out of Scope (v0)
- Backend servers, databases, or central registries.
- Paid LLM proxies or author-funded API keys.
- Automated write/state-changing actions against inspected sites.