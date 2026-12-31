// Quote arithmetic. Pure functions: no page, no state.
import { SiteData } from "./site-data.js";

/**
 * Prices a package with add-ons.
 */
export class Pricing {
  /**
   * Format whole cents as dollars, as the page shows them.
   *
   * :param cents: An integer number of cents.
   * :return: A string such as "$2,400.00".
   */
  static money(cents) {
    return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  /**
   * Price a package and add-ons. It changes nothing.
   *
   * :param packageId: A package id.
   * :param addonIds: A list of add-on ids, without repeats.
   * :return: {ok: true, ...quote} or {ok: false, reason, field}.
   */
  static quote(packageId, addonIds = []) {
    const pack = SiteData.packageById(packageId);
    if (!pack) {
      return { ok: false, reason: "Choose one of the packages.", field: "packageId" };
    }
    if (!Array.isArray(addonIds) || new Set(addonIds).size !== addonIds.length) {
      return { ok: false, reason: "List each add-on at most once.", field: "addonIds" };
    }
    let oneTimeCents = pack.priceCents;
    let monthlyCents = 0;
    let weeks = pack.weeks;
    const addons = [];
    for (const id of addonIds) {
      const addon = SiteData.addonById(id);
      if (!addon) {
        return { ok: false, reason: `There is no add-on called ${JSON.stringify(String(id)).slice(0, 40)}.`, field: "addonIds" };
      }
      if (addon.billing === "monthly") {
        monthlyCents += addon.priceCents;
      } else {
        oneTimeCents += addon.priceCents;
      }
      weeks += addon.extraWeeks;
      addons.push({ id: addon.id, name: addon.name, billing: addon.billing, price: Pricing.money(addon.priceCents) });
    }
    return {
      ok: true,
      package: { id: pack.id, name: pack.name, price: Pricing.money(pack.priceCents) },
      addons: addons,
      oneTimeCents: oneTimeCents,
      oneTime: Pricing.money(oneTimeCents),
      monthlyCents: monthlyCents,
      monthly: monthlyCents ? `${Pricing.money(monthlyCents)} per month` : "None",
      weeks: weeks,
      depositCents: Math.round(oneTimeCents * 0.3),
      deposit: Pricing.money(Math.round(oneTimeCents * 0.3)),
    };
  }
}
