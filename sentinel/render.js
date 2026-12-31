// Plain-text rendering of a report, for chat replies and logs.

/**
 * Formats reports as text.
 */
export class Render {
  /**
   * Format a report.
   *
   * :param report: An Inspector.inspect report.
   * :return: A multi-line string.
   */
  static toText(report) {
    const lines = [
      `Target: ${report.target}`,
      `Agentic Readiness: ${report.readiness.verdict.toUpperCase()}`,
      ...report.readiness.checks.map((check) => `  [${check.status}] ${check.id} ${check.title}: ${check.detail}`),
      `Security Risk: ${report.security.risk.toUpperCase()}${report.security.assessed ? "" : " (not assessed: no manifest)"}`,
    ];
    if (report.security.findings.length === 0) {
      lines.push("  No findings.");
    }
    for (const finding of report.security.findings) {
      lines.push(`  [${finding.severity}] ${finding.id} ${finding.title}: ${finding.detail}`);
    }
    return lines.join("\n");
  }
}
