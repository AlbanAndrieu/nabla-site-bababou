import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const ciUrl = new URL("../.github/workflows/ci.yml", import.meta.url);
const productionDastUrl = new URL(
	"../.github/workflows/master-dast.yml",
	import.meta.url,
);
const zapPreviewUrl = new URL(
	"../.github/workflows/zap-preview.yml",
	import.meta.url,
);
const zapRulesUrl = new URL("../.zap/rules.tsv", import.meta.url);

test("Quality runs changed-source Semgrep before the expensive Node build", async () => {
	const workflow = await readFile(ciUrl, "utf8");

	const semgrep = workflow.indexOf("Run Semgrep SAST on changed source");
	const setupNode = workflow.indexOf("Setup Node.js");
	assert.ok(semgrep > 0);
	assert.ok(setupNode > semgrep);
	assert.match(
		workflow,
		/"\$semgrep_venv[/]bin[/]python" -m pip install --disable-pip-version-check --quiet 'semgrep==1\.145\.0'/,
	);
	assert.match(
		workflow,
		/SEMGREP_SEND_METRICS=off "\$semgrep_venv[/]bin[/]semgrep" scan/,
	);
	assert.doesNotMatch(workflow, /semgrep\/semgrep@sha256:/);
	assert.match(workflow, /python -m venv/);
	assert.match(workflow, /--sarif/);
	assert.match(workflow, /semgrep-sast-report/);
	assert.match(workflow, /id: semgrep-sarif/);
	assert.match(workflow, /ENABLE_CODE_SCANNING_SARIF/);
	assert.match(workflow, /Report Code Scanning SARIF opt-in disabled/);
	assert.match(workflow, /actions: read/);
	assert.match(workflow, /security-events: write/);
});

test("Quality retains Semgrep SARIF artifacts only for failed scans", async () => {
	const workflow = await readFile(ciUrl, "utf8");
	const preserveStart = workflow.indexOf(
		"- name: Preserve failed Semgrep SAST report",
	);
	const cleanStart = workflow.indexOf(
		"- name: Clean Semgrep SAST workspace",
		preserveStart,
	);
	const preserveBlock = workflow.slice(preserveStart, cleanStart);

	assert.ok(preserveStart >= 0);
	assert.ok(cleanStart > preserveStart);
	assert.match(preserveBlock, /steps\.semgrep-sast\.outcome != 'success'/);
	assert.match(preserveBlock, /retention-days: 7/);
	assert.match(workflow, /SARIF artifact: not retained for successful scans/);
	assert.match(
		workflow,
		/Diagnostic report: \*\*semgrep-sast-report\*\* workflow artifact \(7 days\)/,
	);
	assert.doesNotMatch(workflow, /- name: Preserve Semgrep SAST report\n/);
});

test("Production DAST runs after production deployments and daily with the shared ZAP policy", async () => {
	const workflow = await readFile(productionDastUrl, "utf8");

	assert.match(workflow, /repository_dispatch:/);
	assert.match(workflow, /schedule:/);
	assert.match(workflow, /workflow_dispatch:/);
	assert.match(workflow, /www\.bababou\.com/);
	assert.match(workflow, /id-token: write/);
	assert.match(workflow, /x-vercel-protection-bypass/);
	assert.match(workflow, /x-vercel-trusted-oidc-idp-token/);
	assert.match(workflow, /zap-baseline\.py -t "\$BASE_URL" -c rules\.tsv/);
	assert.match(workflow, /-J report_json\.json -I -T 5 -s/);
	assert.doesNotMatch(workflow, /zaproxy\/action-baseline/);
	assert.match(workflow, /docker run --rm/);
	assert.match(workflow, /ZAP_SCAN_DIR/);
	assert.match(workflow, /continue-on-error: true/);
	assert.doesNotMatch(workflow, /artifact_name: zap-production-report/);
	assert.match(workflow, /name: zap-production-safe-/);
	assert.match(workflow, /Raw report: \*\*runner-local only\*\*/);
	assert.match(workflow, /context 'Production DAST'/);
	assert.match(workflow, /H\$high M\$medium L\$low I\$informational/);
	assert.match(
		workflow,
		/high='\?'\s+medium='\?'\s+low='\?'\s+informational='\?'/,
	);
	assert.match(
		workflow,
		/if \[\[ "\$SAFE_REPORT_OUTCOME" == "success" && -n "\$\{ZAP_SCAN_DIR:-\}" && -s/,
	);
	assert.match(workflow, /Alerts: \*\*NOT_MEASURED\*\*/);
});

test("Production DAST projection checkout is complete and errors are blocking", async () => {
	const workflow = await readFile(productionDastUrl, "utf8");
	const source = await readFile(
		new URL("../scripts/security/zap-safe-report.mjs", import.meta.url),
		"utf8",
	);
	const checkout = workflow
		.split("- name: Checkout production ZAP policy")[1]
		?.split("- name: Request GitHub OIDC token")[0];
	assert.ok(checkout);
	assert.match(source, /defectdojo-report-sanitizers/);
	assert.match(checkout, /scripts\/security\/zap-safe-report\.mjs/);
	assert.match(checkout, /scripts\/security\/zap-raw-evidence\.mjs/);
	assert.match(
		checkout,
		/scripts\/security\/defectdojo-report-sanitizers\.mjs/,
	);
	assert.doesNotMatch(checkout, /defectdojo-pull-master/);
	assert.match(workflow, /id: safe-report/);
	assert.match(workflow, /id: safe-upload/);
	assert.match(workflow, /if: always\(\) && \(steps\.preflight/);
	assert.match(workflow, /steps\.safe-report\.outcome != 'success'/);
	assert.match(workflow, /steps\.safe-upload\.outcome != 'success'/);
	assert.match(workflow, /SAFE_REPORT_OUTCOME.*== "success"/);
	assert.match(
		workflow,
		/SAFE_UPLOAD_OUTCOME.*== "success" && "\$REPORT_AVAILABLE" == "true"/,
	);
	assert.match(workflow, /if: always\(\) && github\.event_name != 'schedule'/);
	assert.doesNotMatch(workflow, /riskcode \/\/ "0"/);
});

test("Preview and production ZAP load the shared policy exactly once", async () => {
	const [preview, production] = await Promise.all([
		readFile(zapPreviewUrl, "utf8"),
		readFile(productionDastUrl, "utf8"),
	]);

	for (const workflow of [preview, production]) {
		assert.match(workflow, /zap-baseline\.py -t/);
		assert.match(workflow, /-c rules\.tsv/);
		assert.match(workflow, /-J report_json\.json -I -T 5 -s/);
		assert.doesNotMatch(workflow, /zaproxy\/action-baseline/);
	}
});

test("ZAP suppresses only deterministic informational noise while keeping security debt visible", async () => {
	const rules = await readFile(zapRulesUrl, "utf8");
	const policy = new Map(
		rules
			.trim()
			.split("\n")
			.map((line) => {
				const [id, action, note] = line.split("\t", 3);
				return [id, { action, note }] as const;
			}),
	);

	const ignored = [...policy.entries()]
		.filter(([, rule]) => rule.action === "IGNORE")
		.map(([id]) => id)
		.sort();
	assert.deepEqual(ignored, ["10049", "10050", "10109"]);
	for (const id of ["10003", "10054", "10055"]) {
		assert.equal(policy.get(id)?.action, "WARN", id + " is a tracked signal");
	}

	for (const id of ["10020", "10021", "10033", "10035"]) {
		assert.equal(policy.get(id)?.action, "FAIL", `${id} must remain blocking`);
	}

	for (const id of [
		"10010",
		"10011",
		"10015",
		"10017",
		"10027",
		"10038",
		"10044",
		"10098",
		"10099",
		"90003",
		"90004",
	]) {
		assert.equal(policy.get(id)?.action, "WARN", `${id} must remain visible`);
	}

	assert.match(policy.get("10010")?.note ?? "", /NEXT_LOCALE/);
	assert.match(policy.get("10050")?.note ?? "", /Vercel CDN Age header/);
});

test("npm SCA blocks production HIGH/CRITICAL and reports all dev-tool debt", async () => {
	const workflow = await readFile(ciUrl, "utf8");
	const productionStart = workflow.indexOf(
		"      - name: Audit production npm dependencies (blocking SCA)",
	);
	const fullStart = workflow.indexOf(
		"      - name: Report full npm SCA and development-tool debt",
		productionStart,
	);
	const installStart = workflow.indexOf(
		"      - name: Install dependencies",
		fullStart,
	);
	assert.ok(productionStart > 0, "production SCA step is mandatory");
	assert.ok(fullStart > productionStart, "full development SCA must run");
	assert.ok(installStart > fullStart, "SCA runs before dependency install");

	const prod = workflow.slice(productionStart, fullStart);
	assert.match(
		prod,
		/if: github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false/,
	);
	assert.match(prod, /run: npm audit --omit=dev --audit-level=high/);
	assert.doesNotMatch(
		prod,
		/continue-on-error|dependencies ==|SNYK_TOKEN|--offline/,
	);

	const full = workflow.slice(fullStart, installStart);
	assert.match(full, /npm audit --json > "\$report"/);
	assert.match(full, /jq -e '\.metadata\.vulnerabilities \| type == "object"'/);
	assert.match(full, /critical > 0/);
	assert.match(full, /exit 1/);
	assert.match(full, /GITHUB_STEP_SUMMARY/);
	assert.doesNotMatch(
		full,
		/continue-on-error|dependencies ==|SNYK_TOKEN|--omit=dev|--offline/,
	);
	assert.match(workflow, /name: Run Snyk vulnerability scan/);
});

test("Security deep scans run on master only and keep raw HTTP evidence private", async () => {
	const workflow = await readFile(
		new URL("../.github/workflows/security-deep.yml", import.meta.url),
		"utf8",
	);
	assert.match(workflow, /schedule:/);
	assert.match(workflow, /workflow_dispatch:/);
	assert.doesNotMatch(workflow, /^\s*pull_request:/m);
	assert.match(workflow, /github.ref == 'refs\/heads\/master'/);
	assert.match(workflow, /scanners: vuln,misconfig,license/);
	assert.match(workflow, /TRIVY_INCLUDE_DEV_DEPS: "true"/);
	assert.match(workflow, /format: cyclonedx/);
	assert.match(workflow, /languages: javascript-typescript/);
	assert.match(workflow, /queries: security-extended/);
	assert.match(workflow, /upload: never/);
	assert.match(workflow, /Full source Semgrep with SARIF/);
	// Contrat DefectDojo du 20/12/2026 : Trivy quotidien 02:00-04:30 UTC, rétention 3 jours.
	assert.match(workflow, /^name: Security deep scan \(master\)$/m);
	assert.equal(workflow.match(/cron:/g)?.length, 1);
	assert.match(workflow, /cron: "17 3 \* \* \*"/);
	assert.match(
		workflow,
		/name: trivy-master-\$\{\{ github\.run_id \}\}\n {10}path: \|\n {12}trivy-master\.json\n {12}sbom-master\.cdx\.json\n {10}retention-days: 3\n/,
	);
	assert.doesNotMatch(
		workflow,
		/^ {2}nuclei-public:|nuclei-master|projectdiscovery/m,
	);
	assert.doesNotMatch(workflow, /retention-days: (?!3\b)/);
});
test("Production DAST schedule has bounded cadence (other runs on release)", async () => {
	const workflow = await readFile(productionDastUrl, "utf8");
	assert.equal(workflow.match(/cron:/g)?.length, 1);
	assert.match(workflow, /cron: "23 3 \* \* 2"/);
	assert.match(workflow, /repository_dispatch:/);
});
test("PR BetterLeaks scans committed SHA diff, not the empty staging index", async () => {
	const workflow = await readFile(ciUrl, "utf8");
	assert.match(workflow, /name: BetterLeaks committed PR diff \(blocking\)/);
	assert.match(
		workflow,
		/go install github.com\/betterleaks\/betterleaks@v1\.9\.0/,
	);
	assert.match(workflow, /--log-opts="\$\{BASE_SHA\}\.\.\$\{HEAD_SHA\}"/);
	assert.match(workflow, /--config \.betterleaks\.toml --redact/);
	assert.doesNotMatch(
		workflow
			.split("name: BetterLeaks committed PR diff")[1]
			?.split("      - name:")[0] ?? "",
		/continue-on-error|--staged|\[skip ci\]/,
	);
});

test("Trivy deep scan retains evidence before blocking CRITICAL vulnerabilities", async () => {
	const workflow = await readFile(
		new URL("../.github/workflows/security-deep.yml", import.meta.url),
		"utf8",
	);
	const artifact = workflow.indexOf(
		"      - name: Preserve approved master artifacts privately",
	);
	const enforcement = workflow.indexOf(
		"      - name: Enforce CRITICAL Trivy findings after evidence retention",
	);
	const nextJob = workflow.indexOf("\n  codeql:", enforcement);
	assert.ok(artifact > 0);
	assert.ok(enforcement > artifact);
	assert.ok(nextJob > enforcement);
	const gate = workflow.slice(enforcement, nextJob);
	assert.match(gate, /select\(\.Severity == "CRITICAL"\)/);
	assert.match(gate, /critical > 0/);
	assert.match(gate, /exit 1/);
	assert.doesNotMatch(gate, /continue-on-error|--ignore-unfixed/);
});

test("Production ZAP publishes only minimized DAST evidence to the LAN collector", async () => {
	const workflow = await readFile(productionDastUrl, "utf8");
	assert.match(workflow, /name: Produce minimized ZAP SARIF for LAN collector/);
	assert.match(
		workflow,
		/zap-safe-report\.mjs "\$ZAP_SCAN_DIR\/report_json\.json" zap-production-safe\.sarif/,
	);
	assert.match(
		workflow,
		/name: zap-production-safe-\$\{\{ github\.run_id \}\}/,
	);
	assert.match(
		workflow,
		/name: zap-production-report\n[\s\S]*?retention-days: 7\n/,
	);
	assert.doesNotMatch(workflow, /retention-days: (?!7\b)/);
	assert.match(workflow, /steps\.zap\.outcome == 'success'/);
	assert.match(workflow, /zap-production-safe\.sarif/);
	assert.doesNotMatch(
		workflow,
		/DEFECTDOJO_API_TOKEN|DEFECTDOJO_IMPORT_APPROVED/,
	);
});

test("CI triggers for shared developer tooling and security policy changes", async () => {
	const workflow = await readFile(ciUrl, "utf8");
	const triggerScope = workflow.split("\npermissions:")[0];
	for (const path of [
		"justfile",
		"biome.json",
		".betterleaks.toml",
		".semgrep/**",
	]) {
		const expected = `      - "${path}"`;
		assert.equal(
			triggerScope.split(expected).length - 1,
			2,
			`${path} must trigger PR and master CI`,
		);
	}
});
test("just is the pinned canonical entrypoint and workflow audits are blocking", async () => {
	const [justfile, mise, precommit, workflow] = await Promise.all([
		readFile(new URL("../justfile", import.meta.url), "utf8"),
		readFile(new URL("../mise.toml", import.meta.url), "utf8"),
		readFile(new URL("../.pre-commit-config.yaml", import.meta.url), "utf8"),
		readFile(ciUrl, "utf8"),
	]);

	assert.match(mise, /just = "1\.58\.0"/);
	assert.match(justfile, /\ncheck:\n {4}npm run check/);
	assert.match(justfile, /\nunit:\n {4}npm run test:unit/);
	assert.match(justfile, /\npublish:\n {4}bash scripts\/agent-publish\.sh/);
	assert.match(justfile, /\nlegacy-help:\n {4}make help/);
	assert.match(
		justfile,
		/\nworkflow-audit:\n {4}pre-commit run actionlint --all-files\n {4}pre-commit run zizmor --all-files/,
	);
	assert.match(precommit, /repo: https:\/\/github\.com\/rhysd\/actionlint/);
	assert.match(precommit, /rev: v1\.7\.12/);
	assert.match(
		precommit,
		/repo: https:\/\/github\.com\/zizmorcore\/zizmor-pre-commit/,
	);
	assert.match(precommit, /rev: v1\.30\.1/);
	assert.match(precommit, /args: \["--offline"\]/);
	assert.match(
		workflow,
		/name: Audit all GitHub Actions workflows \(actionlint, zizmor\)/,
	);
	assert.match(workflow, /pre-commit run actionlint --all-files/);
	assert.match(workflow, /pre-commit run zizmor --all-files/);
	assert.match(workflow, /steps\.workflow-audit\.outcome != 'success'/);
	assert.match(workflow, /name: Enforce GitHub Actions workflow audit/);
});

test("ZAP central import projection is SHA-bound and never publishes raw evidence", async () => {
	const workflow = await readFile(productionDastUrl, "utf8");
	assert.ok(workflow.includes("ref: 60862754a5ffa5050e20cabc88151a323df199f6"));
	assert.match(workflow, /zap-project \\/);
	assert.match(workflow, /--service nabla-site-bababou/);
	assert.match(workflow, /env.DEPLOYED_SHA == github.sha/);
	assert.match(workflow, /name: zap-production-report\n/);
	assert.match(
		workflow,
		/path: \$\{\{ env.ZAP_IMPORT_DIR \}\}\/report_json.json/,
	);
	assert.match(workflow, /steps.import-upload.outcome != 'success'/);
	assert.doesNotMatch(workflow, /path:.*ZAP_SCAN_DIR.*report_json/);
});
