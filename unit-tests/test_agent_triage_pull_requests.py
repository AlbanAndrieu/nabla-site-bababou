"""Pull request inventory and creation through the REST API only."""

from __future__ import annotations

import json
import unittest

from triage_fixture import TriageCase


class PullRequestTests(TriageCase):
    def test_missing_pr_creates_only_draft(self):
        self.set_gh(prs=[])
        self.assertIn("ITEM=PR_CREATE", self.cli("start").stdout)
        self.assertIn("PASS: PR_CREATE", self.cli("check", "--wait", "1").stdout)
        created = json.loads((self.base / "prs.json").read_text())[0]
        self.assertTrue(created["isDraft"])
        self.assertEqual(created["headRefName"], "feat/triage")
        self.assertEqual(created["baseRefName"], "master")
        self.assertIn("title=feat: sample scope", self.calls())

    def test_graphql_commands_are_never_used_for_pull_requests(self):
        self.assertEqual(self.cli("start").returncode, 0)
        for command in ("gh pr list", "gh pr create", "gh pr view"):
            self.assertNotIn(command, self.calls())

    def test_failed_command_is_named_without_arguments_or_output(self):
        self.make_fake(
            "gh",
            "import sys\nprint('SECRET', file=sys.stderr)\nsys.exit(1)\n",
        )
        started = self.cli("start")
        self.assertEqual(started.returncode, 2)
        self.assertEqual(
            started.stderr.strip(),
            "PASS_TRIAGE_REFUSED: COMMANDE_ECHOUEE: gh api",
        )

    def test_overlap_is_found_beyond_the_first_page(self):
        others = [
            {
                "number": number,
                "headRefName": "feat/" + str(number),
                "baseRefName": "master",
                "isDraft": True,
                "files": [{"path": "other.md"}],
            }
            for number in (100, 101)
        ]
        others[1]["files"] = [{"path": f"f{i}.md"} for i in range(100)] + [
            {"path": "README.md"},
        ]
        stacked = [
            {
                "number": number,
                "headRefName": "feat/" + str(number),
                "baseRefName": "feat/base",
                "isDraft": True,
            }
            for number in range(200, 300)
        ]
        self.set_gh(prs=stacked + others)
        self.assertIn("pulls/101", self.cli("start").stdout)

    def test_fork_with_same_branch_name_is_not_our_pr(self):
        self.set_gh(
            prs=[
                {
                    "number": 66,
                    "headRefName": "feat/triage",
                    "headRepo": "someone/nabla-site-bababou",
                    "baseRefName": "master",
                    "isDraft": True,
                    "files": [{"path": "other.md"}],
                },
            ],
        )
        self.assertIn("ITEM=PR_CREATE", self.cli("start").stdout)

    def test_rename_away_from_our_path_is_an_overlap(self):
        self.set_gh(
            prs=[
                {
                    "number": 44,
                    "headRefName": "feat/existing",
                    "baseRefName": "master",
                    "isDraft": True,
                    "files": [{"path": "LISEZMOI.md", "from": "README.md"}],
                },
            ],
        )
        self.assertIn("ITEM=PR_EXISTING", self.cli("start").stdout)

    def test_local_special_path_overlap_is_not_lost(self):
        for path in ("docs/été.md", "docs/deux\nlignes.md", "docs/final \n"):
            with self.subTest(path=path):
                target = self.root / path
                target.parent.mkdir(exist_ok=True)
                target.write_text("# Fixture publique\n", encoding="utf-8")
                self.git("add", "--", path)
                self.git("commit", "-m", "docs: fixture publique")
                self.set_gh(
                    prs=[
                        {
                            "number": 44,
                            "headRefName": "feat/existing",
                            "baseRefName": "master",
                            "isDraft": True,
                            "files": [{"path": path}],
                        },
                    ],
                )
                started = self.cli("start")
                self.assertEqual(started.returncode, 0, started.stderr)
                self.assertIn("ITEM=PR_EXISTING", started.stdout)
                self.assertNotIn("gh api -X POST", self.calls())

    def test_local_rename_source_is_an_overlap(self):
        self.git(
            "restore",
            "--source=origin/master",
            "--staged",
            "--worktree",
            "--",
            "README.md",
        )
        self.git("mv", "README.md", "LISEZMOI.md")
        self.git("commit", "-m", "docs: renommer la fixture")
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
        self.assertEqual(started.returncode, 0, started.stderr)
        self.assertIn("ITEM=PR_EXISTING", started.stdout)

    def test_branch_without_diff_never_creates_an_empty_pr(self):
        self.set_gh(prs=[])
        self.git("switch", "-c", "feat/empty", "origin/master")
        out = self.cli("start").stdout
        self.assertNotIn("ITEM=PR_CREATE", out)
        self.assertIn("ITEM=P0", out)
        self.assertNotIn("gh api -X POST", self.calls())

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
        self.assertIn("nabla-site-bababou/pulls/44", started.stdout)
        self.assertEqual(self.cli("check").returncode, 2)
        self.assertNotIn("gh api -X POST", self.calls())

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

    def test_empty_open_pr_does_not_block_the_pass(self):
        self.set_gh(
            prs=[
                {
                    "number": 44,
                    "headRefName": "feat/empty",
                    "baseRefName": "master",
                    "isDraft": True,
                    "files": [],
                },
            ],
        )
        self.assertIn("ITEM=PR_CREATE", self.cli("start").stdout)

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
        self.assertNotIn("gh api -X POST", self.calls())


if __name__ == "__main__":
    unittest.main()
