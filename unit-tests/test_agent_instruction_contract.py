"""Instruction regressions; compare normalized whitespace, not typography."""

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AGENT_TEXTS = (
    "AGENTS.md",
    "CLAUDE.md",
    ".agents/skills/roadmap-local-first/SKILL.md",
    ".agents/skills/quality-follow-up/SKILL.md",
    ".agents/skills/local-first-quality/SKILL.md",
    ".opencode/agents/bababou.md",
    ".github/copilot-instructions.md",
    "docs/agents/scheduled-pass-template.md",
)
SKILLS = (
    ".agents/skills/roadmap-local-first/SKILL.md",
    ".agents/skills/quality-follow-up/SKILL.md",
    ".agents/skills/local-first-quality/SKILL.md",
)


def normalized(path):
    return " ".join((ROOT / path).read_text(encoding="utf-8").split()).lower()


class InstructionContract(unittest.TestCase):
    def test_every_agent_entrypoint_uses_actual_script(self):
        for path in AGENT_TEXTS:
            with self.subTest(path=path):
                self.assertIn("pass_triage.py", normalized(path))

    def test_each_message_requires_tool_call_until_final(self):
        for path in AGENT_TEXTS:
            with self.subTest(path=path):
                content = normalized(path)
                self.assertRegex(content, r"chaque message.*(?:appel d.outil|outil)")

    def test_no_instruction_can_be_mistaken_for_a_silent_answer(self):
        for path in AGENT_TEXTS:
            with self.subTest(path=path):
                content = normalized(path)
                self.assertNotIn("no_reply", content)
                self.assertNotRegex(
                    content,
                    r"(?:dire|annoncer|répondre).{0,35}avant.{0,30}(?:appel|outil)",
                )

    def test_agent_skills_under_20_kib(self):
        for path in SKILLS:
            with self.subTest(path=path):
                self.assertLess((ROOT / path).stat().st_size, 20 * 1024)

    def test_canonical_privacy_and_workflow_guards_remain(self):
        policy = normalized("AGENTS.md")
        for marker in (
            "pr draft",
            "master",
            "betterleaks",
            "playwright",
            "protect-family-privacy",
            "public/404.html",
            "public/index.html",
            "pass_triage.py",
        ):
            self.assertIn(marker, policy)

    def test_second_job_action_launches_start_not_a_status_message(self):
        message = (ROOT / "docs/agents/scheduled-pass-template.md").read_text(
            encoding="utf-8",
        )
        numbered = [
            match.group(1).strip()
            for match in re.finditer(r"(?ms)^(\d+\..*?)(?=^\d+\.|\Z)", message)
        ]
        self.assertGreaterEqual(len(numbered), 4)
        self.assertIn("pass_triage.py start", " ".join(numbered[1].split()))
        self.assertNotIn("pass_triage.py start", " ".join(numbered[0].split()))

    # Incident 2026-12-05: gpt-4.1 returned NOT_RUN after one passive wait.
    def test_long_wait_is_code_owned_not_model_owned(self):
        code = normalized("scripts/agent/pass_triage.py")
        self.assertIn("wait_limit = 110.0", code)
        self.assertIn("en_cours : relance exactement la même commande", code)
        self.assertIn("start_new_session=true", code)

    # Incident 2026-12-05: a red master job was silently ignored.
    def test_red_master_is_checked_before_tests(self):
        code = normalized("scripts/agent/pass_triage.py")
        self.assertLess(
            code.index("if red_master is not none:"),
            code.index('if facts["behind"]:'),
        )
        self.assertIn("silence=interdit", normalized("docs/agents/agent-rule-audit.md"))

    # Incident 2026-12-05: a failing test was reported as a proposal.
    def test_failing_test_is_not_reported_as_completed(self):
        code = normalized("scripts/agent/pass_triage.py")
        self.assertIn("failed: ", code)
        self.assertIn("réparer le test", code)
        self.assertIn("not_run", normalized("docs/agents/report-template.md"))

    # Incident 2026-12-05: green icon was printed on a red CI.
    def test_icon_depends_on_actual_ci_evidence(self):
        code = normalized("scripts/agent/pass_triage.py")
        self.assertRegex(code, r'icon = (?:\( )?"❌" if red')
        self.assertIn("ci_ok", code)
        self.assertIn("two_green", code)


if __name__ == "__main__":
    unittest.main()
