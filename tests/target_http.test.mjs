import assert from "node:assert/strict";
import test from "node:test";
import { Http } from "../sentinel/http.js";
import { Target } from "../sentinel/target.js";
import { FakeSite } from "./fake_site.mjs";

test("Target accepts https and loopback http", () => {
  assert.equal(Target.parse("https://a.test").manifestUrl, "https://a.test/agent-manifest.json");
  assert.equal(Target.parse("http://localhost:8080/sample_site/").base, "http://localhost:8080/sample_site/");
  assert.equal(Target.parse("http://127.0.0.1:1/").ok, true);
});

test("Target maps pages, files and folders to a base folder", () => {
  assert.equal(Target.parse("https://a.test/x/index.html?q=1#h").base, "https://a.test/x/");
  assert.equal(Target.parse("https://a.test/x/agent-manifest.json").base, "https://a.test/x/");
  assert.equal(Target.parse("https://a.test/x").base, "https://a.test/x/");
});

test("Target refuses bad input", () => {
  for (const bad of ["", "   ", null, "not a url", "http://a.test", "ftp://a.test", "javascript:alert(1)", "https://u:p@a.test/", "file:///etc/passwd"]) {
    const result = Target.parse(bad);
    assert.equal(result.ok, false, String(bad));
    assert.ok(result.reason.length > 0);
  }
});

test("Http returns text and headers on success", async () => {
  const fetch = FakeSite.fetch({ "https://a.test/f": "hello" });
  const result = await Http.getText("https://a.test/f", { fetch });
  assert.equal(result.ok, true);
  assert.equal(result.text, "hello");
  assert.equal(result.headers.get("access-control-allow-origin"), "*");
});

test("Http reports a non-2xx status", async () => {
  const result = await Http.getText("https://a.test/missing", { fetch: FakeSite.fetch({}) });
  assert.equal(result.ok, false);
  assert.equal(result.error, "http");
  assert.equal(result.status, 404);
});

test("Http turns a thrown fetch into a network error", async () => {
  const fetch = FakeSite.fetch({ "https://a.test/f": new TypeError("Failed to fetch") });
  const result = await Http.getText("https://a.test/f", { fetch });
  assert.equal(result.error, "network");
});

test("Http times out and aborts the request", async () => {
  let aborted = false;
  const fetch = (url, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener("abort", () => {
      aborted = true;
      reject(new DOMException("aborted", "AbortError"));
    });
  });
  const result = await Http.getText("https://a.test/slow", { fetch, timeoutMs: 20 });
  assert.equal(result.error, "timeout");
  assert.equal(aborted, true);
});

test("Http enforces the size cap by content and by header", async () => {
  const big = "x".repeat(50);
  const byBody = await Http.getText("https://a.test/f", { fetch: FakeSite.fetch({ "https://a.test/f": big }), maxBytes: 10 });
  assert.equal(byBody.error, "too_large");
  const byHeader = await Http.getText("https://a.test/f", {
    fetch: FakeSite.fetch({ "https://a.test/f": { status: 200, body: big, headers: { "content-length": "9999" } } }),
    maxBytes: 100,
  });
  assert.equal(byHeader.error, "too_large");
});

test("Http refuses a redirect to another origin", async () => {
  const fetch = async () => FakeSite.response("https://evil.test/f", 200, "x", "*");
  const result = await Http.getText("https://a.test/f", { fetch });
  assert.equal(result.error, "redirect");
});

test("Http sends GET, omits credentials", async () => {
  const log = [];
  let init;
  const inner = FakeSite.fetch({ "https://a.test/f": "x" }, { log });
  await Http.getText("https://a.test/f", { fetch: (u, i) => { init = i; return inner(u, i); } });
  assert.equal(log[0].method, "GET");
  assert.equal(init.credentials, "omit");
});

test("Http parseJson never throws", () => {
  assert.equal(Http.parseJson("{").ok, false);
  assert.deepEqual(Http.parseJson('{"a":1}').value, { a: 1 });
});
