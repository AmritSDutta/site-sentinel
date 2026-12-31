import assert from "node:assert/strict";
import test from "node:test";
import { Inspector } from "../sentinel/inspect.js";
import { FakeSite } from "./fake_site.mjs";

const O = "https://good.test";

async function run(files, options = {}) {
  const outcome = await Inspector.inspect(options.url ?? `${O}/`, {
    fetch: FakeSite.fetch(files, { cors: options.cors }),
    environment: options.environment ?? "headless",
    callerOrigin: options.callerOrigin,
  });
  assert.equal(outcome.ok, true);
  return outcome.report.readiness;
}

const status = (readiness, id) => readiness.checks.find((check) => check.id === id).status;

test("a complete site passes every readiness check", async () => {
  const readiness = await run(FakeSite.goodSite(O));
  assert.equal(readiness.verdict, "pass");
  assert.deepEqual(readiness.checks.map((check) => check.status), Array(7).fill("pass"));
});

test("R01 fails when the manifest is missing, invalid or not an object", async () => {
  assert.equal(status(await run({}), "R01"), "fail");
  assert.equal(status(await run({ [`${O}/agent-manifest.json`]: "{nope" }), "R01"), "fail");
  assert.equal(status(await run({ [`${O}/agent-manifest.json`]: "[1]" }), "R01"), "fail");
  assert.equal((await run({})).verdict, "fail");
});

test("R02 fails with no networks and warns when an entry is incomplete", async () => {
  assert.equal(status(await run(FakeSite.goodSite(O, { networks: [] })), "R02"), "fail");
  const partial = FakeSite.goodSite(O, {
    networks: [{ name: "good", front_man: "good_front", hocon: "./good.network.json" }, { name: "x" }],
  });
  assert.equal(status(await run(partial), "R02"), "warn");
});

test("R03 fails on a missing or invalid network file and warns on a cross-origin one", async () => {
  const missing = FakeSite.goodSite(O);
  delete missing[`${O}/good.network.json`];
  assert.equal(status(await run(missing), "R03"), "fail");
  const invalid = FakeSite.goodSite(O);
  invalid[`${O}/good.network.json`] = "{bad";
  assert.equal(status(await run(invalid), "R03"), "fail");
  const external = FakeSite.goodSite(O, {
    networks: [{ name: "good", front_man: "good_front", hocon: "https://other.test/good.network.json" }],
  });
  assert.equal(status(await run(external), "R03"), "warn");
});

test("R04 passes for * or the caller origin, warns for another origin, fails without a header", async () => {
  const files = FakeSite.goodSite(O);
  assert.equal(status(await run(files, { cors: "*" }), "R04"), "pass");
  assert.equal(status(await run(files, { cors: "https://c.test", callerOrigin: "https://c.test" }), "R04"), "pass");
  assert.equal(status(await run(files, { cors: "https://other.test", callerOrigin: "https://c.test" }), "R04"), "warn");
  assert.equal(status(await run(files, { cors: null }), "R04"), "fail");
});

test("R04 in a browser: a readable response without a visible header passes; a blocked read fails", async () => {
  const files = FakeSite.goodSite(O);
  assert.equal(status(await run(files, { cors: null, environment: "browser" }), "R04"), "pass");
  files[`${O}/agent-manifest.json`] = new TypeError("Failed to fetch");
  assert.equal(status(await run(files, { environment: "browser" }), "R04"), "fail");
});

test("R05 warns when agent-mcp.json is absent and fails when it is invalid", async () => {
  const absent = FakeSite.goodSite(O);
  delete absent[`${O}/agent-mcp.json`];
  assert.equal(status(await run(absent), "R05"), "warn");
  const invalid = FakeSite.goodSite(O);
  invalid[`${O}/agent-mcp.json`] = "<html>";
  assert.equal(status(await run(invalid), "R05"), "fail");
});

test("R06 warns when .well-known files are absent or the protocol is unknown", async () => {
  const absent = FakeSite.goodSite(O);
  delete absent[`${O}/.well-known/nsdeploy.json`];
  delete absent[`${O}/.well-known/nsdeploy-agent.json`];
  assert.equal(status(await run(absent), "R06"), "warn");
  assert.equal(status(await run(FakeSite.goodSite(O, { agent_mcp: {} })), "R06"), "warn");
  const one = FakeSite.goodSite(O);
  delete one[`${O}/.well-known/nsdeploy.json`];
  assert.equal(status(await run(one), "R06"), "pass");
});

test("R07 fails when the front agent is not in the network file", async () => {
  const files = FakeSite.goodSite(O);
  files[`${O}/good.network.json`] = { tools: [{ name: "someone_else" }] };
  assert.equal(status(await run(files), "R07"), "fail");
});

test("an unreachable site still returns a complete report", async () => {
  const readiness = await run({ [`${O}/agent-manifest.json`]: new TypeError("Failed to fetch") });
  assert.equal(readiness.checks.length, 7);
  assert.equal(readiness.verdict, "fail");
});
