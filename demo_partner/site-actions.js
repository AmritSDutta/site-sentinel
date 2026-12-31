// Registers Foxglove Studio's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The actions wrap the page object's methods. The business rules live there, not here.
// Import the page script by the same URL the page uses (no ?v= query).
import { App } from "./script.js";

/**
 * Describes the studio's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.priceQuoteAction());
    actions.register(SiteActions.setQuoteAction());
    actions.register(SiteActions.requestCallbackAction());
  }

  /**
   * Describe the read of the whole page state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_studio_state",
      description: "Read Foxglove Studio's packages, add-ons, prices, policies, contact details, the visitor's current quote with its version, the latest callback request, and the link to Site Sentinel's page. Call it before answering about prices, packages, policies or the current quote, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  /**
   * Describe the read that prices any selection without touching the visitor's quote.
   *
   * :return: The action definition.
   */
  static priceQuoteAction() {
    const ids = App.page.catalogIds();
    return {
      name: "price_quote",
      description: "Price a package with optional add-ons: one-time total, monthly total, weeks and deposit. Changes nothing on the page. Call it to answer what something would cost, without changing the visitor's quote.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["packageId"],
        properties: {
          packageId: { type: "string", enum: ids.packages, description: "Package id from website_get_studio_state." },
          addonIds: {
            type: "array",
            maxItems: ids.addons.length,
            items: { type: "string", enum: ids.addons },
            description: "Add-on ids from website_get_studio_state, each at most once. Leave out for none.",
          },
        },
      },
      execute: (args) => App.page.priceQuote(args),
    };
  }

  /**
   * Describe the reversible write that fills in the quote form.
   *
   * :return: The action definition.
   */
  static setQuoteAction() {
    const ids = App.page.catalogIds();
    return {
      name: "set_quote",
      description: "Call it only when the visitor asks to choose or change the package or add-ons in the quote. Replaces the quote form's package and add-ons, which the visitor can change on the page. Returns the updated state with the new version, or ok false with a reason. Does not request a callback.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["packageId"],
        properties: {
          packageId: { type: "string", enum: ids.packages, description: "Package id from website_get_studio_state." },
          addonIds: {
            type: "array",
            maxItems: ids.addons.length,
            items: { type: "string", enum: ids.addons },
            description: "The full list of add-on ids to select, each at most once. Leave out for none.",
          },
        },
      },
      execute: (args) => App.page.setQuote(args),
    };
  }

  /**
   * Describe the irreversible request the visitor must confirm.
   *
   * :return: The action definition.
   */
  static requestCallbackAction() {
    return {
      name: "request_callback",
      description: "Ask the studio to call the visitor about the chosen quote. First make sure a package is chosen and ask for the visitor's name, email and a morning or afternoon call. In the turn you call it, first call website_get_studio_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion. This demo saves the request in the page and sends nothing. Returns the reference.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "email", "window", "expectedVersion"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 80, description: "The name the visitor gave." },
          email: { type: "string", minLength: 3, maxLength: 120, description: "The email address the visitor gave." },
          window: { type: "string", enum: ["morning", "afternoon"], description: "When the visitor wants the call." },
          expectedVersion: { type: "integer", minimum: 0, description: "The latest version in this turn, from website_get_studio_state or from a quote change made after that read." },
        },
      },
      execute: (args) => App.page.requestCallback(args),
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
