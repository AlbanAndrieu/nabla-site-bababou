import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  formatScanReceipt,
  makeScanReceipt,
} from "../scripts/security/scan-run-receipt.mjs";

const script = fileURLToPath(new URL("../scripts/security/scan-run-receipt.mjs", import.meta.url));
const environment = {
  GITHUB_REPOSITORY: "AlbanAndrieu/nabla-site-bababou",
  GITHUB_RUN_ID: "123456",
  GITHUB_RUN_ATTEMPT: "2",
  GITHUB_SHA: "a".repeat(40),
  DEPLOYED_SHA: "b".repeat(40),
};

test("Nuclei receipt is minimal, source-only, and never a provenance attestation", () => {
  const receipt = makeScanReceipt(
    environment, "nuclei", "success", new Date("2026-12-09T20:01:00Z"),
  );
  assert.equal(receipt.marker, "nabla-site-bababou/nuclei/123456");
  assert.equal(receipt.github_run_attempt, 2);
  assert.equal(receipt.workflow_sha, "a".repeat(40));
  assert.equal(receipt.deployed_sha, null);
  assert.equal(receipt.scanner_step_outcome, "success");
  assert.match(receipt.provenance, /UNVERIFIED/);
  assert.match(receipt.scan_completion, /NOT_ATTESTED/);
  assert.equal(receipt.observed_at, "2026-12-09T20:01:00.000Z");
  const summary = formatScanReceipt(receipt);
  assert.match(summary, /Security scan run correlation/);
  assert.doesNotMatch(summary, /PRIVATE|Authorization|Cookie|\/en\/nre/);
});

test("ZAP receipt distinguishes deployed SHA from workflow SHA", () => {
  const receipt = makeScanReceipt(environment, "zap", "skipped");
  assert.equal(receipt.marker, "nabla-site-bababou/zap/123456");
  assert.equal(receipt.workflow_sha, "a".repeat(40));
  assert.equal(receipt.deployed_sha, "b".repeat(40));
  assert.equal(receipt.scanner_step_outcome, "skipped");
});

test("Receipt rejects spoofed run ids, unexpected repositories and missing deployed SHA", () => {
  for (const change of [
    { GITHUB_RUN_ID: "12\nX-Injected: yes" },
    { GITHUB_RUN_ID: "manual-CHG123" },
    { GITHUB_SHA: "sha-not-40-characters" },
    { GITHUB_RUN_ATTEMPT: "no" },
    { GITHUB_REPOSITORY: "evil/repository" },
  ]) {
    assert.throws(() => makeScanReceipt({ ...environment, ...change }, "nuclei", "success"));
  }
  assert.throws(() => makeScanReceipt(environment, "ssh-audit", "success"));
  assert.throws(() => makeScanReceipt(environment, "zap", "COMPLETE"));
  assert.throws(() => makeScanReceipt({ ...environment, DEPLOYED_SHA: "" }, "zap", "success"));
});

test("CLI appends only sanitized evidence to GitHub Step Summary", () => {
  const dir = mkdtempSync(join(tmpdir(), "scan-receipt-"));
  try {
    const file = join(dir, "summary.md");
    const run = spawnSync(process.execPath, [script, "nuclei", "failure"], {
      encoding: "utf8",
      env: { ...process.env, ...environment, GITHUB_STEP_SUMMARY: file, SCAN_SECRET: "PRIVATE" },
    });
    assert.equal(run.status, 0, run.stderr);
    const summary = readFileSync(file, "utf8");
    assert.match(summary, /nabla-site-bababou\/nuclei\/123456/);
    assert.doesNotMatch(summary + run.stdout + run.stderr, /PRIVATE/);
    const rejected = spawnSync(process.execPath, [script, "zap", "success"], {
      encoding: "utf8",
      env: { ...process.env, ...environment, DEPLOYED_SHA: "PRIVATE", GITHUB_STEP_SUMMARY: file },
    });
    assert.equal(rejected.status, 1);
    assert.doesNotMatch(rejected.stdout + rejected.stderr, /PRIVATE/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
