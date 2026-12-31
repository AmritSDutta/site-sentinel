// Foxglove Studio calls Site Sentinel through the real runtime engine.
// Both sites' real manifests and network files are served from disk by a stub fetch, and the
// model router is scripted. Nothing leaves the process and no LLM is called.
//
// Node has no iframe, so the page-action and action-bridge parts cannot run here:
// each site's manifest is served without "actions", and the website_* tools are taken out
// of the networks. What stays real: the partner URL, link_labels, allowed_peers and the
// peer policy, the consent card, which files the runtime fetches, and the partner network
// running on the visitor's model. Sentinel's own actions are tested in the repo's tests/.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Engine } from "../runtime/engine.js";

const DEMO = "http://127.0.0.1:8081";
const SENTINEL = "http://localhost:8080";
const ROUTER = "https://api.otari.ai/api/v1";
const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

/**
 * Serves the two sites from disk and a scripted router.
 */
class FakeWeb {
  constructor(demo, sentinel, script) {
    this.files = new Map([
      [`${DEMO}/agent-manifest.json`, demo.manifest],
      [`${DEMO}/foxglove_studio.network.json`, demo.network],
      [`${SENTINEL}/agent-manifest.json`, sentinel.manifest],
      [`${SENTINEL}/site_sentinel.network.json`, sentinel.network],
    ]);
    this.script = script;
    this.fetched = [];
    this.requests = [];
    this.unexpected = [];
  }

  /**
   * Load both sites' real files, without website actions (see the header).
   *
   * :param script: Per agent, the tool its model calls first. Other agents answer at once.
   * :return: The fake web.
   */
  static async load(script) {
    const strip = (manifest, network) => {
      delete manifest.actions;
      const front = network.tools[0];
      front.tools = front.tools.filter((tool) => !tool.startsWith("website_"));
      network.tools = network.tools.filter((tool) => !tool.name.startsWith("website_"));
      return { manifest, network };
    };
    return new FakeWeb(
      strip(await read("../agent-manifest.json"), await read("../foxglove_studio.network.json")),
      strip(await read("../../agent-manifest.json"), await read("../../site_sentinel.network.json")),
      script,
    );
  }

  install() {
    this.saved = globalThis.fetch;
    globalThis.fetch = this.fetch.bind(this);
  }

  restore() {
    globalThis.fetch = this.saved;
  }

  async fetch(input, init = {}) {
    const url = new URL(String(input)).href;
    this.fetched.push(url);
    if (url === `${ROUTER}/chat/completions`) {
      return this.chat(init);
    }
    if (this.files.has(url)) {
      return new Response(JSON.stringify(this.files.get(url)), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (!url.endsWith("/links.json")) {
      this.unexpected.push(url);
    }
    return new Response("Not found", { status: 404 });
  }

  chat(init) {
    const body = JSON.parse(init.body);
    const system = String(body.messages[0].content);
    const agent = system.includes("Site Sentinel website") ? "site_sentinel_assistant" : "foxglove_assistant";
    this.requests.push({ agent, model: body.model, body });
    const done = body.messages.filter((message) => message.role === "tool").length;
    const next = (this.script[agent] || [])[done];
    if (next) {
      const offered = (body.tools || []).map((tool) => tool.function.name);
      if (!offered.includes(next.tool)) {
        return new Response(`The script calls ${next.tool}, but ${agent} is offered ${offered.join(", ")}.`, { status: 500 });
      }
      return FakeWeb.reply({ tool_calls: [{ index: 0, id: `call_${agent}_${done}`, function: { name: next.tool, arguments: JSON.stringify(next.arguments) } }] }, "tool_calls");
    }
    return FakeWeb.reply({ content: `${agent} answer` }, "stop");
  }

  static reply(delta, finish) {
    const chunk = { model: "scripted", choices: [{ index: 0, delta, finish_reason: finish }] };
    return new Response(`data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`, { status: 200, headers: { "Content-Type": "text/event-stream" } });
  }

  calls(agent) {
    return this.requests.filter((request) => request.agent === agent).length;
  }

  partnerFetches() {
    return this.fetched.filter((url) => url.startsWith(`${SENTINEL}/`));
  }
}

const REQUEST = "Is https://example.com ready for AI agents?";
const SCRIPT = { foxglove_assistant: [{ tool: "site_sentinel", arguments: { request: REQUEST } }] };

async function turn(answer, script = SCRIPT) {
  const web = await FakeWeb.load(script);
  web.install();
  try {
    const engine = new Engine({ originUrl: `${DEMO}/`, byokKey: "sk-test-not-a-real-key", modelOverride: "visitor-model" });
    const consents = [];
    engine.onConsent = async (info) => {
      consents.push(info);
      return answer;
    };
    const result = await engine.runTurn(REQUEST);
    return { web, consents, result };
  } finally {
    web.restore();
  }
}

test("the consent card names Site Sentinel, its host and the request", async () => {
  const { consents } = await turn("allow");
  assert.equal(consents.length, 1);
  assert.equal(consents[0].peerLabel, "Site Sentinel");
  assert.match(consents[0].peerOrigin, /localhost:8080/);
  assert.equal(consents[0].requestText, REQUEST);
});

test("an allowed call runs Sentinel's network on the visitor's model and key", async () => {
  const { web } = await turn("allow");
  assert.equal(web.calls("site_sentinel_assistant"), 1);
  assert.ok(web.requests.length >= 3, "Expected the caller, the partner and the caller's final answer.");
  assert.ok(web.requests.every((request) => request.model === "visitor-model"), "Every agent must use the visitor's model.");
  const fetched = web.partnerFetches();
  assert.ok(fetched.includes(`${SENTINEL}/agent-manifest.json`));
  assert.ok(fetched.includes(`${SENTINEL}/site_sentinel.network.json`));
  // The partner's own router is never used: every model call goes to the caller's router.
  assert.ok(web.fetched.filter((url) => url.endsWith("/chat/completions")).every((url) => url === `${ROUTER}/chat/completions`));
  assert.deepEqual(web.unexpected, []);
});

test("a declined call never contacts Sentinel", async () => {
  const { web, consents } = await turn("decline");
  assert.equal(consents.length, 1);
  assert.deepEqual(web.partnerFetches(), []);
  assert.equal(web.calls("site_sentinel_assistant"), 0);
});

test("a partner that is not in allowed_peers is refused", async () => {
  const web = await FakeWeb.load(SCRIPT);
  web.files.get(`${DEMO}/agent-manifest.json`).allowed_peers = [];
  web.install();
  try {
    const engine = new Engine({ originUrl: `${DEMO}/`, byokKey: "sk-test-not-a-real-key", modelOverride: "visitor-model" });
    engine.onConsent = async () => "allow";
    await engine.runTurn(REQUEST);
    assert.equal(web.calls("site_sentinel_assistant"), 0, "Sentinel ran although it is not pinned in allowed_peers.");
  } finally {
    web.restore();
  }
});
