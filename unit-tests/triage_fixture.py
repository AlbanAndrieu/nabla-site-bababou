"""Hermetic pass-triage fixture: fake gh/just/uv, local bare origin."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/agent/pass_triage.py"


class TriageCase(unittest.TestCase):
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
                "GH_NODE_MASTER": str(self.base / "node_master.json"),
                "GH_NODE_CURRENT": str(self.base / "node_current.json"),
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
            node_master=[],
            node_current=[],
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
OWNER = "AlbanAndrieu/nabla-site-bababou"
PULLS = "repos/" + OWNER + "/pulls"
def page(rows, url):
    query = dict(x.split("=") for x in url.split("?")[1].split("&"))
    size, number = int(query["per_page"]), int(query["page"])
    print(json.dumps(rows[(number - 1) * size:number * size]))
if args[:2] in (["pr", "list"], ["pr", "create"], ["pr", "view"]):
    sys.exit(1)  # GraphQL : refusé comme en session cloud
elif args[0] == "api" and args[1].startswith(PULLS + "?state=open&"):
    page([{"number": p["number"], "draft": p["isDraft"],
           "head": {"ref": p["headRefName"],
                    "repo": {"full_name": p.get("headRepo", OWNER)}},
           "base": {"ref": p["baseRefName"]}} for p in read("GH_PRS")], args[1])
elif args[0] == "api" and args[1].startswith(PULLS + "/"):
    number = int(args[1][len(PULLS) + 1:].split("/")[0])
    pr = next(p for p in read("GH_PRS") if p["number"] == number)
    page([{"filename": f["path"], **({"previous_filename": f["from"]} if "from" in f else {})}
          for f in pr["files"]] if "files" in pr else [{}], args[1])
elif args[:2] == ["run", "list"]:
    prefix = "GH_NODE_" if args[args.index("--workflow")+1] == "node24-compat.yml" else "GH_"
    print(json.dumps(read(prefix + ("MASTER" if args[args.index("--branch")+1] == "master" else "CURRENT"))))
elif args[:2] == ["run", "view"]: print(json.dumps(read("GH_JOBS")))
elif args[:4] == ["api", "-X", "POST", PULLS]:
    fields = dict(x.split("=", 1) for x in args[5::2])
    write("GH_PRS", [{"number": 7, "headRefName": fields["head"],
                       "baseRefName": fields["base"],
                       "isDraft": fields["draft"] == "true"}])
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
