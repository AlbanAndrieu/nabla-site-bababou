import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflowUrl = new URL(
	"../.github/workflows/post-merge-quality-follow-up.yml",
	import.meta.url,
);
const ciWorkflowUrl = new URL("../.github/workflows/ci.yml", import.meta.url);

test("post-merge follow-up watches only red Quality pushes on master", async () => {
	const workflow = await readFile(workflowUrl, "utf8");

	assert.match(workflow, /workflow_run:/);
	assert.match(workflow, /CI \(Quality and Security\)/);
	assert.match(workflow, /github\.event\.workflow_run\.event == 'push'/);
	assert.match(
		workflow,
		/github\.event\.workflow_run\.head_branch == 'master'/,
	);
	for (const conclusion of [
		"failure",
		"timed_out",
		"action_required",
		"startup_failure",
	]) {
		assert.match(workflow, new RegExp(conclusion));
	}
});

test("stale red runs cannot mutate a newer master", async () => {
	const workflow = await readFile(workflowUrl, "utf8");

	assert.match(workflow, /repos\.getBranch/);
	assert.match(workflow, /master\.commit\.sha !== failedSha/);
	assert.match(workflow, /core\.setOutput\('active', 'false'\)/);
	assert.doesNotMatch(workflow, /HEAD:refs\/heads\/master/);
});

test("remediation opens an issue before attempting a bounded deterministic fix", async () => {
	const workflow = await readFile(workflowUrl, "utf8");
	const issueIndex = workflow.indexOf(
		"- name: Open or reuse remediation issue",
	);
	const fixIndex = workflow.indexOf(
		"- name: Attempt bounded deterministic remediation",
	);

	assert.ok(issueIndex >= 0);
	assert.ok(fixIndex > issueIndex);
	assert.match(workflow, /issues\.create/);
	assert.match(workflow, /git rev-parse "\$\{FAILED_SHA\}\^"/);
	assert.match(workflow, /scripts\/agent-quality-gate\.sh --fix/);
	assert.match(workflow, /unexpected-path/);
	assert.match(workflow, /unexpected-deletion/);
});

test("remediation detects staged and unstaged deletions without a pipefail race", async () => {
	const workflow = await readFile(workflowUrl, "utf8");

	assert.match(
		workflow,
		/deleted_files="\$\(git diff HEAD --name-only --diff-filter=D\)"/,
	);
	assert.match(
		workflow,
		/if \[\[ -n "\$\{deleted_files\}" \]\]; then[\s\S]*?reason=unexpected-deletion/,
	);
	assert.doesNotMatch(
		workflow,
		/git diff[^\n]*--diff-filter=D[^\n]*\|\s*grep -q/,
	);
});

test("an automatic PR requires a converged diff and both strict agent gates", async () => {
	const workflow = await readFile(workflowUrl, "utf8");
	const fixIndex = workflow.indexOf("scripts/agent-quality-gate.sh --fix");
	const strictIndex = workflow.indexOf("bash scripts/agent-quality-gate.sh\n");
	const publishIndex = workflow.indexOf("bash scripts/agent-publish.sh");
	const pushIndex = workflow.indexOf("git push origin");
	const prIndex = workflow.indexOf("github.rest.pulls.create");

	assert.ok(fixIndex >= 0);
	assert.ok(strictIndex > fixIndex);
	assert.ok(publishIndex > strictIndex);
	assert.ok(pushIndex > publishIndex);
	assert.ok(prIndex > pushIndex);
	assert.match(workflow, /steps\.validate\.outputs\.validated == 'true'/);
});

test("remediation PR explicitly dispatches authoritative CI", async () => {
	const workflow = await readFile(workflowUrl, "utf8");

	assert.match(workflow, /actions\.createWorkflowDispatch/);
	assert.match(workflow, /workflow_id: 'ci\.yml'/);
	assert.match(workflow, /ref: branch/);
	assert.match(
		workflow,
		/Do not merge solely because this PR was generated automatically/,
	);
});

test("workflow-dispatched remediation CI still scans the remediation delta with Semgrep", async () => {
	const ciWorkflow = await readFile(ciWorkflowUrl, "utf8");

	assert.match(
		ciWorkflow,
		/\[\[ "\$base_sha" == "\$HEAD_SHA" \]\]; then\s+base_sha="\$\(git rev-parse "\$HEAD_SHA\^"\)"/s,
	);
});

test("Quality watches future edits to the post-merge workflow", async () => {
	const ciWorkflow = await readFile(ciWorkflowUrl, "utf8");
	const matches = ciWorkflow.match(
		/\.github\/workflows\/post-merge-quality-follow-up\.yml/g,
	);

	assert.equal(
		matches?.length,
		2,
		"pull_request and master push path filters must both validate the follow-up workflow",
	);
});

test("two green master CI runs guard automated legacy issue closure", async () => {
	const workflow = await readFile(workflowUrl, "utf8");
	assert.match(workflow, /close-after-two-green:/);
	assert.ok(workflow.includes("last.length !== 2"));
	assert.ok(
		workflow.includes(
			"last.some(run => run.status !== 'completed' || run.conclusion !== 'success')",
		),
	);
	assert.ok(
		workflow.includes("const historical = /^\\[quality-follow-up\\] master"),
	);
	assert.ok(workflow.includes("issues.listEvents"));
	assert.ok(workflow.includes("issues.listComments"));
	assert.ok(workflow.includes("historical ? 'not_planned' : 'completed'"));
	assert.ok(workflow.includes("candidate.state !== 'open'"));
});
