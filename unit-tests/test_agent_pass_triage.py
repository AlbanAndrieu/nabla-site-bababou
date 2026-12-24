"""Hermetic pass-triage regressions: priorities, waits and verdicts."""

from __future__ import annotations

import json
import time
import unittest
from pathlib import Path

from triage_fixture import TriageCase


class TriageTests(TriageCase):
    def test_owner_priority_and_exact_root(self):
        result = self.cli("start")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("ITEM=P0", result.stdout)
        self.assertIn("COMMANDE=cd ", result.stdout)
        self.assertIn(" && just p0", result.stdout)
        self.assertNotIn("uv ", self.calls())

    def test_idempotent_long_command_does_not_restart(self):
        self.env["FAKE_JUST_SLEEP"] = "0.25"
        first = self.cli("check", "--wait", "0.02")
        self.assertIn("EN_COURS : relance exactement la même commande", first.stdout)
        self.assertNotIn("NOT_RUN", first.stdout)
        second = self.cli("check", "--wait", "0.02")
        self.assertIn("EN_COURS", second.stdout)
        time.sleep(0.35)
        third = self.cli("check", "--wait", "0.1")
        self.assertIn("PASS: P0", third.stdout)
        self.assertEqual(self.calls().count("just p0"), 1)

    def test_red_master_is_first_and_never_green_or_silent(self):
        self.set_gh(
            master=[
                {
                    "databaseId": 12,
                    "status": "completed",
                    "conclusion": "failure",
                    "headSha": "c" * 40,
                },
                {
                    "databaseId": 11,
                    "status": "completed",
                    "conclusion": "success",
                    "headSha": "b" * 40,
                },
            ],
        )
        self.assertIn("ITEM=MASTER_RED", self.cli("start").stdout)
        self.assertEqual(self.cli("check").returncode, 2)
        report = self.cli("report")
        self.assertIn("ICONE=❌", report.stdout)
        self.assertIn("SILENCE=INTERDIT", report.stdout)
        self.assertNotIn("ICONE=✅", report.stdout)

    def test_node24_master_failure_is_prioritized_even_when_quality_is_green(self):
        self.set_gh(
            node_master=[
                {
                    "databaseId": 85,
                    "status": "completed",
                    "conclusion": "failure",
                    "headSha": "d" * 40,
                },
            ],
        )
        self.assertIn("ITEM=MASTER_RED", self.cli("start").stdout)
        self.assertIn("run view 85", self.cli("check").stdout)
        report = self.cli("report").stdout
        self.assertIn("CI=FAIL", report)
        self.assertIn("NODE24_MASTER=FAIL", report)
        self.assertIn("SILENCE=INTERDIT", report)

    def test_node24_pr_failure_requires_exact_sha(self):
        broken = {
            "databaseId": 86,
            "status": "completed",
            "conclusion": "failure",
            "headSha": "d" * 40,
        }
        self.set_gh(node_current=[broken])
        self.assertIn("ITEM=P0", self.cli("start").stdout)
        self.assertIn("NODE24_PR=NOT_RUN", self.cli("report").stdout)
        self.set_gh(node_current=[{**broken, "headSha": self.sha}])
        self.assertIn("ITEM=PR_RED", self.cli("start").stdout)
        self.assertIn("NODE24_PR=FAIL", self.cli("report").stdout)

    def test_same_item_new_run_id_does_not_reuse_old_diagnosis(self):
        broken = {
            "databaseId": 85,
            "status": "completed",
            "conclusion": "failure",
            "headSha": "d" * 40,
        }
        self.set_gh(node_master=[broken])
        self.assertIn("run view 85", self.cli("start").stdout)
        self.set_gh(node_master=[{**broken, "databaseId": 87}])
        self.assertIn("run view 87", self.cli("start").stdout)

    def test_running_node24_prevents_green_ci_report(self):
        self.cli("check", "--wait", "1")
        self.set_gh(
            current=[
                {
                    "databaseId": 10,
                    "status": "completed",
                    "conclusion": "success",
                    "headSha": self.sha,
                },
            ],
            node_master=[
                {
                    "databaseId": 85,
                    "status": "in_progress",
                    "conclusion": None,
                    "headSha": "d" * 40,
                },
            ],
        )
        report = self.cli("report").stdout
        self.assertIn("NODE24_MASTER=IN_PROGRESS", report)
        self.assertIn("CI=NOT_RUN", report)
        self.assertNotIn("ICONE=✅", report)

    def test_skipped_draft_node_job_is_not_success(self):
        self.cli("check", "--wait", "1")
        exact = {
            "databaseId": 86,
            "status": "completed",
            "conclusion": "success",
            "headSha": self.sha,
        }
        self.set_gh(
            current=[exact],
            node_current=[exact],
            jobs={
                "jobs": [
                    {"name": "minimum-runtime", "conclusion": "skipped"},
                ],
            },
        )
        report = self.cli("report").stdout
        self.assertIn("NODE24_PR=NOT_RUN", report)
        self.assertIn("CI=NOT_RUN", report)
        self.set_gh(
            jobs={"jobs": [{"name": "minimum-runtime", "conclusion": "success"}]},
        )
        report = self.cli("report").stdout
        self.assertIn("NODE24_PR=PASS", report)
        self.assertIn("CI=PASS", report)

    def test_missing_ci_does_not_become_a_success(self):
        self.set_gh(master=[])
        self.assertIn("ITEM=MASTER_MISSING", self.cli("start").stdout)
        report = self.cli("report")
        self.assertIn("ICONE=⚠️", report.stdout)
        self.assertIn("CI=NOT_RUN", report.stdout)

    def test_running_master_waits_in_script_not_in_model(self):
        self.set_gh(
            master=[
                {
                    "databaseId": 12,
                    "status": "in_progress",
                    "conclusion": None,
                    "headSha": "c" * 40,
                },
            ],
        )
        self.env["FAKE_WATCH_SLEEP"] = "0.25"
        first = self.cli("check", "--wait", "0.02")
        self.assertIn("ITEM=MASTER_RUNNING", first.stdout)
        self.assertIn("EN_COURS", first.stdout)
        time.sleep(0.35)
        self.assertIn("PASS: MASTER_RUNNING", self.cli("check", "--wait", ".05").stdout)
        self.assertEqual(self.calls().count("gh run watch"), 1)

    def test_red_local_test_is_failure_not_a_proposal(self):
        self.env["FAKE_JUST_EXIT"] = "7"
        p = self.cli("check", "--wait", "1")
        self.assertEqual(p.returncode, 2)
        self.assertIn("FAILED: P0", p.stdout)
        report = self.cli("report")
        self.assertIn("ICONE=❌", report.stdout)
        self.assertIn("TESTED=FAIL", report.stdout)
        self.assertIn("SILENCE=INTERDIT", report.stdout)

    def test_report_never_claims_deployment_or_acceptance(self):
        self.assertIn("PASS: P0", self.cli("check", "--wait", "1").stdout)
        r = self.cli("report").stdout
        self.assertIn("TESTED=TESTED", r)
        self.assertIn("DEPLOYED=NOT_RUN", r)
        self.assertIn("ACCEPTED=NOT_RUN", r)
        self.assertIn("ICONE=⚠️", r)

    def test_pr_created_after_a_failed_attempt_clears_the_failure(self):
        # Avant le push, GitHub refuse la PR : cet échec ne vaut plus une fois la PR ouverte.
        self.cli("check", "--wait", "1")
        self.set_gh(prs=[])
        state_path = next(self.root.glob(".git/agent-pass-triage/*/state.json"))
        state = json.loads(state_path.read_text())
        state["checks"]["PR_CREATE"] = "FAIL"
        state_path.write_text(json.dumps(state))
        self.assertIn("TESTED=FAIL", self.cli("report").stdout)
        self.set_gh(
            prs=[
                {
                    "number": 7,
                    "headRefName": "feat/triage",
                    "baseRefName": "master",
                    "isDraft": True,
                },
            ],
        )
        self.assertIn("TESTED=TESTED", self.cli("report").stdout)

    def test_non_draft_pr_is_returned_to_draft(self):
        self.set_gh(
            prs=[
                {
                    "number": 7,
                    "headRefName": "feat/triage",
                    "baseRefName": "master",
                    "isDraft": False,
                },
            ],
        )
        self.assertIn("ITEM=PR_NOT_DRAFT", self.cli("start").stdout)
        self.assertIn("PASS: PR_NOT_DRAFT", self.cli("check", "--wait", "1").stdout)
        self.assertTrue(json.loads((self.base / "prs.json").read_text())[0]["isDraft"])

    def test_older_base_is_prioritized_above_pr(self):
        (self.root / "README.md").write_text("origin advanced", encoding="utf-8")
        self.git("add", ".")
        self.git("commit", "-m", "advance origin on branch")
        # A second clone updates origin/master while the tested branch is distinct.
        secondary = self.base / "other"
        self.git("clone", str(self.origin), str(secondary), cwd=self.base)
        self.git("config", "user.email", "agent-test@example.invalid", cwd=secondary)
        self.git("config", "user.name", "Agent Test", cwd=secondary)
        (secondary / "newfile").write_text("upstream", encoding="utf-8")
        self.git("add", "newfile", cwd=secondary)
        self.git("commit", "-m", "upstream", cwd=secondary)
        self.git("push", cwd=secondary)
        self.git("fetch", "origin", "master")
        self.assertIn("ITEM=BASE_STALE", self.cli("start").stdout)

    def test_dirty_tree_is_rejected(self):
        (self.root / "dirty.txt").write_text("dirty", encoding="utf-8")
        p = self.cli("start")
        self.assertEqual(p.returncode, 2)
        self.assertIn("ARBRE_NON_COMMITTE", p.stderr)

    def test_protected_branch_is_rejected(self):
        self.git("switch", "master")
        p = self.cli("start")
        self.assertEqual(p.returncode, 2)
        self.assertIn("BRANCHE_PROTEGEE", p.stderr)

    def test_missing_origin_is_rejected(self):
        self.git("remote", "remove", "origin")
        p = self.cli("start")
        self.assertEqual(p.returncode, 2)
        self.assertIn("ORIGIN_ABSENT", p.stderr)

    def test_cache_invalidated_by_new_commit(self):
        self.assertIn("PASS: P0", self.cli("check", "--wait", "1").stdout)
        (self.root / "README.md").write_text("# SECOND COMMIT\n", encoding="utf-8")
        self.git("add", "README.md")
        self.git("commit", "-m", "another SHA")
        p = self.cli("start")
        self.assertIn("ITEM=P0", p.stdout)
        self.assertIn("STATUT=PENDING", p.stdout)

    def test_worker_crash_cannot_become_infinite_in_progress(self):
        self.assertIn("ITEM=P0", self.cli("start").stdout)
        gitdir = Path(self.git("rev-parse", "--absolute-git-dir").stdout.strip())
        cache = gitdir / "agent-pass-triage" / self.sha / "state.json"
        state = json.loads(cache.read_text(encoding="utf-8"))
        state["status"] = "RUNNING"
        state["pid"] = 99999999
        cache.write_text(json.dumps(state), encoding="utf-8")
        p = self.cli("check", "--wait", "0.5")
        self.assertEqual(p.returncode, 2)
        self.assertIn("WORKER_TERMINATED_WITHOUT_RESULT", p.stdout)
        self.assertNotIn("just p0", self.calls())

    def test_atomic_state_cache_leaves_no_fixed_tmp_file(self):
        self.assertIn("ITEM=P0", self.cli("start").stdout)
        gitdir = Path(self.git("rev-parse", "--absolute-git-dir").stdout.strip())
        cache_dir = gitdir / "agent-pass-triage" / self.sha
        self.assertTrue((cache_dir / "state.json").exists())
        self.assertEqual(list(cache_dir.glob("*.tmp")), [])

    def test_wait_limit_110_seconds_for_120_second_tool(self):
        p = self.cli("check", "--wait", "111")
        self.assertEqual(p.returncode, 2)
        self.assertIn("WAIT_HORS_BORNE", p.stderr)

    def test_gateway_order_reasoning_and_caps_without_secrets(self):
        p = self.cli("gateway-example")
        self.assertEqual(p.returncode, 0)
        self.assertIn("gpt-5.3-codex: [claude, gpt-4.1]", p.stdout)
        self.assertIn("reasoning_effort: medium", p.stdout)
        self.assertIn("supports_reasoning: true", p.stdout)
        self.assertIn("supports_reasoning: false", p.stdout)
        self.assertIn("drop_params: true", p.stdout)
        self.assertIn('"gpt-4.1": {"budget_limit": 0.5, "time_period": "1d"}', p.stdout)
        self.assertIn(
            '"gpt-5.3-codex": {"budget_limit": 2.0, "time_period": "1d"}',
            p.stdout,
        )
        self.assertIn('"claude": {"budget_limit": 3.0, "time_period": "1d"}', p.stdout)
        self.assertIn("EXEMPLE_NON_DEPLOYE", p.stdout)

    def test_no_model_can_infer_success_from_failures(self):
        self.set_gh(
            current=[
                {
                    "databaseId": 33,
                    "headSha": self.sha,
                    "status": "completed",
                    "conclusion": "failure",
                },
            ],
        )
        self.assertIn("ITEM=PR_RED", self.cli("start").stdout)
        self.assertIn("ICONE=❌", self.cli("report").stdout)

    def test_first_failed_job_is_reported_without_log_contents(self):
        self.set_gh(
            master=[
                {
                    "databaseId": 99,
                    "status": "completed",
                    "conclusion": "failure",
                    "headSha": "a" * 40,
                },
            ],
        )
        self.assertIn("ITEM=MASTER_RED", self.cli("start").stdout)
        p = self.cli("check")
        self.assertEqual(p.returncode, 2)
        self.assertIn("JOB_ID=81", p.stdout)
        self.assertIn("FIRST_FAILED_STEP=3", p.stdout)
        self.assertIn("--log-failed", p.stdout)
        self.assertNotIn("SECRET", p.stdout)

    def test_missing_steps_are_never_reported_as_success(self):
        self.set_gh(
            master=[
                {
                    "databaseId": 99,
                    "status": "completed",
                    "conclusion": "failure",
                    "headSha": "a" * 40,
                },
            ],
            jobs={
                "jobs": [
                    {
                        "databaseId": 81,
                        "conclusion": "failure",
                        "steps": None,
                    },
                ],
            },
        )
        self.assertIn("ITEM=MASTER_RED", self.cli("start").stdout)
        p = self.cli("check")
        self.assertEqual(p.returncode, 2)
        self.assertIn("STEPS=NOT_RUN", p.stdout)
        self.assertNotIn("PASS: ", p.stdout)

    def test_skipped_master_cannot_make_current_pr_ci_pass(self):
        self.set_gh(
            master=[
                {
                    "databaseId": 10,
                    "status": "completed",
                    "conclusion": "skipped",
                    "headSha": "a" * 40,
                },
            ],
            current=[
                {
                    "databaseId": 11,
                    "status": "completed",
                    "conclusion": "success",
                    "headSha": self.sha,
                },
            ],
        )
        self.assertIn("ITEM=P0", self.cli("start").stdout)
        self.assertIn("PASS: P0", self.cli("check", "--wait", "1").stdout)
        reported = self.cli("report").stdout
        self.assertIn("CI=NOT_RUN", reported)
        self.assertIn("ICONE=⚠️", reported)
        self.assertIn("SILENCE=INTERDIT", reported)

    def test_old_sha_failed_pr_run_is_not_our_failure(self):
        self.set_gh(
            current=[
                {
                    "databaseId": 35,
                    "headSha": "f" * 40,
                    "status": "completed",
                    "conclusion": "failure",
                },
            ],
        )
        self.assertIn("ITEM=P0", self.cli("start").stdout)
        report = self.cli("report").stdout
        self.assertIn("ICONE=⚠️", report)
        self.assertIn("CI=NOT_RUN", report)
        self.assertIn("SILENCE=INTERDIT", report)

    def test_silence_disallowed_while_work_item_pending(self):
        report = self.cli("report")
        self.assertNotEqual(report.returncode, 0)
        self.assertIn("PREUVE_ABSENTE", report.stderr)
        self.assertIn("ITEM=P0", self.cli("start").stdout)
        report = self.cli("report").stdout
        self.assertIn("SILENCE=INTERDIT", report)
        self.assertNotIn("ICONE=✅", report)

    def test_red_master_overrides_current_green(self):
        self.set_gh(
            master=[
                {
                    "databaseId": 39,
                    "status": "completed",
                    "conclusion": "failure",
                    "headSha": "c" * 40,
                },
            ],
            current=[
                {
                    "databaseId": 38,
                    "status": "completed",
                    "conclusion": "success",
                    "headSha": self.sha,
                },
            ],
        )
        self.assertIn("ITEM=MASTER_RED", self.cli("start").stdout)
        report = self.cli("report").stdout
        self.assertIn("ICONE=❌", report)
        self.assertIn("CI=FAIL", report)
        self.assertIn("SILENCE=INTERDIT", report)


if __name__ == "__main__":
    unittest.main()
