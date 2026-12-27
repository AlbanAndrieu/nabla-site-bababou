import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { compareSafeZapReports } from "../scripts/security/compare-zap-safe-sarif.mjs";

const script = fileURLToPath(
  new URL("../scripts/security/compare-zap-safe-sarif.mjs", import.meta.url),
);

function report(rows) {
  const ids = [...new Set(rows.map(({ id }) => id))];
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "ZAP",
            rules: ids.map((id) => ({
              id,
              shortDescription: { text: `ZAP rule ${id}` },
            })),
          },
        },
        results: rows.map(({ id, severity }) => ({
          ruleId: id,
          level: severity === "HIGH" ? "error" : "warning",
          message: { text: `ZAP rule ${id}` },
        })),
      },
    ],
  };
}

test("unchanged sanitized ZAP report does not imply vulnerability-free coverage", () => {
  const rows = [
    { id: "10055", severity: "MEDIUM" },
    { id: "10055", severity: "MEDIUM" },
    { id: "90003", severity: "MEDIUM" },
  ];
  const comparison = compareSafeZapReports(report(rows), report(rows));
  assert.equal(comparison.status, "UNCHANGED");
  assert.deepEqual(comparison.baseline, { high: 0, medium: 3 });
  assert.equal(
    comparison.limitations,
    "COUNT_ONLY_NO_COVERAGE_OR_REMEDIATION_PROOF",
  );
});

test("reduction in MEDIUM findings is not declared remediation", () => {
  const before = report([
    { id: "10055", severity: "MEDIUM" },
    { id: "10055", severity: "MEDIUM" },
    { id: "10098", severity: "MEDIUM" },
  ]);
  const after = report([
    { id: "10055", severity: "MEDIUM" },
    { id: "10055", severity: "MEDIUM" },
  ]);
  const comparison = compareSafeZapReports(before, after);
  assert.equal(comparison.status, "LOWER_COUNT_UNVERIFIED");
  assert.deepEqual(
    comparison.changes.find((x) => x.ruleId === "10098"),
    {
      ruleId: "10098",
      severity: "MEDIUM",
      previousCount: 1,
      currentCount: 0,
      delta: -1,
    },
  );
});

test("new HIGH and MEDIUM are visible only as numeric rule IDs", () => {
  const comparison = compareSafeZapReports(
    report([]),
    report([
      { id: "10038", severity: "MEDIUM" },
      { id: "10038", severity: "MEDIUM" },
      { id: "10020", severity: "HIGH" },
    ]),
  );
  assert.equal(comparison.status, "FINDING_COUNT_INCREASE");
  assert.deepEqual(comparison.current, { high: 1, medium: 2 });
  assert.equal(comparison.changes.length, 2);
});

test("unminimized source locations, URLs and messages are rejected", () => {
  const privateReport = report([{ id: "10055", severity: "MEDIUM" }]);
  privateReport.runs[0].results[0].locations = [
    {
      physicalLocation: {
        artifactLocation: { uri: "https://private.example" },
      },
    },
  ];
  assert.throws(() => compareSafeZapReports(report([]), privateReport));
});

test("duplicate or non-numeric rule declarations are rejected", () => {
  const altered = report([{ id: "10055", severity: "MEDIUM" }]);
  altered.runs[0].tool.driver.rules.push(altered.runs[0].tool.driver.rules[0]);
  assert.throws(() => compareSafeZapReports(altered, report([])));
});

test("CLI prints only numeric IDs and counts, never private input paths", () => {
  const dir = mkdtempSync(join(tmpdir(), "bababou-zap-compare-"));
  try {
    const source = join(dir, "SECRET-before.sarif");
    const target = join(dir, "SECRET-after.sarif");
    writeFileSync(source, JSON.stringify(report([])), { mode: 0o600 });
    writeFileSync(
      target,
      JSON.stringify(report([{ id: "10055", severity: "MEDIUM" }])),
      { mode: 0o600 },
    );
    const run = spawnSync(
      process.execPath,
      [script, source, target, "--strict"],
      {
        encoding: "utf8",
      },
    );
    assert.equal(run.status, 2);
    assert.match(run.stdout, /FINDING_COUNT_INCREASE/);
    assert.doesNotMatch(run.stdout + run.stderr, /SECRET|private\.example/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the comparator rejects non-string IDs through the same safe evidence contract", () => {
  const corrupted = report([{ id: "10055", severity: "MEDIUM" }]);
  corrupted.runs[0].tool.driver.rules[0].id = 10055;
  corrupted.runs[0].results[0].ruleId = 10055;
  assert.throws(
    () => compareSafeZapReports(report([]), corrupted),
    /ZAP_MINIMIZED_RULE_INVALID/,
  );
});
