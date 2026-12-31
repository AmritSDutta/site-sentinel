# Foxglove Studio: a demo site that uses Site Sentinel

Foxglove Studio is a fictional web studio. Its page has a quote builder, a callback form and an
embedded assistant. The assistant answers from the page's own data and can ask **Site Sentinel**
(this repository's network) how ready this site is for AI agents and how risky its agent files are.
Site Sentinel lets Foxglove check only itself.
It shows the whole peer flow: consent card, partner call on the visitor's own model and key,
and two separate verdicts.

## Run it

From the repository root, with Node.js 22 or newer:

```shell
npm run demo
```

This serves both sites, as the demo's links expect:

| Site | Address |
| --- | --- |
| Foxglove Studio (this folder) | <http://127.0.0.1:8081/> |
| Site Sentinel (the partner) | <http://localhost:8080/sample_site/> |

The two sites use different host names on purpose, so the runtime's key cookie of one does not
reach the other.

1. Open the demo, scroll to **Ask Foxglove Studio**, and open **AI model settings** in the chat.
   Add your own provider key. It stays in your browser. This repository bundles no key.
2. Try the sample questions below.
3. For a call to Site Sentinel, a consent card names the partner and shows the request. Choose
   **Allow**. The check runs in your browser.

You can use the page without a key: the quote builder and the callback form work on their own.

### Things to ask

- "What does the Studio package include, and what does it cost with the agent-ready setup?"
- "Put the Launch package with the accessibility audit in my quote."
- "Request a call about my quote for tomorrow morning. I'm Ana Silva, ana.silva@example.com."
  (A dialog asks you to confirm. Nothing is sent: the demo has no server.)
- "Is this site ready for AI agents, and how safe is it?" (Site Sentinel checks Foxglove itself.)
- "Check https://example.com for me." (The assistant should say Site Sentinel checks only this site.)
- "Can you host my site and take my payment?" (The assistant should say it cannot.)

## Test the partner flow end to end

This needs a browser and your own provider key. Nothing else is required.

1. Run `npm run demo` from the repository root. It prints both addresses.
2. Open <http://127.0.0.1:8081/>. Use exactly this address: Site Sentinel approves the origin
   `http://127.0.0.1:8081`, not `localhost:8081`.
3. Scroll to **Ask Foxglove Studio**, open **AI model settings** and add your key.
4. Ask: "Is this site ready for AI agents, and how safe is it?"
5. A consent card names **Site Sentinel** and shows the request. Before you answer, nothing from
   `localhost:8080` has loaded (check the browser's Network panel). Press **Allow**.
6. The reply gives two separate verdicts, Agentic Readiness and Security Risk, with the checks
   and findings for `http://127.0.0.1:8081/`.

Then check the limits:

| Try | Expected |
| --- | --- |
| Press **Decline** on the card | Nothing loads from `localhost:8080`. The assistant says it got no answer. |
| Ask it to check `https://example.com` | The assistant says Site Sentinel checks only this site. If it calls Sentinel anyway, Sentinel refuses: "Site Sentinel checks only the site that asks". |
| Open the demo as `http://localhost:8081/` and ask for a check | Sentinel's bridge shares no actions with that origin, so no check runs. |
| Remove `http://127.0.0.1:8081` from Sentinel's `bridge/partners.js`, reload | Same: no check runs. |
| Set `allowed_peers` to `[]` in this folder's `agent-manifest.json`, run `npm run build:demo`, reload | Foxglove refuses to call Sentinel at all. |

The same rules are covered by `npm test` without a browser, except the hidden-frame bridge call
and the chat UI.

## Linked site

- **Partner network:** `http://localhost:8080/site_sentinel`, listed in the front agent's `tools`
  and `link_labels` in `foxglove_studio.hocon`, and pinned in `allowed_peers` in
  `agent-manifest.json`. `peer_policy.mode` stays `closed`.
- **The consent card** shows the label "Site Sentinel", its host and the first 140 characters
  of the request. **Always allow** skips the card for every partner on that host until the page
  is reloaded.
- **The request** holds only the site address and the question. The assistant is told never to
  put names, emails, phone numbers or codes in it, but the runtime does not filter it, so check
  the card.
- **Where it runs:** Sentinel's network runs in your browser on your key and model, within this
  site's step limit. A call costs more than the card's token estimate.
- **What Sentinel shares:** its bridge shares two read-only actions (`inspect_site` and
  `list_checks`) only with the origins in Sentinel's `bridge/partners.js`, which lists
  `http://127.0.0.1:8081`. `inspect_site` then checks only the caller's own origin. The checks run
  with `fetch()` in your browser. The model only writes up the result.

### Before publishing

The localhost addresses work on one machine only. For a hosted demo:

1. Host Site Sentinel and put its https network URL (`https://<host>/site_sentinel`) in `tools`
   and `link_labels` in `foxglove_studio.hocon`, and its origin in `allowed_peers` in
   `agent-manifest.json`.
2. Change the `href` of `#sentinel-link` in `index.html` to Sentinel's page.
3. Run `npm run build:demo` and `npm run check:network`.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css`, `favicon.svg` | The page. |
| `site-data.js`, `pricing.js` | The catalog and the quote arithmetic. |
| `script.js` | The page object (`App.page`). Buttons, forms and the assistant call the same methods. |
| `site-actions.js` | The four assistant actions: read the state, price a quote, set the quote, request a call. |
| `site.js` | Mounts the assistant and holds the confirmation dialog's words. |
| `foxglove_studio.hocon` | Source of the agent network. Edit this, not the generated JSON. |
| `agent-manifest.json`, `links.json` | The manifest and link settings. |
| `foxglove_studio.network.json`, `agent-mcp.json`, `.well-known/`, `bridge/` | Generated by `npm run build:demo`. Do not edit. |
| `runtime/` | Unmodified copy of `skills/agentify-website/runtime/`. |
| `tests/` | Hermetic tests. |

## Test

```shell
npm test
```

The demo's tests use a DOM stand-in, a scripted model and a stub `fetch`. One test file runs
the real runtime engine against both sites' real files, with no website actions because Node has
no iframe. Another serves both sites on loopback and runs the upstream file check and
`check_partner.mjs`. No test calls an LLM or needs a key.
