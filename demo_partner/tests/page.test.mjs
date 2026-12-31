// The page's own controls, with a DOM stand-in. One page per file.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { StubDocument } from "./stub_document.mjs";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
globalThis.document = StubDocument.fromHtml(html, "http://127.0.0.1:8081/");
const { App } = await import("../script.js");
const { SiteData } = await import("../site-data.js");
const page = App.page;
const text = (id) => document.getElementById(id).textContent;

test("the catalog is rendered from SiteData", () => {
  const cards = document.getElementById("packages-grid").children;
  assert.equal(cards.length, SiteData.PACKAGES.length);
  assert.equal(document.getElementById("quote-package").children.length, SiteData.PACKAGES.length + 1);
  assert.equal(document.getElementById("addons-list").children.length, SiteData.ADDONS.length);
});

test("the page starts with an empty quote", () => {
  assert.equal(text("quote-summary"), "No package chosen yet.");
  assert.equal(text("quote-total"), "$0.00");
  assert.equal(page.getState().quote, null);
});

test("clicking a package card selects it and shows its price", () => {
  const card = document.getElementById("packages-grid").children[1];
  card.children.at(-1).dispatch("click");
  assert.equal(page.getState().selection.packageId, "studio");
  assert.equal(text("quote-total"), "$6,800.00");
  assert.equal(document.getElementById("quote-package").value, "studio");
});

test("ticking add-ons in the form updates the quote", () => {
  page.addonBoxes[0].checked = true;
  page.addonBoxes[3].checked = true;
  document.getElementById("quote-package").dispatch("change");
  assert.deepEqual(page.getState().selection.addonIds, ["agent_ready", "care_plan"]);
  assert.equal(text("quote-total"), "$8,000.00");
  assert.equal(text("quote-monthly"), "$180.00 per month");
  assert.equal(text("quote-weeks"), "About 7 weeks");
  assert.equal(text("quote-deposit"), "$2,400.00");
  assert.match(text("quote-summary"), /Studio with Agent-ready setup, Care plan/);
});

test("every change bumps the version, and a refused change does not", () => {
  const before = page.getState().version;
  assert.equal(page.setQuote({ packageId: "ghost" }).ok, false);
  assert.equal(page.getState().version, before);
  page.setQuote({ packageId: "launch", addonIds: [] });
  assert.equal(page.getState().version, before + 1);
});

test("a callback is refused until the form is valid, and nothing is saved", () => {
  const state = page.getState();
  const good = { name: "Ana", email: "ana@example.com", window: "morning", expectedVersion: state.version };
  for (const [change, field] of [
    [{ name: "" }, "name"],
    [{ name: "x".repeat(81) }, "name"],
    [{ email: "nope" }, "email"],
    [{ window: "night" }, "window"],
    [{ expectedVersion: state.version - 1 }, "expectedVersion"],
  ]) {
    const result = page.requestCallback({ ...good, ...change });
    assert.equal(result.ok, false);
    assert.equal(result.field, field);
  }
  assert.equal(page.lastRecord(), null);
});

test("the page's form shows the refusal reason", () => {
  document.getElementById("callback-name").value = "";
  document.getElementById("callback-email").value = "ana@example.com";
  document.getElementById("callback-window").value = "morning";
  document.getElementById("callback-form").dispatch("submit", { preventDefault() {} });
  assert.equal(text("callback-status"), "Enter your name, up to 80 characters.");
});

test("a valid request is saved once, numbered, and a stale retry is refused", () => {
  const version = page.getState().version;
  const args = { name: "Ana", email: "ana@example.com", window: "morning", expectedVersion: version };
  const receipt = page.requestCallback(args);
  assert.equal(receipt.ok, true);
  assert.equal(receipt.reference, "FG-0001");
  assert.match(receipt.note, /sends nothing/);
  assert.equal(page.requestCallback(args).ok, false);
  assert.equal(page.lastRecord().email, "ana@example.com");
  assert.equal(page.getState().latestRequest.email, undefined, "The state must not repeat the visitor's email.");
});

test("no package means no callback", () => {
  page.selection = { packageId: "", addonIds: [] };
  const result = page.requestCallback({ name: "Ana", email: "ana@example.com", window: "morning", expectedVersion: page.version });
  assert.equal(result.field, "packageId");
});

test("the Site Sentinel link is read from the page's own anchor", () => {
  // The stand-in does not parse attributes, so give it the anchor's href from the HTML.
  const href = /<a id="sentinel-link" href="([^"]+)"/.exec(html)[1];
  assert.match(href, /^https?:\/\/.+\/sample_site\/$/);
  document.getElementById("sentinel-link").setAttribute("href", href);
  assert.equal(page.getState().siteSentinel.link, href);
});

test("the state gives the address Site Sentinel may check: this site's own folder", () => {
  assert.equal(page.getState().siteSentinel.checks, "http://127.0.0.1:8081/");
});

test("the demo's served origin is one Site Sentinel approves", async () => {
  const { Partners } = await import("../../bridge/partners.js");
  assert.ok(Partners.ORIGINS.includes(new URL(page.getState().siteSentinel.checks).origin));
});

test("the page text matches the data it describes", () => {
  assert.ok(html.includes("30% deposit"));
  assert.ok(html.includes(SiteData.STUDIO.email));
  assert.ok(html.includes(SiteData.STUDIO.phone));
  assert.ok(SiteData.POLICIES.payment.startsWith("30%"));
});
