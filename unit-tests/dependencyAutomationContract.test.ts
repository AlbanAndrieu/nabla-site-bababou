import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { constants } from "node:fs";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

type RenovateRule = {
	description?: string;
	matchManagers?: string[];
	matchDepTypes?: string[];
	matchPackageNames?: string[];
	matchUpdateTypes?: string[];
	groupName?: string;
	groupSlug?: string;
	schedule?: string[];
	minimumReleaseAge?: string;
	internalChecksFilter?: string;
	dependencyDashboardApproval?: boolean;
	automerge?: boolean;
};

type RenovateConfig = {
	extends?: string[];
	timezone?: string;
	enabledManagers?: string[];
	dependencyDashboard?: boolean;
	automerge?: boolean;
	automergeType?: string;
	platformAutomerge?: boolean;
	ignoreTests?: boolean;
	rebaseWhen?: string;
	rebaseLabel?: string;
	prConcurrentLimit?: number;
	branchConcurrentLimit?: number;
	prHourlyLimit?: number;
	commitHourlyLimit?: number;
	"pre-commit"?: { enabled?: boolean };
	osvVulnerabilityAlerts?: boolean;
	vulnerabilityAlerts?: {
		enabled?: boolean;
		addLabels?: string[];
		automerge?: boolean;
		prConcurrentLimit?: number;
		minimumReleaseAge?: string | null;
	};
	packageRules?: RenovateRule[];
};

async function loadConfig() {
	return JSON.parse(await readFile("renovate.json", "utf8")) as RenovateConfig;
}

function rule(config: RenovateConfig, description: string) {
	const found = config.packageRules?.find(
		(candidate) => candidate.description === description,
	);
	assert.ok(found, `missing Renovate rule: ${description}`);
	return found;
}

test("routine dependency updates have one conservative Renovate owner", async () => {
	const config = await loadConfig();

	assert.deepEqual(config.enabledManagers, [
		"npm",
		"github-actions",
		"pre-commit",
	]);
	assert.equal(config.timezone, "Europe/Paris");
	assert.equal(config.dependencyDashboard, true);
	assert.equal(config.automerge, false);
	assert.equal(config.automergeType, "pr");
	assert.equal(config.platformAutomerge, false);
	assert.equal(config.ignoreTests, false);
	const automatic = config.packageRules?.[0];
	assert.deepEqual(automatic?.matchUpdateTypes, ["minor", "patch"]);
	assert.equal(automatic?.automerge, true);
	assert.equal(config.rebaseWhen, "conflicted");
	assert.equal(config.rebaseLabel, "rebase");
	assert.equal(config.prConcurrentLimit, 2);
	assert.equal(config.branchConcurrentLimit, 2);
	assert.equal(config.prHourlyLimit, 1);
	assert.equal(config.commitHourlyLimit, 1);
	assert.equal(config["pre-commit"]?.enabled, true);
	assert.ok(config.extends?.includes(":enablePreCommit"));
	assert.equal(config.osvVulnerabilityAlerts, false);
	assert.equal(config.vulnerabilityAlerts?.enabled, true);
	assert.deepEqual(config.vulnerabilityAlerts?.addLabels, ["security"]);
	assert.equal(config.vulnerabilityAlerts?.automerge, undefined);
	assert.equal(config.vulnerabilityAlerts?.prConcurrentLimit, 1);
	assert.equal(config.vulnerabilityAlerts?.minimumReleaseAge, null);

	await assert.rejects(
		access(".github/dependabot.yml", constants.F_OK),
		(error: NodeJS.ErrnoException) => error.code === "ENOENT",
	);
});

test("security fixes bypass routine release age with their own PR budget", async () => {
	const config = await loadConfig();

	assert.equal(config.osvVulnerabilityAlerts, false);
	assert.equal(config.vulnerabilityAlerts?.enabled, true);
	assert.deepEqual(config.vulnerabilityAlerts?.addLabels, ["security"]);
	assert.equal(config.vulnerabilityAlerts?.automerge, undefined);
	assert.equal(config.vulnerabilityAlerts?.prConcurrentLimit, 1);
	assert.equal(config.vulnerabilityAlerts?.minimumReleaseAge, null);
});

test("npm updates are aged and grouped by operational risk", async () => {
	const config = await loadConfig();

	const age = rule(config, "Wait seven days before routine npm upgrades");
	assert.equal(age.minimumReleaseAge, "7 days");
	assert.equal(age.internalChecksFilter, "strict");

	const majors = rule(
		config,
		"Require Dependency Dashboard approval for disruptive updates",
	);
	assert.deepEqual(majors.matchUpdateTypes, ["major", "replacement"]);
	assert.equal(majors.dependencyDashboardApproval, true);

	const runtime = rule(config, "Group non-major runtime npm updates weekly");
	assert.equal(runtime.groupName, "runtime dependencies");
	assert.deepEqual(runtime.matchPackageNames, ["!next"]);
	assert.deepEqual(runtime.schedule, ["* 0-3 * * 1"]);

	const development = rule(
		config,
		"Group non-major development dependencies monthly",
	);
	assert.equal(development.groupName, "development dependencies");
	assert.deepEqual(development.matchPackageNames, ["!eslint-config-next"]);
	assert.deepEqual(development.schedule, ["* 0-3 1 * *"]);

	const nextStack = rule(
		config,
		"Keep Next.js and eslint-config-next aligned weekly",
	);
	assert.deepEqual(nextStack.matchPackageNames, ["next", "eslint-config-next"]);
	assert.deepEqual(nextStack.matchUpdateTypes, [
		"major",
		"minor",
		"patch",
		"pin",
		"digest",
	]);
	assert.equal(nextStack.groupName, "Next.js stack");
	assert.deepEqual(nextStack.schedule, ["* 0-3 * * 1"]);
});

test("automation tooling shares one monthly Renovate group", async () => {
	const config = await loadConfig();
	const automation = rule(
		config,
		"Group automation tooling maintenance monthly",
	);

	assert.deepEqual(automation.matchManagers, ["github-actions", "pre-commit"]);
	assert.equal(automation.groupName, "automation toolchain");
	assert.equal(automation.groupSlug, "automation-toolchain");
	assert.deepEqual(automation.schedule, ["* 0-3 1 * *"]);
});

test("GitHub Renovate uses a bounded master-only runner and fails closed on missing credentials", async () => {
	const workflow = await readFile(".github/workflows/renovate.yml", "utf8");
	assert.match(workflow, /cron: "17 0 \* \* \*"/);
	assert.match(workflow, /if: github\.ref == 'refs\/heads\/master'/);
	assert.match(
		workflow,
		/RENOVATE_REPOSITORIES: AlbanAndrieu\/nabla-site-bababou/,
	);
	assert.match(workflow, /permission-vulnerability-alerts: read/);
	assert.match(workflow, /persist-credentials: false/);
	assert.match(workflow, /exit 1/);
	assert.ok(
		workflow.indexOf("Require Renovate App credentials") <
			workflow.indexOf("Create GitHub App token"),
	);
	assert.doesNotMatch(workflow, /pull_request_target/);
});

test("Dependabot auto-merge requires semver patch/minor and enforced checks", async () => {
	const workflow = await readFile(
		".github/workflows/dependabot-automerge.yml",
		"utf8",
	);
	assert.match(workflow, /version-update:semver-patch/);
	assert.match(workflow, /version-update:semver-minor/);
	assert.match(workflow, /required_status_checks/);
	assert.match(workflow, /allow_auto_merge/);
	assert.match(workflow, /--match-head-commit/);
	assert.match(workflow, /steps.app-token.outputs.token/);
	assert.doesNotMatch(workflow, /pull_request_target/);
});

test("Dependabot auto-merge does not request an App token without both credentials", async () => {
	const workflow = await readFile(
		".github/workflows/dependabot-automerge.yml",
		"utf8",
	);
	assert.match(
		workflow,
		/RELEASE_APP_CLIENT_ID_CONFIGURED: \$\{\{ vars\.RELEASE_APP_CLIENT_ID != '' \}\}/,
	);
	assert.match(
		workflow,
		/RELEASE_APP_PRIVATE_KEY_CONFIGURED: \$\{\{ secrets\.RELEASE_APP_PRIVATE_KEY != '' \}\}/,
	);
	assert.match(
		workflow,
		/id: release_credentials[\s\S]*?version-update:semver-patch[\s\S]*?version-update:semver-minor/,
	);
	assert.match(
		workflow,
		/id: app-token\s+if: steps\.release_credentials\.outputs\.enabled == 'true'/,
	);
	assert.match(workflow, /steps\.app-token\.outcome == 'success'/);
	assert.match(
		workflow,
		/GH_TOKEN: \$\{\{ steps\.app-token\.outputs\.token \}\}/,
	);
	assert.doesNotMatch(
		workflow,
		/(?:GH_TOKEN|GITHUB_TOKEN):.*(?:secrets\.GITHUB_TOKEN|github\.token)/,
	);
	assert.doesNotMatch(workflow, /^\s*(?:contents|pull-requests): write\s*$/m);
	assert.doesNotMatch(
		workflow,
		/continue-on-error|actions\/checkout|pull_request_target/,
	);
});

for (const [clientId, privateKey] of [
	[false, false],
	[true, false],
	[false, true],
	[true, true],
] as const) {
	test(`Dependabot credential preflight: client=${clientId}, key=${privateKey}`, async (t) => {
		const workflow = await readFile(
			".github/workflows/dependabot-automerge.yml",
			"utf8",
		);
		const step = workflow
			.split("      - name: Resolve release credential policy\n")[1]
			?.split("\n      - name:")[0];
		const script = step?.split("        run: |\n")[1];
		assert.ok(script, "missing credential preflight");
		const dir = await mkdtemp(join(tmpdir(), "dependabot-credentials-"));
		t.after(() => rm(dir, { recursive: true, force: true }));
		const output = join(dir, "output");
		const result = spawnSync("bash", ["-c", script], {
			env: {
				PATH: process.env.PATH,
				GITHUB_OUTPUT: output,
				RELEASE_APP_CLIENT_ID_CONFIGURED: String(clientId),
				RELEASE_APP_PRIVATE_KEY_CONFIGURED: String(privateKey),
			},
			encoding: "utf8",
		});
		assert.equal(result.status, 0, result.stderr);
		assert.equal(
			await readFile(output, "utf8"),
			`enabled=${clientId && privateKey}\n`,
		);
		if (clientId && privateKey) {
			assert.doesNotMatch(result.stdout, /::warning::/);
		} else {
			assert.match(result.stdout, /::warning::.*auto-merge is not armed/);
		}
	});
}

// Offline regression floor for the lockfile fixes tested on 31/12/2026.
// npm audit still owns the live advisory list, including unresolved OpenCommit.
for (const [name, major, minor, patch] of [
	["semver", 6, 3, 2],
	["js-yaml", 4, 3, 3],
	["zod", 4, 6, 6],
] as const) {
	test(`resolved ${name} ${major}.x does not regress below ${major}.${minor}.${patch}`, async () => {
		const lock = JSON.parse(await readFile("package-lock.json", "utf8")) as {
			packages: Record<string, { version?: string }>;
		};
		for (const [location, entry] of Object.entries(lock.packages)) {
			if (
				!location.endsWith(`/node_modules/${name}`) &&
				location !== `node_modules/${name}`
			) {
				continue;
			}
			const version = entry.version;
			assert.ok(version, `missing version: ${location}`);
			// A prerelease at the fixed version is not a received security patch.
			const match = /^(\d+)\.(\d+)\.(\d+)(-[^+]+)?(?:\+.+)?$/.exec(version);
			assert.ok(match, `invalid locked version: ${location}@${version}`);
			if (Number(match[1]) !== major) continue;
			const resolvedMinor = Number(match[2]);
			const resolvedPatch = Number(match[3]);
			assert.ok(
				resolvedMinor > minor ||
					(resolvedMinor === minor &&
						(resolvedPatch > patch || (resolvedPatch === patch && !match[4]))),
				`security regression: ${location}@${version}`,
			);
		}
	});
}
