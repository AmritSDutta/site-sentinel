// The Foxglove Studio page. It exports App, whose page object the assistant's actions
// (site-actions.js) and the page's own buttons and forms both call, so they share one
// set of rules and one state. Import this module by the same URL everywhere.
import { Pricing } from "./pricing.js";
import { SiteData } from "./site-data.js";

/**
 * The page's state and operations.
 *
 * Operations refuse bad input by returning {ok: false, reason, field} before changing
 * anything. They throw only on unexpected failures. None of them moves focus or resets a
 * form: the visitor may be typing in the chat when the assistant calls them.
 */
export class StudioPage {
  static EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /**
   * Bind the page's elements, render the catalog and start with an empty quote.
   */
  constructor() {
    this.version = 0;
    this.selection = { packageId: "", addonIds: [] };
    this.records = [];
    this.latest = null;
    this.packageSelect = document.getElementById("quote-package");
    this.addonBoxes = [];
    this.renderCatalog();
    this.renderForm();
    this.render();
    document.getElementById("callback-form").addEventListener("submit", this.onSubmit.bind(this));
  }

  /**
   * Build the package cards and the quote form's options from SiteData.
   */
  renderCatalog() {
    const grid = document.getElementById("packages-grid");
    grid.replaceChildren(...SiteData.PACKAGES.map(this.packageCard.bind(this)));
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "Choose a package";
    this.packageSelect.replaceChildren(none, ...SiteData.PACKAGES.map((pack) => {
      const option = document.createElement("option");
      option.value = pack.id;
      option.textContent = `${pack.name} (${Pricing.money(pack.priceCents)})`;
      return option;
    }));
    this.packageSelect.addEventListener("change", this.onFormChange.bind(this));
  }

  /**
   * Build one package card.
   *
   * :param pack: A package from SiteData.
   * :return: The card element.
   */
  packageCard(pack) {
    const card = document.createElement("article");
    card.className = "package";
    const title = document.createElement("h3");
    title.textContent = pack.name;
    const price = document.createElement("p");
    price.className = "price";
    price.textContent = Pricing.money(pack.priceCents);
    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `${pack.pages} · about ${pack.weeks} weeks`;
    const summary = document.createElement("p");
    summary.textContent = pack.summary;
    const list = document.createElement("ul");
    list.replaceChildren(...pack.includes.map((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      return item;
    }));
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button";
    button.textContent = `Choose ${pack.name}`;
    button.addEventListener("click", this.onChoosePackage.bind(this, pack.id));
    card.append(title, price, meta, summary, list, button);
    return card;
  }

  /**
   * Build the add-on checkboxes.
   */
  renderForm() {
    const holder = document.getElementById("addons-list");
    holder.replaceChildren(...SiteData.ADDONS.map((addon) => {
      const label = document.createElement("label");
      label.className = "addon";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.value = addon.id;
      box.addEventListener("change", this.onFormChange.bind(this));
      this.addonBoxes.push(box);
      const text = document.createElement("span");
      const price = `${Pricing.money(addon.priceCents)}${addon.billing === "monthly" ? " per month" : ""}`;
      text.textContent = `${addon.name}, ${price}. ${addon.summary}`;
      label.append(box, text);
      return label;
    }));
  }

  /**
   * Package ids and add-on ids the assistant may use, for the actions' schemas.
   *
   * :return: {packages, addons}.
   */
  catalogIds() {
    return {
      packages: SiteData.PACKAGES.map((item) => item.id),
      addons: SiteData.ADDONS.map((item) => item.id),
    };
  }

  /**
   * Return a fresh copy of the page state as plain JSON.
   *
   * :return: The catalog, the policies, the current quote, its version and the latest request.
   */
  getState() {
    const quote = this.selection.packageId ? Pricing.quote(this.selection.packageId, this.selection.addonIds) : null;
    return {
      studio: { ...SiteData.STUDIO },
      packages: SiteData.PACKAGES.map((pack) => ({ ...pack, includes: [...pack.includes], price: Pricing.money(pack.priceCents) })),
      addons: SiteData.ADDONS.map((addon) => ({ ...addon, price: Pricing.money(addon.priceCents) })),
      policies: { ...SiteData.POLICIES },
      callbackWindows: [...SiteData.CALLBACK_WINDOWS],
      selection: { packageId: this.selection.packageId, addonIds: [...this.selection.addonIds] },
      quote: quote && quote.ok ? quote : null,
      version: this.version,
      latestRequest: this.latest ? { ...this.latest } : null,
      siteSentinel: {
        name: "Site Sentinel",
        link: document.getElementById("sentinel-link").getAttribute("href"),
        what: "Checks this site's agentic readiness and security risk with no model calls. It checks only this site.",
        checks: new URL("./", document.URL).href,
      },
    };
  }

  /**
   * Price a selection without changing the page.
   *
   * :param args: {packageId, addonIds}.
   * :return: The quote, or {ok: false, reason, field}.
   */
  priceQuote(args) {
    return Pricing.quote(args.packageId, args.addonIds ?? []);
  }

  /**
   * Put a package and add-ons in the quote form, as the visitor would by clicking.
   *
   * :param args: {packageId, addonIds}.
   * :return: The new state, or {ok: false, reason, field} with nothing changed.
   */
  setQuote(args) {
    const quote = Pricing.quote(args.packageId, args.addonIds ?? []);
    if (!quote.ok) {
      return quote;
    }
    this.selection = { packageId: args.packageId, addonIds: [...(args.addonIds ?? [])] };
    this.version += 1;
    this.render();
    return this.getState();
  }

  /**
   * Check a callback request without changing anything. The assistant's dialog and the
   * page's own form both call this first.
   *
   * :param args: {name, email, window, expectedVersion}.
   * :return: {ok: true, quote, name, email, window} or {ok: false, reason, field}.
   */
  checkRequest(args) {
    const name = String(args.name ?? "").trim();
    const email = String(args.email ?? "").trim();
    if (name.length < 1 || name.length > 80) {
      return { ok: false, reason: "Enter your name, up to 80 characters.", field: "name" };
    }
    if (!StudioPage.EMAIL.test(email) || email.length > 120) {
      return { ok: false, reason: "Enter a valid email address.", field: "email" };
    }
    if (!SiteData.CALLBACK_WINDOWS.includes(args.window)) {
      return { ok: false, reason: "Choose morning or afternoon.", field: "window" };
    }
    if (!this.selection.packageId) {
      return { ok: false, reason: "Choose a package in the quote first.", field: "packageId" };
    }
    if (args.expectedVersion !== this.version) {
      return { ok: false, reason: "The quote changed since it was read. Read it again.", field: "expectedVersion" };
    }
    const quote = Pricing.quote(this.selection.packageId, this.selection.addonIds);
    return { ok: true, quote: quote, name: name, email: email, window: args.window };
  }

  /**
   * Save a callback request for the studio. This demo has no server: the request stays in
   * this page, and nothing is sent anywhere.
   *
   * :param args: {name, email, window, expectedVersion}.
   * :return: The receipt, or {ok: false, reason, field} with nothing changed.
   */
  requestCallback(args) {
    const check = this.checkRequest(args);
    if (!check.ok) {
      return check;
    }
    const reference = `FG-${String(this.records.length + 1).padStart(4, "0")}`;
    const record = {
      reference: reference,
      name: check.name,
      email: check.email,
      window: check.window,
      package: check.quote.package.name,
      addons: check.quote.addons.map((addon) => addon.name),
      oneTime: check.quote.oneTime,
      monthly: check.quote.monthly,
      weeks: check.quote.weeks,
    };
    this.records.push(record);
    this.latest = {
      ok: true,
      reference: reference,
      name: check.name,
      window: check.window,
      package: record.package,
      oneTime: record.oneTime,
      note: "Saved in this page only. This demo sends nothing.",
    };
    this.version += 1;
    this.render();
    return { ...this.latest };
  }

  /**
   * Return the last saved request in full, for tests and the page's own receipt.
   *
   * :return: The record, or null.
   */
  lastRecord() {
    return this.records.length ? { ...this.records[this.records.length - 1] } : null;
  }

  /**
   * Read the quote form into a selection.
   *
   * :return: {packageId, addonIds}.
   */
  readForm() {
    return {
      packageId: this.packageSelect.value,
      addonIds: this.addonBoxes.filter((box) => box.checked).map((box) => box.value),
    };
  }

  /**
   * Handle a change in the quote form.
   */
  onFormChange() {
    const form = this.readForm();
    if (!form.packageId) {
      this.selection = { packageId: "", addonIds: form.addonIds };
      this.version += 1;
      this.render();
      return;
    }
    const result = this.setQuote(form);
    document.getElementById("quote-status").textContent = result.ok === false ? result.reason : "";
  }

  /**
   * Handle a click on a package card.
   *
   * :param id: The package id.
   */
  onChoosePackage(id) {
    this.setQuote({ packageId: id, addonIds: this.selection.addonIds });
    document.getElementById("quote").scrollIntoView?.({ behavior: "smooth" });
  }

  /**
   * Handle the callback form's submit with the page's own check and operation.
   *
   * :param event: The submit event.
   */
  onSubmit(event) {
    event?.preventDefault?.();
    const result = this.requestCallback({
      name: document.getElementById("callback-name").value,
      email: document.getElementById("callback-email").value,
      window: document.getElementById("callback-window").value,
      expectedVersion: this.version,
    });
    const status = document.getElementById("callback-status");
    if (result.ok === false) {
      status.textContent = result.reason;
      document.getElementById(`callback-${result.field === "packageId" ? "name" : result.field}`)?.focus?.();
      return;
    }
    document.getElementById("callback-form").reset?.();
  }

  /**
   * Show the state in the page: the form, the totals and the latest request.
   */
  render() {
    this.packageSelect.value = this.selection.packageId;
    for (const box of this.addonBoxes) {
      box.checked = this.selection.addonIds.includes(box.value);
    }
    const quote = this.selection.packageId ? Pricing.quote(this.selection.packageId, this.selection.addonIds) : null;
    const set = (id, text) => {
      document.getElementById(id).textContent = text;
    };
    set("quote-summary", quote ? `${quote.package.name}${quote.addons.length ? ` with ${quote.addons.map((addon) => addon.name).join(", ")}` : ""}` : "No package chosen yet.");
    set("quote-total", quote ? quote.oneTime : "$0.00");
    set("quote-monthly", quote ? quote.monthly : "None");
    set("quote-weeks", quote ? `About ${quote.weeks} weeks` : "-");
    set("quote-deposit", quote ? quote.deposit : "$0.00");
    set("callback-status", this.latest
      ? `Request ${this.latest.reference} saved for a ${this.latest.window} call. This demo sends nothing.`
      : "");
  }
}

/**
 * Holds the single page object that site-actions.js and the page's handlers share.
 */
export class App {
  static page = new StudioPage();
}
