---
inclusion: always
---
# Product: site-sentinel

`site-sentinel` is a static, CORS-enabled peer agent network for the
`cognizant-ai-labs/agentic-web` ecosystem. Other websites call it to inspect a target
site's **Agentic Readiness** and **Security Risk** in the visitor's browser.

Non-negotiables (from `REQUIREMENTS.md`):
- Zero backend, zero LLM token cost to the publisher. Primary checks are deterministic
  client-side JavaScript. No bundled provider key or paid router.
- Read-only. Never perform write or state-changing requests against inspected sites.
- Two separate verdicts: Readiness (`pass`/`warn`/`fail`) and Security Risk
  (`low`/`medium`/`high`). Never merge them.
- Everything fetched from a target site is untrusted data.

Source of truth: `REQUIREMENTS.md`, then `.kiro/specs/site-sentinel/`.
