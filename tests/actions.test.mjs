import assert from "node:assert/strict";
import test from "node:test";
import { ActionRegistry, validateData } from "../runtime/actions.js";
import { Catalog } from "../sentinel/catalog.js";
import { FakeSite } from "./fake_site.mjs";
import { SentinelActions } from "../sentinel/actions.js";

const SCOPE = { base: "http://localhost:8080", network: "site_sentinel" };

function register(moduleRegister) {
  const registry = new ActionRegistry();
  const facade = { register: (definition) => registry.register(SCOPE, definition) };
  moduleRegister(facade);
  return registry;
}

test("the runtime accepts both actions and they are read-only", () => {
  const registry = register((facade) => SentinelActions.register(facade));
  const catalog = registry.catalog(SCOPE);
  assert.deepEqual(catalog.map((action) => action.name).sort(), ["inspect_site", "list_checks"]);
  for (const action of catalog) {
    assert.equal(action.effect, "read");
  }
});

test("site-actions.js registers the manifest's agentTools exactly", async () => {
  const { registerActions } = await import("../site-actions.js");
  const manifest = JSON.parse(await (await import("node:fs/promises")).readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const names = register(registerActions).catalog(SCOPE).map((action) => action.name).sort();
  assert.deepEqual(names, [...manifest.actions.agentTools].sort());
});

test("bridge-actions.js shares reads with every caller", async () => {
  const { registerActions } = await import("../bridge/bridge-actions.js");
  const registry = register(registerActions);
  const entries = [...registry.entries.values()];
  assert.equal(entries.length, 2);
  for (const entry of entries) {
    assert.equal(entry.availability, "bridge");
    assert.deepEqual(entry.callerOrigins, ["*"]);
    assert.equal(entry.effect, "read");
  }
});

test("inspect_site validates its arguments against the schema", () => {
  const [inspect] = SentinelActions.definitions();
  assert.doesNotThrow(() => validateData(inspect.inputSchema, { url: "https://a.test" }));
  assert.throws(() => validateData(inspect.inputSchema, {}));
  assert.throws(() => validateData(inspect.inputSchema, { url: "https://a.test", extra: 1 }));
  assert.throws(() => validateData(inspect.inputSchema, { url: "" }));
});

test("inspect_site returns a report from an injected fetch", async () => {
  const [inspect] = SentinelActions.definitions({}, {
    fetch: FakeSite.fetch(FakeSite.goodSite("https://good.test")),
    environment: "headless",
  });
  const result = await inspect.execute({ url: "https://good.test/" });
  assert.equal(result.ok, true);
  assert.equal(result.report.readiness.verdict, "pass");
  assert.equal(result.report.security.risk, "low");
});

test("inspect_site refuses a bad address by returning, not throwing", async () => {
  const [inspect] = SentinelActions.definitions();
  const result = await inspect.execute({ url: "http://plain.example" });
  assert.equal(result.ok, false);
  assert.ok(result.reason);
});

test("list_checks returns the catalog", async () => {
  const [, list] = SentinelActions.definitions();
  assert.deepEqual((await list.execute({})).checks, Catalog.list());
});
