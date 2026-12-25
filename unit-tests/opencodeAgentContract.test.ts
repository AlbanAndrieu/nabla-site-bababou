import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const repositoryRoot = new URL("../", import.meta.url);

async function read(path: string) {
  return readFile(new URL(path, repositoryRoot), "utf8");
}

test("OpenCode keeps project skills and todo orchestration available", async () => {
  const config = JSON.parse(await read("opencode.json")) as {
    share?: string;
    permission?: {
      skill?: string;
      todowrite?: string;
      external_directory?: string;
      bash?: Record<string, string>;
    };
    command?: Record<string, { template?: string; model?: string }>;
    mcp?: Record<
      string,
      {
        type?: string;
        url?: string;
        enabled?: boolean;
      }
    >;
  };

  assert.equal(config.share, "disabled");
  assert.equal(config.permission?.skill, "allow");
  assert.equal(config.permission?.todowrite, "allow");
  assert.equal(config.permission?.external_directory, "ask");
  assert.equal(config.permission?.bash?.["git push*"], "ask");
  assert.equal(config.permission?.bash?.["git reset --hard*"], "ask");
  assert.equal(config.permission?.bash?.["rm -rf *"], "ask");
  assert.ok(config.mcp?.["next-devtools"]);
  assert.equal(config.mcp?.context7?.type, "remote");
  assert.equal(config.mcp?.context7?.url, "https://mcp.context7.com/mcp/oauth");
  assert.equal(config.mcp?.context7?.enabled, true);

  assert.match(
    config.command?.["roadmap-local"]?.template ?? "",
    /roadmap-local-first/,
  );
  assert.match(
    config.command?.["roadmap-local"]?.template ?? "",
    /agent-quality-gate\.sh --preflight/,
  );
  assert.match(
    config.command?.["quality-local"]?.template ?? "",
    /quality-follow-up/,
  );
  assert.match(
    config.command?.["quality-local"]?.template ?? "",
    /agent-p0-check\.sh/,
  );
  assert.match(
    config.command?.["quality-local"]?.template ?? "",
    /agent-publish\.sh/,
  );

  for (const command of Object.values(config.command ?? {})) {
    assert.equal(
      command.model,
      undefined,
      "repository config must preserve the workstation-selected model",
    );
  }
});

test("AGENTS delegates deterministic routing to exact-SHA triage", async () => {
  const agents = await read("AGENTS.md");
  assert.match(agents, /scripts\/agent\/pass_triage\.py/);
  assert.match(agents, /start --root/);
  assert.match(agents, /check --root/);
  assert.match(agents, /report --root/);
  assert.match(agents, /roadmap-local-first/);
  assert.match(agents, /BetterLeaks/);
  assert.match(agents, /PR Draft/);
  assert.match(agents, /\.private-publication-source\/\*\*/);
});

test("roadmap skill contains judgment and delegates executable decisions", async () => {
  const skill = await read(".agents/skills/roadmap-local-first/SKILL.md");
  assert.match(skill, /^---\nname: roadmap-local-first\n/m);
  assert.match(skill, /pass_triage\.py start/);
  assert.match(skill, /protect-family-privacy/);
  assert.match(skill, /docs\/roadmap\.md/);
  assert.match(skill, /docs\/engineering-roadmap\.md/);
  assert.match(skill, /PR Draft/);
  assert.doesNotMatch(
    skill,
    /QG_AUTOFIX_REQUIRED|QG_BASE_STALE|QG_PUBLISH_PROOF_STALE/,
  );
});

test("dependency-free P0 checkpoint stays canonical and maintenance-only", async () => {
  const [
    packageSource,
    p0,
    support,
    agents,
    primary,
    playbook,
    operations,
    skill,
  ] = await Promise.all([
    read("package.json"),
    read("scripts/agent-p0-check.sh"),
    read("scripts/lib/agent-quality-support.sh"),
    read("AGENTS.md"),
    read(".opencode/agents/bababou.md"),
    read(".agents/skills/roadmap-local-first/references/opencode-playbook.md"),
    read("docs/operations.md"),
    read(".agents/skills/roadmap-local-first/SKILL.md"),
  ]);
  const packageJson = JSON.parse(packageSource) as {
    scripts?: Record<string, string>;
  };

  assert.equal(packageJson.scripts?.["test:p0"], undefined);
  assert.match(p0, /agent-quality-gate\.sh --preflight/);
  assert.match(p0, /require_supported_js_toolchain QG_P0/);
  assert.match(support, /%s_NODE_VERSION/);
  assert.match(support, />=24\.15\.0 <25 \|\| >=26\.0\.0 <27/);
  assert.match(support, />=12\.2\.0 <13/);
  assert.match(p0, /node --experimental-strip-types --test/);
  for (const testFile of [
    "unit-tests/ciScopeBehavior.test.ts",
    "unit-tests/justBetterleaksContract.test.ts",
    "unit-tests/legacyHtmlFallbackContract.test.ts",
    "unit-tests/ciScope.test.ts",
    "unit-tests/ciScopeCompactDiagnosticsContract.test.ts",
    "unit-tests/maintenanceScopeParity.test.ts",
    "unit-tests/generatedNextEnvContract.test.ts",
    "unit-tests/generatedNextEnvBehavior.test.ts",
    "unit-tests/textScaleContract.test.ts",
    "unit-tests/accessibilityKeyboardContract.test.ts",
    "unit-tests/accessibilityAxeContract.test.ts",
    "unit-tests/agentP0CompactOutputContract.test.ts",
    "unit-tests/localFirstPost202Parity.test.ts",
    "unit-tests/productionBaselineClassification.test.ts",
    "unit-tests/publicationPrivacyGateContract.test.ts",
    "unit-tests/privatePublicationAuditContract.test.ts",
    "unit-tests/daggerCiContract.test.ts",
    "unit-tests/privateConsolidationContract.test.ts",
    "unit-tests/executableScriptsContract.test.ts",
    "unit-tests/agentPreflightBehavior.test.ts",
    "unit-tests/agentPublishBehavior.test.ts",
    "unit-tests/agentQualityGate.test.ts",
    "unit-tests/agentQualityEfficiencyContract.test.ts",
    "unit-tests/dependencyAutomationContract.test.ts",
    "unit-tests/nodeRuntimeCompatibility.test.ts",
    "unit-tests/toolingConvergence.test.ts",
    "unit-tests/vercel-build-policy.test.ts",
    "unit-tests/vercelPreviewCheckpointPublisher.test.ts",
    "unit-tests/ci-auto-preview-contract.test.ts",
    "unit-tests/vercel-preview-workflow.test.ts",
    "unit-tests/zap-preview-workflow-contract.test.ts",
    "unit-tests/opencodeAgentContract.test.ts",
    "unit-tests/migration-structure.test.ts",
  ]) {
    assert.ok(p0.includes(testFile), `missing P0 contract: ${testFile}`);
  }

  for (const source of [agents, primary, skill]) {
    assert.match(source, /pass_triage\.py/);
  }
  for (const source of [playbook, operations]) {
    assert.match(source, /agent-p0-check\.sh/);
  }
});

test("OpenCode defaults to the repository agent without pinning the workstation model", async () => {
  const config = JSON.parse(await read("opencode.json")) as {
    default_agent?: string;
    subagent_depth?: number;
    permission?: { task?: string };
    command?: Record<
      string,
      { agent?: string; subtask?: boolean; model?: string; template?: string }
    >;
  };

  assert.equal(config.default_agent, "bababou");
  assert.equal(config.subagent_depth, 1);
  assert.equal(config.permission?.task, "allow");
  assert.equal(config.command?.["roadmap-local"]?.agent, "bababou");
  assert.equal(config.command?.["roadmap-local"]?.subtask, false);
  assert.equal(config.command?.["quality-local"]?.agent, "bababou");
  assert.equal(config.command?.["review-local"]?.agent, "bababou-reviewer");
  assert.equal(config.command?.["review-local"]?.subtask, true);

  for (const command of Object.values(config.command ?? {})) {
    assert.equal(command.model, undefined);
  }
});

test("OpenCode keeps a tool-driven primary agent and read-only reviewer", async () => {
  const [primary, reviewer, playbook] = await Promise.all([
    read(".opencode/agents/bababou.md"),
    read(".opencode/agents/bababou-reviewer.md"),
    read(".agents/skills/roadmap-local-first/references/opencode-playbook.md"),
  ]);
  assert.match(primary, /mode: primary/);
  assert.doesNotMatch(primary, /^model:/m);
  assert.match(primary, /pass_triage\.py start/);
  assert.match(primary, /bababou-reviewer/);
  assert.match(primary, /PR Draft/);
  assert.match(reviewer, /mode: subagent/);
  assert.match(reviewer, /edit: deny/);
  assert.match(reviewer, /task: deny/);
  assert.match(reviewer, /git diff\*/);
  assert.match(reviewer, /Do not edit files/i);
  assert.match(playbook, /Capability routing/);
  assert.match(playbook, /static contract/);
  assert.match(playbook, /steps=null/);
});

test("OpenCode configuration stays on the maintenance-only CI path", async () => {
  const scope = await read("scripts/ci-scope.sh");

  const matches = scope.match(/opencode\.json/g) ?? [];
  assert.match(scope, /if is_maintenance_only_path "\$1"; then/);
  assert.equal(
    matches.length,
    1,
    "opencode.json must use canonical maintenance-only policy reused by Preview",
  );
});
