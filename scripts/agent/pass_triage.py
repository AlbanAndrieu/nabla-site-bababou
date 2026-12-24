"""SHA-scoped single-item agent triage. Stdlib only, no merge or push."""

import argparse
import fcntl
import json
import os
import shlex
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from triage_support import (
    Refused,
    gateway_example,
    is_red,
    is_running,
    print_first_failed_job,
    print_node_gates,
    run,
    snapshot,
)

WAIT_LIMIT = 110.0
COMMAND_LIMIT = (
    3600.0  # Bound background commands; never terminate an active job on re-entry.
)
# Repository policy, source paths, priority and model caps live here, nowhere in prompts.
REPOS = {
    "nabla-site-bababou": {
        "github": "AlbanAndrieu/nabla-site-bababou",
        "gate": ["just", "p0"],
        "policy_gate": [
            sys.executable,
            "-m",
            "unittest",
            "discover",
            "-s",
            "unit-tests",
            "-p",
            "test_agent_*.py",
            "-v",
        ],
        "sources": [
            "AGENTS.md",
            "CLAUDE.md",
            "docs/roadmap.md",
            ".agents/skills/roadmap-local-first/SKILL.md",
        ],
        "priority": [
            "MASTER_RED",
            "MASTER_RUNNING",
            "MASTER_MISSING",
            "BASE_STALE",
            "PR_NOT_DRAFT",
            "PR_EXISTING",
            "PR_CREATE",
            "PR_RED",
            "PR_RUNNING",
            "POLICY_TESTS",
            "P0",
        ],
    },
}
POLICY_PATHS = (
    "AGENTS.md",
    "CLAUDE.md",
    ".codex/",
    ".opencode/",
    ".agents/skills/quality-follow-up/",
    ".agents/skills/roadmap-local-first/",
    "scripts/agent/pass_triage.py",
    "scripts/agent/triage_support.py",
    "unit-tests/test_agent_pass_triage.py",
    "unit-tests/test_agent_triage_pull_requests.py",
    "unit-tests/triage_fixture.py",
)


def checkout(directory):
    root = Path(run(["git", "rev-parse", "--show-toplevel"], directory)).resolve()
    if root.name not in REPOS:
        raise Refused("DEPOT_INCONNU")
    branch = run(["git", "branch", "--show-current"], root)
    if branch in ("master", "main", ""):
        raise Refused("BRANCHE_PROTEGEE_OU_DETACHEE")
    if run(["git", "status", "--porcelain=v1", "--untracked-files=all"], root):
        raise Refused("ARBRE_NON_COMMITTE")
    sha = run(["git", "rev-parse", "HEAD"], root)
    if len(sha) != 40 or any(c not in "0123456789abcdef" for c in sha):
        raise Refused("SHA_INVALIDE")
    try:
        origin = run(["git", "remote", "get-url", "origin"], root)
    except Refused as exc:
        raise Refused("ORIGIN_ABSENT") from exc
    if not origin:
        raise Refused("ORIGIN_ABSENT")
    gitdir = Path(run(["git", "rev-parse", "--absolute-git-dir"], root))
    home = gitdir / "agent-pass-triage" / sha
    home.mkdir(mode=0o700, parents=True, exist_ok=True)
    return {
        "root": root,
        "branch": branch,
        "sha": sha,
        "home": home,
        "repo": REPOS[root.name],
    }


def paths(ctx):
    d = ctx["home"]
    return d / "state.json", d / "result.json", d / "lock"


def save(path, data):
    """Atomic cache write. Unique temporary files survive concurrent/crashed writers."""
    fd, filename = tempfile.mkstemp(
        prefix=path.name + "-",
        suffix=".tmp",
        dir=path.parent,
    )
    temporary = Path(filename)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, sort_keys=True)
            f.write("\n")
            f.flush()
            os.fsync(f.fileno())
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def load(path):
    if not path.is_file():
        return None
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise Refused("CACHE_INVALIDE")
    return data


def pr_create_prefix(owner):
    """Fixed, worker-verified part: always a Draft, always onto master."""
    return [
        "gh",
        "api",
        "-X",
        "POST",
        f"repos/{owner}/pulls",
        "-F",
        "draft=true",
        "-f",
        "base=master",
    ]


def choose(ctx, facts, checks):
    """Owner priority table is executable: only the first eligible item wins."""
    owner = ctx["repo"]["github"]
    candidates = {}
    master = facts["master"]
    master_gates = master[:1] + facts.get("node_master", [])[:1]
    red_master = next((row for row in master_gates if is_red(row)), None)
    running_master = next((row for row in master_gates if is_running(row)), None)
    if red_master is not None:
        candidates["MASTER_RED"] = [
            "gh",
            "run",
            "view",
            str(red_master["databaseId"]),
            "--repo",
            owner,
            "--json",
            "jobs",
        ]
    elif running_master is not None:
        candidates["MASTER_RUNNING"] = [
            "gh",
            "run",
            "watch",
            str(running_master["databaseId"]),
            "--repo",
            owner,
            "--exit-status",
        ]
    if not master:
        candidates["MASTER_MISSING"] = [
            "gh",
            "run",
            "list",
            "--repo",
            owner,
            "--workflow",
            "ci.yml",
            "--branch",
            "master",
        ]
    if facts["behind"]:
        candidates["BASE_STALE"] = ["git", "fetch", "origin", "master"]
    pr = facts["pr"]
    if pr is None:
        compatible = facts["compatible"]
        if compatible is not None:
            candidates["PR_EXISTING"] = [
                "gh",
                "api",
                f"repos/{owner}/pulls/{compatible['number']}",
            ]
        elif facts["changed"]:
            # Branche identique à master : pas de PR vide (gh refuserait « No commits between »).
            # REST : `gh pr create` passe par GraphQL, refusé en session cloud.
            title, _, body = run(
                ["git", "log", "-1", "--format=%s%n%b"],
                ctx["root"],
            ).partition("\n")
            candidates["PR_CREATE"] = [
                *pr_create_prefix(owner),
                "-f",
                "head=" + ctx["branch"],
                "-f",
                "title=" + title,
                "-f",
                "body=" + body.strip(),
            ]
    elif not pr.get("isDraft"):
        candidates["PR_NOT_DRAFT"] = [
            "gh",
            "pr",
            "ready",
            "--undo",
            str(pr["number"]),
            "--repo",
            owner,
        ]
    current = [
        row
        for row in facts["current"][:1] + facts.get("node_current", [])[:1]
        if row.get("headSha") == ctx["sha"]
    ]
    red_current = next((row for row in current if is_red(row)), None)
    running_current = next((row for row in current if is_running(row)), None)
    if red_current is not None:
        candidates["PR_RED"] = [
            "gh",
            "run",
            "view",
            str(red_current["databaseId"]),
            "--repo",
            owner,
            "--json",
            "jobs",
        ]
    elif running_current is not None:
        candidates["PR_RUNNING"] = [
            "gh",
            "run",
            "watch",
            str(running_current["databaseId"]),
            "--repo",
            owner,
            "--exit-status",
        ]
    if (
        any(
            p == prefix or p.startswith(prefix)
            for p in facts["changed"]
            for prefix in POLICY_PATHS
        )
        and checks.get("POLICY_TESTS") != "PASS"
    ):
        candidates["POLICY_TESTS"] = ctx["repo"]["policy_gate"]
    if checks.get("P0") != "PASS":
        candidates["P0"] = ctx["repo"]["gate"]
    for item in ctx["repo"]["priority"]:
        if item in candidates:
            return item, candidates[item]
    return "REPORT", []


def refresh(ctx, *, advance=False):
    state_path, result_path, lock_path = paths(ctx)
    with lock_path.open("a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        state = load(state_path) or {}
        result = load(result_path)
        if result and state.get("item") == result.get("item"):
            state.setdefault("checks", {})[result["item"]] = (
                "PASS" if result.get("returncode") == 0 else "FAIL"
            )
        if state.get("status") == "RUNNING" and (result is None or not advance):
            return state
        facts = snapshot(ctx)
        item, command = choose(ctx, facts, state.get("checks", {}))
        if state.get("item") != item or state.get("command") != command:
            # A new run can have the same item (e.g. MASTER_RED) but a different ID.
            if state.get("item") == item:
                state.get("checks", {}).pop(item, None)
            if result_path.exists():
                result_path.unlink()
            state = {
                "sha": ctx["sha"],
                "item": item,
                "command": command,
                "checks": state.get("checks", {}),
                "status": "PENDING",
            }
        state["facts"] = {
            key: facts[key]
            for key in (
                "pr",
                "compatible",
                "count",
                "master",
                "current",
                "node_master",
                "node_current",
                "behind",
            )
        }
        save(state_path, state)
        return state


def show(ctx, state):
    print("HEAD=" + ctx["sha"])
    print("SOURCES=" + ",".join(ctx["repo"]["sources"]))
    print("ITEM=" + state["item"])
    print("STATUT=" + state.get("status", "PENDING"))
    if state.get("command"):
        print(
            "COMMANDE=cd "
            + shlex.quote(str(ctx["root"]))
            + " && "
            + shlex.join(state["command"]),
        )
    else:
        print("COMMANDE=aucune")


LONG = (
    "POLICY_TESTS",
    "P0",
    "PR_CREATE",
    "PR_NOT_DRAFT",
    "MASTER_RUNNING",
    "PR_RUNNING",
)
STOP = (
    "MASTER_RED",
    "PR_RED",
    "BASE_STALE",
    "MASTER_MISSING",
    "PR_EXISTING",
)


def _worker(ctx, state_path, result_path):
    state = load(state_path)
    if not state or state.get("sha") != ctx["sha"] or state.get("item") not in LONG:
        raise Refused("CACHE_INVALIDE")
    item, command = state["item"], state["command"]
    prefixes = {
        "POLICY_TESTS": ctx["repo"]["policy_gate"],
        "P0": ctx["repo"]["gate"],
        "PR_CREATE": pr_create_prefix(ctx["repo"]["github"]),
        "PR_NOT_DRAFT": ["gh", "pr", "ready", "--undo"],
        "MASTER_RUNNING": ["gh", "run", "watch"],
        "PR_RUNNING": ["gh", "run", "watch"],
    }
    prefix = prefixes[item]
    if command[: len(prefix)] != prefix:
        raise Refused("COMMANDE_NON_AUTORISEE")
    fd = os.open(
        ctx["home"] / "command.log",
        os.O_CREAT | os.O_TRUNC | os.O_WRONLY,
        0o600,
    )
    with os.fdopen(fd, "wb") as stream:
        try:
            code = subprocess.run(
                command,
                cwd=ctx["root"],
                stdin=subprocess.DEVNULL,
                stdout=stream,
                stderr=subprocess.STDOUT,
                timeout=COMMAND_LIMIT,
                check=False,
            ).returncode
        except subprocess.TimeoutExpired:
            code = 124
        except OSError:
            code = 127
    save(result_path, {"sha": ctx["sha"], "item": item, "returncode": code})


def worker_alive(pid):
    if type(pid) is not int or pid <= 0:
        return False
    try:
        os.kill(pid, 0)
    except (OSError, ValueError):
        return False
    # Linux processes in zombie state no longer execute their worker.
    stat = Path("/proc") / str(pid) / "stat"
    if stat.is_file():
        try:
            if stat.read_text(encoding="ascii").split(") ", 1)[1][:1] == "Z":
                return False
        except (OSError, IndexError):
            return False
    return True


def check(ctx, state, seconds):
    state_path, result_path, lock_path = paths(ctx)
    item = state["item"]
    if item == "REPORT":
        print("READY_FOR_REPORT: verdict uniquement par la sous-commande report")
        return 0
    if item in STOP:
        if item == "PR_EXISTING":
            print("REUSE_PR_REQUIRED: reprendre la PR existante avant toute création")
        else:
            print("NEEDS_FIX: traiter ce seul ITEM; une CI rouge n'est jamais un PASS")
        show(ctx, state)
        if item in ("MASTER_RED", "PR_RED"):
            print_first_failed_job(ctx, state)
        return 2
    if item not in LONG:
        raise Refused("ITEM_NON_AUTORISE")
    with lock_path.open("a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        latest = load(state_path)
        result = load(result_path)
        if result is None and latest["status"] != "RUNNING":
            latest["status"] = "RUNNING"
            save(state_path, latest)
            process = subprocess.Popen(
                [
                    sys.executable,
                    str(Path(__file__).resolve()),
                    "_worker",
                    "--root",
                    str(ctx["root"]),
                ],
                cwd=ctx["root"],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                start_new_session=True,
            )
            latest["pid"] = process.pid
            save(state_path, latest)
    until = time.monotonic() + seconds
    while True:
        result = load(result_path)
        if result is None and not worker_alive(latest.get("pid")):
            print(
                "FAILED: WORKER_TERMINATED_WITHOUT_RESULT ; aucune nouvelle exécution automatique",
            )
            return 2
        if result and result.get("item") == item:
            if result.get("returncode") == 0:
                print("PASS: " + item + " HEAD=" + ctx["sha"])
                return 0
            print("FAILED: " + item + " ; réparer le test, pas seulement le rapport")
            return 2
        if time.monotonic() >= until:
            print("EN_COURS : relance exactement la même commande")
            show(ctx, latest)
            return 0
        time.sleep(min(0.10, max(0, until - time.monotonic())))


def report(ctx):
    state_path, result_path, _ = paths(ctx)
    state = load(state_path)
    if not state or state.get("sha") != ctx["sha"]:
        raise Refused("PREUVE_ABSENTE")
    result = load(result_path)
    tests = dict(state.get("checks", {}))
    if result and result.get("item") in ("POLICY_TESTS", "P0"):
        tests[result["item"]] = "PASS" if result.get("returncode") == 0 else "FAIL"
    # Live CI status can change without a Git commit; never reuse stale CI evidence.
    facts = snapshot(ctx)
    if facts.get("pr"):
        # Refus de création avant le push : périmé dès que la PR existe.
        tests.pop("PR_CREATE", None)
    master, current = facts.get("master", []), facts.get("current", [])
    # PR workflows from an older head are not evidence about this checkout.
    current_exact = [x for x in current[:1] if x.get("headSha") == ctx["sha"]]
    node_master = facts.get("node_master", [])[:1]
    node_exact = [
        row
        for row in facts.get("node_current", [])[:1]
        if row.get("headSha") == ctx["sha"]
    ]
    gates = master[:1] + current_exact + node_master + node_exact
    red = any(is_red(x) for x in gates) or "FAIL" in tests.values()
    running = any(is_running(x) for x in gates)
    node_unverified = any(
        x.get("conclusion") != "success" for x in node_master + node_exact
    )
    ci_verified = not running and not node_unverified
    ci_ok = (
        bool(current_exact)
        and current_exact[0].get("conclusion") == "success"
        and current_exact[0].get("status") == "completed"
    )
    tested = tests.get("POLICY_TESTS") == "PASS" or tests.get("P0") == "PASS"
    local_fail = "FAIL" in tests.values()
    coded = bool(facts.get("changed"))
    master_ok = (
        bool(master)
        and master[0].get("status") == "completed"
        and master[0].get("conclusion") == "success"
    )
    icon = (
        "❌" if red else "✅" if tested and ci_ok and master_ok and ci_verified else "⚠️"
    )
    two_green = len(master) >= 2 and all(
        x.get("conclusion") == "success" and x.get("status") == "completed"
        for x in master
    )
    silence = (
        state.get("item") == "REPORT"
        and two_green
        and facts.get("count") == 0
        and not red
        and ci_verified
        and not current_exact
        and not node_exact
        and tested
        and not facts.get("changed")
    )
    print("ICONE=" + icon)
    print("SILENCE=" + ("AUTORISE" if silence else "INTERDIT"))
    print("HEAD=" + ctx["sha"])
    print("ITEM=" + state["item"])
    print("CODED=" + ("CODED" if coded else "NOT_RUN"))
    print("TESTED=" + ("FAIL" if local_fail else "TESTED" if tested else "NOT_RUN"))
    print("DEPLOYED=NOT_RUN")
    print("ACCEPTED=NOT_RUN")
    print(
        "CI="
        + (
            "FAIL"
            if red
            else "PASS"
            if ci_ok and master_ok and ci_verified
            else "NOT_RUN"
        ),
    )
    print_node_gates(node_master, node_exact)
    print("ACTION=traiter l'ITEM imposé ; PR Draft ; jamais de merge")
    return 2 if red else 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "action",
        choices=("start", "check", "report", "gateway-example", "_worker"),
    )
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--wait", type=float, default=WAIT_LIMIT)
    args = parser.parse_args()
    if args.action == "gateway-example":
        gateway_example()
        return 0
    if not 0 <= args.wait <= WAIT_LIMIT:
        raise Refused("WAIT_HORS_BORNE")
    ctx = checkout(args.root)
    state_path, result_path, _ = paths(ctx)
    if args.action == "_worker":
        _worker(ctx, state_path, result_path)
        return 0
    if args.action == "report":
        return report(ctx)
    state = refresh(ctx, advance=args.action == "start")
    if args.action == "start":
        show(ctx, state)
        return 0
    return check(ctx, state, args.wait)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Refused as exc:
        print("PASS_TRIAGE_REFUSED: " + str(exc), file=sys.stderr)
        sys.exit(2)
