import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";

const load = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
const deep = load(".github/workflows/security-deep.yml");
const production = load(".github/workflows/master-dast.yml");
const preview = load(".github/workflows/zap-preview.yml");
const reviewedExclusions = load(".nuclei/ignore-templates.txt");

test("Bababou reuses the single master-only weekly Nuclei job (no duplicate schedules)", () => {
  assert.equal(deep.match(/^ {2}nuclei-public:/gm)?.length, 1);
  assert.match(deep, /if: github\.ref == 'refs\/heads\/master'/);
  assert.match(deep, /cron: "17 4 \* \* 1"/);
  assert.match(deep, /https:\/\/www\.bababou\.com/);
  assert.match(deep, /nuclei_3\.11\.1_linux_amd64\.zip/);
  assert.match(deep, /sha256sum --check --status/);
});

test("Nuclei keeps bounded traffic while allowing a complete weekly scan and safe timeout", () => {
  const section = deep.slice(deep.indexOf("  nuclei-public:"));
  assert.match(section, /timeout-minutes: 60/);
  assert.match(section, /timeout --signal=TERM --kill-after=15s 3300s/);
  assert.match(section, /NUCLEI_SCAN_TIMEOUT/);
  assert.match(section, /scan_exit == 124/);
  assert.match(section, /-rl 2 -c 1 -timeout 5 -retries 0 -stats -si 60/);
  assert.match(section, /NUCLEI_COVERAGE_UNVERIFIED/);
  assert.match(section, /NUCLEI_TEMPLATES_LOADED/);
  assert.match(section, /NUCLEI_SCAN_ELAPSED_SECONDS/);
  assert.doesNotMatch(section, /continue-on-error:\s*true/);
});

test("Nuclei scopes CVE templates to the served stack so 2 req/s fits the 55 min bound", () => {
  // ~8.6k requests for every CVE template exceeded the 6.6k-request budget.
  assert.match(deep, /-tags cve,misconfig,exposure/);
  assert.match(deep, /-tc "\$NUCLEI_TEMPLATE_CONDITION"/);
  const condition =
    deep.match(/NUCLEI_TEMPLATE_CONDITION="([^"]+)"/)?.[1] ?? "";
  assert.match(
    condition,
    /^contains\(tags,'misconfig'\) \|\| contains\(tags,'exposure'\) \|\| \(contains\(tags,'cve'\) && \(/,
  );
  for (const stack of ["nextjs", "nodejs", "node.js", "vercel", "react"]) {
    assert.ok(condition.includes(`contains(tags,'${stack}')`), stack);
  }
});

test("Nuclei bootstrap fails when updater creates an empty template directory", () => {
  assert.match(deep, /GITHUB_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
  assert.match(deep, /find "\$templates_dir" -type f/);
  assert.match(deep, /NUCLEI_TEMPLATES_UNAVAILABLE/);
  assert.match(deep, /-t "\$NUCLEI_TEMPLATE_DIR"/);
  assert.match(deep, /-rl 2 -c 1 -timeout 5 -retries 0/);
  assert.match(deep, /-pt http -ni -duc/);
  assert.match(deep, /-etags dos,fuzz,bruteforce,intrusive/);
  assert.match(deep, /-eid "\$joined"/);
  assert.match(deep, /done < \.nuclei\/ignore-templates\.txt/);
  assert.match(deep, /NUCLEI_EXCLUSION_INVALID/);
  assert.equal(
    reviewedExclusions
      .split(/\r?\n/)
      .filter((s) => s.trim() && !s.startsWith("#")).length,
    0,
    "No silent exclusions allowed by default",
  );
});

test("Nuclei cannot report PASS or upload raw results on WAF or scanner failures", () => {
  assert.match(deep, /NUCLEI_SCAN_INCOMPLETE/);
  assert.match(deep, /NUCLEI_COVERAGE_BLOCKED/);
  assert.match(deep, /INCOMPLETE \/ NOT_RUN/);
  assert.match(deep, /if: steps\.nuclei\.outcome == 'success'/);
  assert.match(deep, /Erase runner-local raw Nuclei evidence/);
  assert.match(deep, /nuclei-safe-report\.mjs/);
  assert.match(deep, /path: nuclei-master\.sarif/);
  assert.doesNotMatch(deep, /path:.*nuclei\.raw\.jsonl/);
  assert.match(deep, /retention-days: 3/);
});

test("ZAP Production derives HTML solely from minimized SARIF and retains the private collector path", () => {
  const producer = production.indexOf(
    "node scripts/security/zap-safe-report.mjs",
  );
  const renderer = production.indexOf(
    "node scripts/security/render-zap-safe-report.mjs",
  );
  const artifact = production.indexOf("name: zap-production-safe-");
  assert.ok(producer > 0 && renderer > producer && artifact > renderer);
  assert.match(production, /scripts\/security\/render-zap-safe-report\.mjs/);
  assert.match(production, /zap-production-safe\.sarif/);
  assert.match(production, /zap-production-safe\.html/);
  assert.match(production, /zap-production-summary\.md/);
  assert.match(production, /retention-days: 3/);
  assert.match(preview, /--hook=\/zap\/wrk\/rate-limit-hook\.py/);
  assert.match(production, /--hook=\/zap\/wrk\/rate-limit-hook\.py/);
  assert.doesNotMatch(production, /zaproxy\/action-baseline/);
});

test("Production triages CSP subalert variants without uploading raw HTTP evidence", () => {
  assert.match(production, /scripts\/security\/zap-rule-triage\.mjs/);
  assert.match(
    production,
    /node scripts\/security\/zap-rule-triage\.mjs "\$ZAP_SCAN_DIR\/report_json\.json" >> "\$GITHUB_STEP_SUMMARY"/,
  );
  assert.doesNotMatch(production, /path:.*zap-production-rule-triage/);
  assert.match(production, /scripts\/security\/render-zap-safe-report\.mjs/);
});

test("ZAP Preview and Production disable Python hook bytecode in both Docker runs", () => {
  for (const workflow of [production, preview]) {
    assert.equal(
      (workflow.match(/--env PYTHONDONTWRITEBYTECODE=1/g) ?? []).length,
      2,
    );
    assert.match(workflow, /--hook=\/zap\/wrk\/rate-limit-hook\.py/);
    assert.match(workflow, /id: cleanup/);
    assert.match(
      workflow,
      /CLEANUP_OUTCOME: \$\{\{ steps\.cleanup\.outcome \}\}/,
    );
    assert.match(workflow, /private evidence cleanup failed/);
  }
});

test("Production commit status cannot be success after failed private cleanup", () => {
  assert.match(production, /steps\.cleanup\.outcome != 'success'/);
  const failureBranch = production.indexOf(
    'if [[ "$CLEANUP_OUTCOME" != "success" ]]',
  );
  const successBranch = production.indexOf("STATE=success", failureBranch);
  assert.ok(failureBranch > 0 && successBranch > failureBranch);
  assert.match(preview, /steps\.cleanup\.outcome != 'success'/);
});

test("Nuclei preflight and scan use identical traceable, non-secret HTTP attribution", () => {
  const marker = "X-Nabla-Scan: nabla-site-bababou/nuclei/${GITHUB_RUN_ID}";
  const userAgent =
    "User-Agent: Nabla-Security-Scan/1.0 (nabla-site-bababou; nuclei)";
  assert.equal(
    deep.split(marker).length - 1,
    2,
    "one marker in curl and one in Nuclei",
  );
  assert.equal(deep.split(userAgent).length - 1, 2);
  assert.match(
    deep,
    /--header "X-Nabla-Scan: nabla-site-bababou\/nuclei\/\$\{GITHUB_RUN_ID\}"/,
  );
  assert.match(
    deep,
    /-H "X-Nabla-Scan: nabla-site-bababou\/nuclei\/\$\{GITHUB_RUN_ID\}"/,
  );
  assert.match(deep, /-rl 2 -c 1 -timeout 5 -retries 0/);
});

test("Nuclei WAF bypass token comes only from an optional secret, in preflight and scan alike", () => {
  // Une seule source : le secret GitHub, via l'environnement des deux étapes.
  assert.equal(
    deep.split("WAF_BYPASS_TOKEN: ${{ secrets.NUCLEI_WAF_BYPASS_TOKEN }}")
      .length - 1,
    2,
  );
  // Jamais dans une expression de commande : seulement par la variable d'environnement.
  const secretLines = deep
    .split("\n")
    .filter((line) => line.includes("secrets.NUCLEI_WAF_BYPASS_TOKEN"));
  assert.ok(
    secretLines.every((line) =>
      /^\s+WAF_BYPASS_TOKEN: \$\{\{ secrets\./.test(line),
    ),
  );
  assert.match(deep, /--header "X-Nabla-Scan-Token: \$\{WAF_BYPASS_TOKEN\}"/);
  assert.match(deep, /-H "X-Nabla-Scan-Token: \$\{WAF_BYPASS_TOKEN\}"/);
  // Sans secret, aucun en-tête n'est envoyé : le comportement WAF_BLOCKED/NOT_RUN reste inchangé.
  assert.equal(
    deep.split('if [[ -n "${WAF_BYPASS_TOKEN:-}" ]]; then').length - 1,
    2,
  );
  assert.equal(deep.split('"${bypass_args[@]}"').length - 1, 2);
  // Le jeton ne doit pas servir de marqueur d'attribution ni apparaître dans un rapport.
  assert.doesNotMatch(deep, /GITHUB_STEP_SUMMARY[^\n]*WAF_BYPASS_TOKEN/);
  assert.doesNotMatch(deep, /echo[^\n]*WAF_BYPASS_TOKEN/);
});
