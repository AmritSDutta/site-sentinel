import assert from "node:assert/strict";
import test from "node:test";
import { Pricing } from "../pricing.js";
import { SiteData } from "../site-data.js";

test("a package alone is priced from the catalog", () => {
  const quote = Pricing.quote("launch");
  assert.equal(quote.ok, true);
  assert.equal(quote.oneTime, "$2,400.00");
  assert.equal(quote.monthly, "None");
  assert.equal(quote.weeks, 3);
  assert.equal(quote.deposit, "$720.00");
});

test("one-time add-ons add to the total and the timeline, worked out by hand", () => {
  // 6800 + 1200 + 900 + 750 = 9650 dollars. 6 + 1 + 1 + 0 = 8 weeks. 30% = 2895.
  const quote = Pricing.quote("studio", ["agent_ready", "copywriting", "a11y_audit"]);
  assert.equal(quote.oneTime, "$9,650.00");
  assert.equal(quote.weeks, 8);
  assert.equal(quote.deposit, "$2,895.00");
});

test("the monthly add-on stays out of the one-time total", () => {
  const quote = Pricing.quote("atelier", ["care_plan"]);
  assert.equal(quote.oneTime, "$14,500.00");
  assert.equal(quote.monthly, "$180.00 per month");
  assert.equal(quote.weeks, 10);
});

test("unknown ids and repeats are refused with the field", () => {
  assert.deepEqual(Pricing.quote("nope"), { ok: false, reason: "Choose one of the packages.", field: "packageId" });
  assert.equal(Pricing.quote("launch", ["care_plan", "care_plan"]).field, "addonIds");
  assert.equal(Pricing.quote("launch", ["ghost"]).field, "addonIds");
  assert.equal(Pricing.quote("launch", "care_plan").ok, false);
});

test("an echoed unknown add-on id is quoted and truncated", () => {
  const reason = Pricing.quote("launch", ["x".repeat(500)]).reason;
  assert.ok(reason.length < 120);
});

test("catalog ids are unique and every price is a whole number of cents", () => {
  for (const list of [SiteData.PACKAGES, SiteData.ADDONS]) {
    assert.equal(new Set(list.map((item) => item.id)).size, list.length);
    for (const item of list) {
      assert.ok(Number.isInteger(item.priceCents) && item.priceCents > 0, item.id);
    }
  }
});
