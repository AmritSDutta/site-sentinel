# Integrating site-sentinel into a partner site

Replace `https://sentinel.example` with the host serving this repo.

## 1. Allow the call in your `agent-manifest.json`

```json
{
  "allowed_peers": ["https://sentinel.example"],
  "peer_policy": { "mode": "closed", "deny_origins": [], "note": "Calls site-sentinel after the visitor agrees." }
}
```

## 2. Add the tool to your `.hocon`

The tool name is derived from the network URL path (`https://sentinel.example/site_sentinel`
becomes `sentinel_example_site_sentinel` style names). Use the exact URL:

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
