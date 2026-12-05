/**
 * Compare only validated, minimized Bababou ZAP SARIF reports.
 * No hostnames, file paths, free-form messages or HTTP evidence in output.
 * Differences are evidence to investigate, NOT confirmed remediations.
 */
import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { renderSafeZapSarif } from "./render-zap-safe-report.mjs";

const MAX_BYTES = 1_000_000;

function countRules(report) {
  // Strict schema validation blocks any unminimized SARIF or injected fields.
  const validated = renderSafeZapSarif(report);
  const counts = new Map();
  for (const result of report.runs[0].results) {
    const key = `${result.level}:${result.ruleId}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return { counts, high: validated.high, medium: validated.medium };
}

export function compareSafeZapReports(before, after) {
  const baseline = countRules(before);
  const current = countRules(after);
  const ids = [
    ...new Set([...baseline.counts.keys(), ...current.counts.keys()]),
  ].sort();
  const changes = ids.map((key) => {
    const [level, ruleId] = key.split(":");
    const previousCount = baseline.counts.get(key) ?? 0;
    const currentCount = current.counts.get(key) ?? 0;
    return {
      ruleId,
      severity: level === "error" ? "HIGH" : "MEDIUM",
      previousCount,
      currentCount,
      delta: currentCount - previousCount,
    };
  });
  const increased = changes.filter((change) => change.delta > 0);
  const decreased = changes.filter((change) => change.delta < 0);
  return {
    baseline: { high: baseline.high, medium: baseline.medium },
    current: { high: current.high, medium: current.medium },
    status: increased.length
      ? "FINDING_COUNT_INCREASE"
      : decreased.length
        ? "LOWER_COUNT_UNVERIFIED"
        : "UNCHANGED",
    changes,
    limitations: "COUNT_ONLY_NO_COVERAGE_OR_REMEDIATION_PROOF",
  };
}

function readMinimized(path) {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.size === 0 || stat.size > MAX_BYTES) {
    throw new Error("INVALID_MINIMIZED_SARIF");
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

function main(argv) {
  if (
    argv.length < 2 ||
    argv.length > 3 ||
    (argv.length === 3 && argv[2] !== "--strict")
  ) {
    throw new Error("EXPECTED_TWO_MINIMIZED_SARIF_INPUTS");
  }
  const comparison = compareSafeZapReports(
    readMinimized(argv[0]),
    readMinimized(argv[1]),
  );
  console.log(JSON.stringify(comparison));
  if (
    argv[2] === "--strict" &&
    comparison.status === "FINDING_COUNT_INCREASE"
  ) {
    process.exitCode = 2;
  }
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    main(process.argv.slice(2));
  } catch {
    // Never echo private filenames, user-provided SARIF or stack traces.
    console.error("ZAP_SAFE_COMPARISON_REJECTED");
    process.exitCode = 1;
  }
}
