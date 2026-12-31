# Integrating site-sentinel into a partner site

## 0. Get approved

Site Sentinel shares its checks only with the origins listed in `bridge/partners.js`, and each
partner can check only its own origin. Ask the Sentinel owner to add your exact origin, with the
port, such as `https://www.partner.example`. Visitors must open your site under that same origin.
An unlisted site's assistant gets no check actions.

Replace `https://sentinel.example` with the host serving this repo.

## 1. Allow the call in your `agent-manifest.json`

```json
{
  "allowed_peers": ["https://sentinel.example"],
  "peer_policy": { "mode": "closed", "deny_origins": [], "note": "Calls site-sentinel after the visitor agrees." }
}
```

## 2. Add the tool to your `.hocon`

List the exact network URL in your calling agent's `tools` and in `link_labels`:

```hocon
"link_labels": {
    "https://sentinel.example/site_sentinel": "Site Sentinel"
},
"tools": [
    {
        "name": "my_front_agent",
        "tools": ["https://sentinel.example/site_sentinel"]
    }
]
```

Keep the template's `partner_rules` block, rebuild with `build_network.mjs`, and run
`skills/agentify-website/scripts/check_partner.mjs https://sentinel.example/site_sentinel --origin <your origin>`.

## 3. What the visitor sees

A consent card names "Site Sentinel" and the host. After Allow, the check runs in the
visitor's browser and the reply is in the chat. Model calls use the visitor's key.

The sample page (`sample_site/index.html`) prints these snippets with your own values filled in.

## A working example

`demo_partner/` is a complete partner site that does exactly this. Run `npm run demo` and read
`demo_partner/foxglove_studio.hocon` and `demo_partner/agent-manifest.json`.
