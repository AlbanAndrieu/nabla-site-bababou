"""Hermetic pass-triage regressions: fake gh/just/uv, local bare origin."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/agent/pass_triage.py"


class TriageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="agent-triage-")
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.origin = self.base / "remote.git"
        self.root = self.base / "nabla-site-bababou"
        self.root.mkdir()
        self.bin = self.base / "fake-bin"
        self.bin.mkdir()
        (self.base / "empty.gitconfig").write_text("", encoding="utf-8")
        self.env = os.environ.copy()
        self.env.update(
            {
                "PATH": str(self.bin) + os.pathsep + os.environ.get("PATH", ""),
                "GIT_CONFIG_GLOBAL": str(self.base / "empty.gitconfig"),
                "GIT_CONFIG_NOSYSTEM": "1",
                "HOME": str(self.base),
                "GH_PRS": str(self.base / "prs.json"),
                "GH_MASTER": str(self.base / "master.json"),
                "GH_CURRENT": str(self.base / "current.json"),
                "GH_JOBS": str(self.base / "jobs.json"),
                "FAKE_CALLS": str(self.base / "calls.log"),
            },
        )
        self.git(
            "init",
            "--bare",
            "--initial-branch=master",
            str(self.origin),
            cwd=self.base,
        )
        self.git("init", "--initial-branch=master")
        self.git("config", "user.email", "agent-test@example.invalid")
        self.git("config", "user.name", "Agent Test")
        (self.root / "AGENTS.md").write_text("# TEST REPO\n", encoding="utf-8")
        (self.root / "README.md").write_text("# TEST\n", encoding="utf-8")
        self.git("add", ".")
        self.git("commit", "-m", "init")
        self.git("remote", "add", "origin", str(self.origin))
        self.git("push", "--set-upstream", "origin", "master")
        self.git("switch", "-c", "feat/triage")
        (self.root / "README.md").write_text("# NEW WORK\n", encoding="utf-8")
        self.git("add", "README.md")
        self.git("commit", "-m", "feat: sample scope")
        self.sha = self.git("rev-parse", "HEAD").stdout.strip()
        self.set_gh(
            prs=[
                {
                    "number": 7,
                    "headRefName": "feat/triage",
                    "baseRefName": "master",
                    "isDraft": True,
                },
            ],
            master=[
                {
                    "databaseId": 10,
                    "status": "completed",
                    "conclusion": "success",
                    "headSha": "a" * 40,
                },
                {
                    "databaseId": 9,
                    "status": "completed",
                    "conclusion": "success",
                    "headSha": "b" * 40,
                },
            ],
            current=[],
            jobs={
                "jobs": [
                    {
                        "databaseId": 81,
                        "conclusion": "failure",
                        "steps": [{"number": 3, "conclusion": "failure"}],
                    },
                ],
            },
        )
        self.make_fake(
            "gh",
            """
import json, os, pathlib, sys, time
args = sys.argv[1:]
with open(os.environ["FAKE_CALLS"], "a") as f:
    f.write("gh " + " ".join(args) + "\\n")
def read(name): return json.loads(pathlib.Path(os.environ[name]).read_text())
def write(name, data): pathlib.Path(os.environ[name]).write_text(json.dumps(data))
if args[:2] == ["pr", "list"]: print(json.dumps(read("GH_PRS")))
elif args[:2] == ["run", "list"]:
    print(json.dumps(read("GH_MASTER") if args[args.index("--branch")+1] == "master"
                     else read("GH_CURRENT")))
elif args[:2] == ["run", "view"]: print(json.dumps(read("GH_JOBS")))
elif args[:2] == ["pr", "create"]:
    write("GH_PRS", [{"number": 7, "headRefName": "feat/triage",
                       "baseRefName": "master", "isDraft": True}])
    print("https://example.invalid/pr/7")
elif args[:3] == ["pr", "ready", "--undo"]:
    rows = read("GH_PRS")
    for row in rows: row["isDraft"] = True
    write("GH_PRS", rows)
elif args[:2] == ["run", "watch"]:
    time.sleep(float(os.environ.get("FAKE_WATCH_SLEEP", "0")))
    sys.exit(int(os.environ.get("FAKE_WATCH_EXIT", "0")))
else: sys.exit(4)
""",
        )
        self.make_fake(
            "just",
            """
import os, sys, time
with open(os.environ["FAKE_CALLS"], "a") as f: f.write("just " + " ".join(sys.argv[1:]) + "\\n")
time.sleep(float(os.environ.get("FAKE_JUST_SLEEP", "0")))
sys.exit(int(os.environ.get("FAKE_JUST_EXIT", "0")))
""",
        )
        self.make_fake(
            "uv",
            """
import os, sys
with open(os.environ["FAKE_CALLS"], "a") as f: f.write("uv " + " ".join(sys.argv[1:]) + "\\n")
sys.exit(15)
""",
        )

    def make_fake(self, name, source):
        script = self.bin / name
        script.write_text("#!/usr/bin/env python3\n" + source, encoding="utf-8")
        script.chmod(0o700)

    def git(self, *args, cwd=None):
        p = subprocess.run(
            ["git", *args],
            cwd=cwd or self.root,
            env=self.env,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(p.returncode, 0, p.stderr)
        return p

    def cli(self, action, *options):
        return subprocess.run(
            [sys.executable, str(SCRIPT), action, "--root", str(self.root), *options],
            cwd=self.root,
            env=self.env,
            capture_output=True,
            text=True,
            timeout=20,
            check=False,  # les tests lisent le code de retour eux-mêmes
        )

    def set_gh(self, **named):
        for key, value in named.items():
            (self.base / (key + ".json")).write_text(
                json.dumps(value),
                encoding="utf-8",
            )

    def calls(self):
        file = self.base / "calls.log"
        return file.read_text(encoding="utf-8") if file.exists() else ""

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

    def test_missing_pr_creates_only_draft(self):
        self.set_gh(prs=[])
        self.assertIn("ITEM=PR_CREATE", self.cli("start").stdout)
        self.assertIn("PASS: PR_CREATE", self.cli("check", "--wait", "1").stdout)
        self.assertTrue(json.loads((self.base / "prs.json").read_text())[0]["isDraft"])

    def test_branch_without_diff_never_creates_an_empty_pr(self):
        self.set_gh(prs=[])
        self.git("switch", "-c", "feat/empty", "origin/master")
        out = self.cli("start").stdout
        self.assertNotIn("ITEM=PR_CREATE", out)
        self.assertIn("ITEM=P0", out)
        self.assertNotIn("gh pr create", self.calls())

    def test_overlapping_pr_is_selected_before_pr_create(self):
        self.set_gh(
            prs=[
                {
                    "number": 44,
                    "headRefName": "feat/existing",
                    "baseRefName": "master",
                    "isDraft": True,
                    "files": [{"path": "README.md"}],
                },
            ],
        )
        started = self.cli("start")
        self.assertIn("ITEM=PR_EXISTING", started.stdout)
        self.assertIn("gh pr view 44", started.stdout)
        self.assertEqual(self.cli("check").returncode, 2)
        self.assertNotIn("gh pr create", self.calls())

    def test_missing_pr_file_inventory_fails_closed(self):
        self.set_gh(
            prs=[
                {
                    "number": 44,
                    "headRefName": "feat/existing",
                    "baseRefName": "master",
                    "isDraft": True,
                },
            ],
        )
        started = self.cli("start")
        self.assertEqual(started.returncode, 2)
        self.assertIn("PR_FILES_NON_VERIFIES", started.stderr)

    def test_two_overlapping_prs_never_pick_an_arbitrary_owner(self):
        self.set_gh(
            prs=[
                {
                    "number": number,
                    "headRefName": "feat/" + str(number),
                    "baseRefName": "master",
                    "isDraft": True,
                    "files": [{"path": "README.md"}],
                }
                for number in (44, 45)
            ],
        )
        started = self.cli("start")
        self.assertEqual(started.returncode, 2)
        self.assertIn("PR_COMPATIBLE_AMBIGUE", started.stderr)
        self.assertNotIn("gh pr create", self.calls())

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
