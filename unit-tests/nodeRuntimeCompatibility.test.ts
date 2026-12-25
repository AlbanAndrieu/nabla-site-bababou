import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const read = (path: string) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("Node runtime policy separates development Current from production compatibility", async () => {
  const [
    nvmrc,
    productionNvmrc,
    envrc,
    envrcStat,
    packageRaw,
    lockRaw,
    security,
    workflow,
  ] = await Promise.all([
    read(".nvmrc"),
    read(".nvmrc-production"),
    read(".envrc"),
    stat(new URL("../.envrc", import.meta.url)),
    read("package.json"),
    read("package-lock.json"),
    read("SECURITY.md"),
    read(".github/workflows/node24-compat.yml"),
  ]);
  const packageJson = JSON.parse(packageRaw) as {
    engines?: { node?: string; npm?: string };
  };
  const lock = JSON.parse(lockRaw) as {
    packages?: { ""?: { engines?: { node?: string; npm?: string } } };
  };

  assert.equal(nvmrc.trim(), "v26.13.1");
  assert.equal(productionNvmrc.trim(), "v24.23.0");
  assert.equal(packageJson.engines?.node, ">=24.15.0 <25 || >=26.0.0 <27");
  assert.equal(packageJson.engines?.npm, ">=12.2.0 <13");
  assert.deepEqual(
    lock.packages?.[""]?.engines,
    packageJson.engines,
    "package-lock root engines must stay synchronized with package.json",
  );
  assert.match(envrc, /NODE_VERSIONS=\$\{NODE_VERSIONS:-"v26\.13\.1"\}/);
  assert.notEqual(envrcStat.mode & 0o111, 0, ".envrc must remain executable");
  assert.match(security, /Node 26 LTS/);
  assert.match(
    security,
    /Vercel production uses its supported Node 24\.x runtime/,
  );

  assert.match(workflow, /Resolve minimum Node\.js from package\.json engines/);
  assert.match(
    workflow,
    /node-version: \$\{\{ steps\.node-floor\.outputs\.version \}\}/,
  );
  assert.doesNotMatch(workflow, /node-version-file:\s*"\.nvmrc-production"/);
  assert.match(workflow, /github\.event\.pull_request\.draft == false/);
  assert.match(workflow, /npm ci --no-audit --no-fund/);
  assert.match(workflow, /bash scripts\/verify-mise-npm\.sh/);
  assert.match(workflow, /npm run test:unit/);
  assert.match(workflow, /node24-unit-tests\.log/);
  assert.match(workflow, /Upload failed Node 24 unit-test evidence/);
  assert.doesNotMatch(workflow, /npm run build|npm run check(?!:)/);
});

test("Node 24 CI follows production runtime inputs instead of generic maintenance changes", async () => {
  const workflow = await read(".github/workflows/node24-compat.yml");

  for (const path of [
    ".nvmrc-production",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "next.config.mjs",
    "proxy.ts",
    "vercel.json",
    "app/**",
    "components/**",
    "i18n/**",
    "lib/**",
    "messages/**",
    "unit-tests/publicDocumentRender.test.ts",
    "unit-tests/helpers/css-module-loader.mjs",
    "scripts/documents/contracts.mjs",
  ]) {
    assert.match(
      workflow,
      new RegExp(`- "${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`),
    );
  }

  assert.match(workflow, /unit-tests\/nodeRuntimeCompatibility\.test\.ts/);
  assert.match(workflow, /\.github\/workflows\/node24-compat\.yml/);
  assert.doesNotMatch(workflow, /- "unit-tests\/\*\*"/);
  assert.doesNotMatch(workflow, /- "scripts\/\*\*"/);
  assert.doesNotMatch(workflow, /- "\.nvmrc"/);
});
