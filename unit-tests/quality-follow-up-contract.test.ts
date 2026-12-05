import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const skillUrl = new URL(
  "../.agents/skills/quality-follow-up/SKILL.md",
  import.meta.url,
);
const gateUrl = new URL("../scripts/agent-quality-gate.sh", import.meta.url);
const supportUrl = new URL("../scripts/lib/agent-quality-support.sh", import.meta.url);
const canonicalGateUrl = new URL("../scripts/quality-gate.sh", import.meta.url);
const publishUrl = new URL("../scripts/agent-publish.sh", import.meta.url);
const packageUrl = new URL("../package.json", import.meta.url);

test("quality skill preserves residual work and explicit evidence statuses", async () => {
  const skill = await readFile(skillUrl, "utf8");
  assert.match(skill, /docs\/roadmap\.md/);
  assert.match(skill, /pass_triage\.py/);
  assert.match(skill, /CODED/);
  assert.match(skill, /TESTED/);
  assert.match(skill, /DEPLOYED/);
  assert.match(skill, /NOT_RUN/);
  assert.match(skill, /PR.*Draft/);
});

test("quality skill delegates deterministic checks but repairs the first real defect", async () => {
  const skill = await readFile(skillUrl, "utf8");
  const triage = await readFile(
    new URL("../scripts/agent/pass_triage.py", import.meta.url), "utf8"
  );
  assert.match(skill, /premier échec/);
  assert.match(skill, /formateur/);
  assert.match(skill, /ne jamais désactiver BetterLeaks/);
  assert.match(triage, /def choose\(/);
  assert.match(triage, /def report\(/);
});

test("agent fix mode converges through shared support and publisher owns strict proof", async () => {
  const [gate, support, publish] = await Promise.all([
    readFile(gateUrl, "utf8"),
    readFile(supportUrl, "utf8"),
    readFile(publishUrl, "utf8"),
  ]);

  assert.match(gate, /QUALITY_FIX_PASSES/);
  assert.match(gate, /precommit_fix_until_stable/);
  assert.match(gate, /applied deterministic fixes; retrying without log analysis/);
  assert.match(gate, /QG_PRECOMMIT_FAILED: auto-fix made no further progress/);
  assert.match(gate, /QG_FIX_DID_NOT_CONVERGE/);
  assert.match(gate, /bash scripts\/quality-gate\.sh --publish/);
  assert.match(support, /workspace_fingerprint/);
  assert.match(publish, /agent-publication-proof/);
  assert.match(publish, /agent-quality-gate\.sh --publish/);
});

test("canonical quality gate keeps publication mode aligned with Site Alban", async () => {
  const canonicalGate = await readFile(canonicalGateUrl, "utf8");

  assert.match(canonicalGate, /PUBLISH=false/);
  assert.match(canonicalGate, /"\$\{1:-\}" == "--publish"/);
  assert.match(canonicalGate, /Working tree is not clean enough to publish/);
  assert.match(canonicalGate, /Publication quality gate passed/);
});

test("Bababou exposes the separated agent quality command family", async () => {
  const manifest = JSON.parse(await readFile(packageUrl, "utf8")) as {
    scripts?: Record<string, string>;
  };

  assert.equal(
    manifest.scripts?.["quality:agent"],
    "bash scripts/agent-quality-gate.sh",
  );
  assert.equal(
    manifest.scripts?.["quality:agent:fix"],
    "bash scripts/agent-quality-gate.sh --fix",
  );
  assert.equal(
    manifest.scripts?.["quality:agent:publish"],
    "bash scripts/agent-publish.sh",
  );
});
