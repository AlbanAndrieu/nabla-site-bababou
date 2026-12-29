import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { summarizeZapRuleReferences } from "../scripts/security/zap-rule-triage.mjs";
import { minimizeZapProducerReport } from "../scripts/security/zap-safe-report.mjs";

const script = fileURLToPath(
	new URL("../scripts/security/zap-rule-triage.mjs", import.meta.url),
);

function example() {
	return {
		site: [
			{
				"@name": "https://www.bababou.com",
				alerts: [
					{
						pluginid: "10055",
						alertRef: "10055-13",
						riskcode: "2",
						alert: "PRIVATE FAMILY CONTENT",
						instances: [
							{
								uri: "https://www.bababou.com/secret/private-person?token=SECRET",
							},
						],
					},
					{
						pluginid: "10055",
						alertRef: "10055-13",
						riskcode: 2,
						instances: [{ uri: "https://www.bababou.com/private" }],
					},
					{
						pluginid: "10055",
						alertRef: "10055-4",
						riskcode: "2",
						instances: [{ responseHeader: "Authorization: Bearer SECRET" }],
					},
					{
						pluginid: "90003",
						alertRef: "ALERT WITH PERSONAL DATA",
						riskcode: "2",
						instances: [{ uri: "https://external.example/PRIVATE" }],
					},
					{
						pluginid: "10038",
						riskcode: "1",
						instances: [{ uri: "https://private.example/" }],
					},
				],
			},
		],
	};
}

test("ZAP triage retains CSP subalert codes and aggregate counts only", () => {
	const output = summarizeZapRuleReferences(example());
	assert.match(output, /\| MEDIUM \| 10055 \| 10055-13 \| 2 \| 2 \| 0 \|/);
	assert.match(output, /\| MEDIUM \| 10055 \| 10055-4 \| 1 \| 1 \| 0 \|/);
	assert.match(output, /\| MEDIUM \| 90003 \| unspecified \| 1 \| 1 \| 0 \|/);
	assert.doesNotMatch(
		output,
		/10038|PRIVATE|SECRET|private-person|https:\/\/|responseHeader|\.example|token=/,
	);
});

test("ZAP triage separates severity and distinguishes missing from measured instances", () => {
	const raw = example();
	const alerts = raw.site[0].alerts;
	alerts.push({ pluginid: "10055", alertRef: "10055-13", riskcode: 3 });
	alerts.push({
		pluginid: "10055",
		alertRef: "10055-13",
		riskcode: 2,
		instances: [],
	});
	alerts.push({
		pluginid: "10055",
		alertRef: "10055-13",
		riskcode: 2,
	});
	const output = summarizeZapRuleReferences(raw);
	assert.match(
		output,
		/\| HIGH \| 10055 \| 10055-13 \| 1 \| NOT_MEASURED \| 1 \|/,
	);
	assert.match(output, /\| MEDIUM \| 10055 \| 10055-13 \| 4 \| 2 \| 1 \|/);
	assert.equal(
		minimizeZapProducerReport(raw).runs[0].results.filter(
			(result) => result.ruleId === "10055" && result.level === "error",
		).length,
		1,
	);
});

test("ZAP projections reject malformed evidence consistently instead of losing findings", () => {
	const cases = [
		["riskcode", undefined],
		["riskcode", null],
		["riskcode", [2]],
		["riskcode", 4],
		["riskcode", "2\n"],
		["riskcode", true],
		["pluginid", ["10055"]],
		["pluginid", "10055\n"],
		["pluginid", 1.5],
		["instances", null],
		["instances", {}],
		["instances", [null]],
	];
	for (const [field, value] of cases) {
		const raw = example();
		raw.site[0].alerts[0][field] = value;
		assert.throws(() => summarizeZapRuleReferences(raw), /ZAP_RAW_INVALID_/);
		assert.throws(() => minimizeZapProducerReport(raw), /ZAP_RAW_INVALID_/);
	}

	const unknown = example();
	unknown.site[0].alerts[0].alertRef = ["10055-13"];
	assert.match(
		summarizeZapRuleReferences(unknown),
		/\| MEDIUM \| 10055 \| unspecified \| 1 \| 1 \| 0 \|/,
	);

	const numeric = example();
	numeric.site[0].alerts[0].alertRef = 10055;
	assert.match(
		summarizeZapRuleReferences(numeric),
		/\| MEDIUM \| 10055 \| 10055 \| 1 \| 1 \| 0 \|/,
	);

	const empty = example();
	empty.site[0].alerts = [];
	assert.deepEqual(minimizeZapProducerReport(empty).runs[0].results, []);
	assert.doesNotMatch(summarizeZapRuleReferences(empty), /\| (MEDIUM|HIGH) \|/);
});

test("ZAP triage refuses noncanonical hosts, malformed reports and invalid rule IDs", () => {
	const wrongOrigin = example();
	wrongOrigin.site[0]["@name"] = "https://attacker.invalid/";
	assert.throws(
		() => summarizeZapRuleReferences(wrongOrigin),
		/ZAP_RAW_INVALID_ORIGIN/,
	);
	const credentials = example();
	credentials.site[0]["@name"] = "https://username@www.bababou.com/";
	assert.throws(
		() => summarizeZapRuleReferences(credentials),
		/ZAP_RAW_INVALID_ORIGIN/,
	);
	const invalid = example();
	invalid.site[0].alerts[0].pluginid = "10055<script>";
	assert.throws(
		() => summarizeZapRuleReferences(invalid),
		/ZAP_RAW_INVALID_RULE_ID/,
	);
	assert.throws(
		() => summarizeZapRuleReferences({ site: [] }),
		/ZAP_RAW_INVALID_INPUT/,
	);
});

test("ZAP triage CLI never prints untrusted HTTP evidence and enforces input budget", () => {
	const dir = mkdtempSync(join(tmpdir(), "zap-triage-"));
	try {
		const input = join(dir, "raw.json");
		writeFileSync(input, JSON.stringify(example()), { mode: 0o600 });
		const pass = spawnSync(process.execPath, [script, input], {
			encoding: "utf8",
		});
		assert.equal(pass.status, 0, pass.stderr);
		assert.match(pass.stdout, /10055-13/);
		assert.doesNotMatch(
			pass.stdout + pass.stderr,
			/SECRET|PRIVATE|private-person|token=/,
		);
		writeFileSync(input, "{ malformed and PRIVATE", { mode: 0o600 });
		const fail = spawnSync(process.execPath, [script, input], {
			encoding: "utf8",
		});
		assert.equal(fail.status, 1);
		assert.doesNotMatch(fail.stdout + fail.stderr, /PRIVATE/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

// Execute the workflow's local decision logic, never its publishing HTTP call.
function workflowShellStep(name) {
	const workflow = readFileSync(
		new URL("../.github/workflows/master-dast.yml", import.meta.url),
		"utf8",
	);
	const start = workflow.indexOf("      - name: " + name + "\n");
	assert.ok(start >= 0);
	const step = workflow.slice(start).split("\n      - name: ")[0];
	const body = step.split("        run: |\n")[1];
	assert.ok(body);
	return body
		.split("\n")
		.map((line) => line.replace(/^ {10}/, ""))
		.join("\n");
}

test("Production summary and commit verdict reject unavailable evidence without printing zero counts", () => {
	const dir = mkdtempSync(join(tmpdir(), "zap-summary-"));
	try {
		const env = {
			...process.env,
			ZAP_SCAN_DIR: dir,
			GITHUB_OUTPUT: join(dir, "outputs"),
			GITHUB_STEP_SUMMARY: join(dir, "summary"),
			BASE_URL: "https://example.invalid",
			DEPLOYED_SHA: "a".repeat(40),
			ZAP_AUTH_MODE: "none",
			PREFLIGHT_OUTCOME: "success",
			ZAP_OUTCOME: "success",
			SAFE_REPORT_OUTCOME: "failure",
			SAFE_UPLOAD_OUTCOME: "skipped",
			IMPORT_UPLOAD_OUTCOME: "skipped",
		};
		writeFileSync(join(dir, "report_json.json"), JSON.stringify(example()), {
			mode: 0o600,
		});
		const script = workflowShellStep("Summarize production DAST");
		const run = spawnSync("bash", ["-c", script], {
			cwd: dir,
			env,
			encoding: "utf8",
		});
		assert.equal(run.status, 0, run.stderr);
		assert.match(
			readFileSync(env.GITHUB_OUTPUT, "utf8"),
			/report_available=false/,
		);
		assert.match(readFileSync(env.GITHUB_OUTPUT, "utf8"), /high=\?\nmedium=\?/);
		assert.match(readFileSync(env.GITHUB_STEP_SUMMARY, "utf8"), /NOT_MEASURED/);
		assert.doesNotMatch(
			readFileSync(env.GITHUB_STEP_SUMMARY, "utf8"),
			/H0 M0 L0 I0|PRIVATE|SECRET/,
		);

		// Stop before the JSON payload and network request.
		const statusScript = workflowShellStep("Publish production DAST status");
		const boundary = statusScript.indexOf('payload="$(jq -n');
		assert.ok(boundary > 0);
		const verdict = spawnSync(
			"bash",
			["-c", statusScript.slice(0, boundary) + 'printf "%s" "$STATE"'],
			{
				cwd: dir,
				env: {
					...env,
					DAST_BLOCKER: "",
					CLEANUP_OUTCOME: "success",
					IMPORT_REQUIRED: "false",
					SCAN_EXIT_CODE: "0",
					SAFE_REPORT_OUTCOME: "success",
					SAFE_UPLOAD_OUTCOME: "success",
					REPORT_AVAILABLE: "false",
				},
				encoding: "utf8",
			},
		);
		assert.equal(verdict.status, 0, verdict.stderr);
		assert.equal(verdict.stdout, "failure");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
