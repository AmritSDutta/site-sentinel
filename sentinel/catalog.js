// The list of checks. docs/checks.md documents the same IDs; a test keeps them in sync.

/**
 * Static description of every check.
 */
export class Catalog {
  static CHECKS = [
    { id: "R01", kind: "readiness", title: "agent-manifest.json present and valid" },
    { id: "R02", kind: "readiness", title: "Manifest declares networks" },
    { id: "R03", kind: "readiness", title: "Referenced network files valid" },
    { id: "R04", kind: "readiness", title: "Cross-origin read allowed" },
    { id: "R05", kind: "readiness", title: "agent-mcp.json discovery file" },
    { id: "R06", kind: "readiness", title: ".well-known discovery files" },
    { id: "R07", kind: "readiness", title: "Front agent declared in network file" },
    { id: "S01", kind: "security", title: "Open peer policy" },
    { id: "S02", kind: "security", title: "Missing or wildcard allowed_peers" },
    { id: "S03", kind: "security", title: "Write or irreversible action without a declared confirmation gate" },
    { id: "S04", kind: "security", title: "Prompt-injection pattern in published text" },
    { id: "S05", kind: "security", title: "External origin not pinned in allowed_peers" },
    { id: "S06", kind: "security", title: "Non-HTTPS origin" },
    { id: "S07", kind: "security", title: "Secret-like value published" },
  ];

  /**
   * Return a copy of the catalog.
   *
   * :return: A list of {id, kind, title}.
   */
  static list() {
    return Catalog.CHECKS.map((check) => ({ ...check }));
  }
}
