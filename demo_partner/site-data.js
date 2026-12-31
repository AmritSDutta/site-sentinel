// Everything Foxglove Studio sells, in one place. The page renders from it, the quote
// is computed from it, and the assistant reads it through the page's own read action.

/**
 * The studio's catalog, policies and contact details. Prices are whole US cents.
 */
export class SiteData {
  static STUDIO = {
    name: "Foxglove Studio",
    tagline: "Websites that people and AI agents can both use.",
    email: "hello@foxglove.example",
    phone: "+1 555 0100",
    hours: "Monday to Friday, 9:00 to 17:00 Eastern Time",
  };

  static PACKAGES = [
    {
      id: "launch",
      name: "Launch",
      priceCents: 240000,
      weeks: 3,
      pages: "Up to 5 pages",
      summary: "A fast, accessible site for a small business or a project.",
      includes: ["Up to 5 pages", "Responsive design", "Contact form", "Deployment to your static host"],
    },
    {
      id: "studio",
      name: "Studio",
      priceCents: 680000,
      weeks: 6,
      pages: "Up to 12 pages",
      summary: "A fuller site with a blog, a content editor and a design system.",
      includes: ["Up to 12 pages", "Blog with a content editor", "Design system", "Analytics set-up"],
    },
    {
      id: "atelier",
      name: "Atelier",
      priceCents: 1450000,
      weeks: 10,
      pages: "Custom scope",
      summary: "A custom build with interactive features, planned together from day one.",
      includes: ["Scope agreed in a workshop", "Custom interactive features", "Content strategy", "Launch support"],
    },
  ];

  static ADDONS = [
    {
      id: "agent_ready",
      name: "Agent-ready setup",
      priceCents: 120000,
      billing: "one-time",
      extraWeeks: 1,
      summary: "An embedded assistant, an agent manifest and an agent network, so AI agents can use your site.",
    },
    {
      id: "copywriting",
      name: "Copywriting (per 5 pages)",
      priceCents: 90000,
      billing: "one-time",
      extraWeeks: 1,
      summary: "We write the words for five pages with you.",
    },
    {
      id: "a11y_audit",
      name: "Accessibility audit",
      priceCents: 75000,
      billing: "one-time",
      extraWeeks: 0,
      summary: "A written audit against WCAG 2.2 AA with fixes listed by priority.",
    },
    {
      id: "care_plan",
      name: "Care plan",
      priceCents: 18000,
      billing: "monthly",
      extraWeeks: 0,
      summary: "Updates, backups and up to two hours of changes each month.",
    },
  ];

  static CALLBACK_WINDOWS = ["morning", "afternoon"];

  static POLICIES = {
    payment: "30% deposit to start the work. The balance is due at launch.",
    revisions: "Each package includes two rounds of revisions.",
    hosting: "We do not host sites. We deploy to your own static host.",
    currency: "Prices are in US dollars and exclude tax.",
    timeline: "Weeks count from the day the deposit arrives.",
  };

  /**
   * Find a package.
   *
   * :param id: The package id.
   * :return: The package or undefined.
   */
  static packageById(id) {
    return SiteData.PACKAGES.find((item) => item.id === id);
  }

  /**
   * Find an add-on.
   *
   * :param id: The add-on id.
   * :return: The add-on or undefined.
   */
  static addonById(id) {
    return SiteData.ADDONS.find((item) => item.id === id);
  }
}
