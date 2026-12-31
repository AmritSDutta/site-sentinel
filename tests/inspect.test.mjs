import assert from "node:assert/strict";
import test from "node:test";
import { Inspector } from "../sentinel/inspect.js";
import { Render } from "../sentinel/render.js";
import { FakeSite } from "./fake_site.mjs";

const O = "https://good.test";

test("verdicts are independent: an agent-ready site can be high risk", async () => {
  const files = FakeSite.goodSite(O, { peer_policy: { mode: "open" }, allowed_peers: ["*"] });
  const { report } = await Inspector.inspect(O, { fetch: FakeSite.fetch(files), environment: "headless" });
  assert.equal(report.readiness.verdict, "pass");
  assert.equal(report.security.risk, "high");
});

test("a broken site can still be low risk", async () => {
  const { report } = await Inspector.inspect(O, { fetch: FakeSite.fetch({}), environment: "headless" });
  assert.equal(report.readiness.verdict, "fail");
  assert.equal(report.security.risk, "low");
});

test("only GET requests, only to the target origin", async () => {
  const log = [];
  const files = FakeSite.goodSite(O, {
    networks: [{ name: "good", front_man: "good_front", hocon: "https://other.test/good.network.json" }],
  });
  await Inspector.inspect(O, { fetch: FakeSite.fetch(files, { log }), environment: "headless" });
  assert.ok(log.length > 0);
  for (const request of log) {
    assert.equal(request.method, "GET");
    assert.equal(new URL(request.url).origin, O);
  }
});

test("the number of networks read is capped", async () => {
  const log = [];
  const networks = Array.from({ length: 20 }, (_, index) => ({ name: `n${index}`, front_man: "f", hocon: `./n${index}.json` }));
  await Inspector.inspect(O, { fetch: FakeSite.fetch(FakeSite.goodSite(O, { networks }), { log }), environment: "headless" });
  assert.ok(log.filter((request) => /\/n\d+\.json$/.test(request.url)).length <= 8);
});

test("bad input is a refusal, not a throw, and sends no request", async () => {
  const log = [];
  const outcome = await Inspector.inspect("http://plain.example", { fetch: FakeSite.fetch({}, { log }) });
  assert.equal(outcome.ok, false);
  assert.equal(log.length, 0);
});

test("the report has a stable shape and uses the injected clock", async () => {
  const { report } = await Inspector.inspect(O, {
    fetch: FakeSite.fetch(FakeSite.goodSite(O)),
    environment: "headless",
    now: () => new Date("2026-01-02T03:04:05Z"),
  });
  assert.equal(report.checkedAt, "2026-01-02T03:04:05.000Z");
  assert.deepEqual(Object.keys(report).sort(), ["checkedAt", "readiness", "security", "target"]);
  assert.deepEqual(Object.keys(report.readiness).sort(), ["checks", "verdict"]);
  for (const check of report.readiness.checks) {
    assert.deepEqual(Object.keys(check).sort(), ["detail", "id", "status", "title"]);
  }
});

test("a manifest in a subfolder is found from a page address", async () => {
  const files = {};
  for (const [url, body] of Object.entries(FakeSite.goodSite(`${O}/sub`))) {
    files[url] = body;
  }
  const { report } = await Inspector.inspect(`${O}/sub/page.html`, { fetch: FakeSite.fetch(files), environment: "headless" });
  assert.equal(report.readiness.verdict, "pass");
});

test("the repository's own published files pass readiness and have low risk", async () => {
  const origin = "https://sentinel.test";
  const files = await FakeSite.repoSite(origin);
  const { report } = await Inspector.inspect(origin, { fetch: FakeSite.fetch(files), environment: "headless" });
  assert.equal(report.readiness.verdict, "pass", JSON.stringify(report.readiness.checks.filter((check) => check.status !== "pass")));
  assert.equal(report.security.risk, "low", JSON.stringify(report.security.findings));
});

test("text rendering lists both verdicts", async () => {
  const { report } = await Inspector.inspect(O, { fetch: FakeSite.fetch({}), environment: "headless" });
  const text = Render.toText(report);
  assert.match(text, /Agentic Readiness: FAIL/);
  assert.match(text, /Security Risk: LOW \(not assessed/);
});
