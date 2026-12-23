"""Appels GitHub, triage des jobs et exemple LiteLLM de pass_triage."""

import json
import shlex
import shutil
import subprocess

MODEL_CAPS = {"gpt-5.3-codex": 2.0, "claude": 3.0, "gpt-4.1": 0.5}


MODEL_REASONING = {"gpt-5.3-codex": True, "claude": True, "gpt-4.1": False}


FALLBACKS = ["gpt-5.3-codex", "claude", "gpt-4.1"]


class Refused(Exception):
    pass


def run(argv, cwd, *, timeout=25):
    try:
        p = subprocess.run(
            argv,
            cwd=cwd,
            text=True,
            capture_output=True,
            timeout=timeout,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise Refused("COMMANDE_INDISPONIBLE") from exc
    if p.returncode:
        raise Refused("COMMANDE_ECHOUEE")
    return p.stdout.strip()


def gh(ctx, *args):
    if not shutil.which("gh"):
        raise Refused("GH_INDISPONIBLE")
    try:
        data = json.loads(run(["gh", *args], ctx["root"]))
    except (json.JSONDecodeError, TypeError) as exc:
        raise Refused("GH_JSON_INVALIDE") from exc
    if not isinstance(data, (dict, list)):
        raise Refused("GH_JSON_INVALIDE")
    return data


def snapshot(ctx):
    owner = ctx["repo"]["github"]
    prs = gh(
        ctx,
        "pr",
        "list",
        "--repo",
        owner,
        "--state",
        "open",
        "--limit",
        "50",
        "--json",
        "number,headRefName,baseRefName,isDraft,files",
    )
    master = gh(
        ctx,
        "run",
        "list",
        "--repo",
        owner,
        "--workflow",
        "ci.yml",
        "--branch",
        "master",
        "--limit",
        "2",
        "--json",
        "databaseId,status,conclusion,headSha",
    )
    current = gh(
        ctx,
        "run",
        "list",
        "--repo",
        owner,
        "--workflow",
        "ci.yml",
        "--branch",
        ctx["branch"],
        "--limit",
        "1",
        "--json",
        "databaseId,status,conclusion,headSha",
    )
    if not all(isinstance(v, list) for v in (prs, master, current)):
        raise Refused("GH_SCHEMA_INVALIDE")
    own = [
        p
        for p in prs
        if isinstance(p, dict)
        and p.get("headRefName") == ctx["branch"]
        and p.get("baseRefName") == "master"
    ]
    if len(own) > 1:
        raise Refused("PR_AMBIGUE")
    behind = run(
        [
            "git",
            "rev-list",
            "--count",
            "HEAD..refs/remotes/origin/master",
        ],
        ctx["root"],
    )
    if not behind.isdecimal():
        raise Refused("BASE_INVALIDE")
    changed = run(
        [
            "git",
            "diff",
            "--name-only",
            "refs/remotes/origin/master...HEAD",
        ],
        ctx["root"],
    ).splitlines()
    overlapping = []
    if not own and changed:
        targets = set(changed)
        for candidate in prs:
            if (
                not isinstance(candidate, dict)
                or candidate.get("baseRefName") != "master"
            ):
                continue
            files = candidate.get("files")
            if not isinstance(files, list):
                raise Refused("PR_FILES_NON_VERIFIES")
            if any(
                isinstance(file, dict) and file.get("path") in targets for file in files
            ):
                overlapping.append(candidate)
    if len(overlapping) > 1:
        raise Refused("PR_COMPATIBLE_AMBIGUE")
    return {
        "pr": own[0] if own else None,
        "compatible": overlapping[0] if overlapping else None,
        "count": len(prs),
        "master": master[:2],
        "current": current[:1],
        "behind": int(behind),
        "changed": changed,
    }


def is_red(item):
    return item.get("status") == "completed" and item.get("conclusion") not in (
        "success",
        "neutral",
        "skipped",
    )


def is_running(item):
    return item.get("status") in (
        "queued",
        "in_progress",
        "pending",
        "requested",
        "waiting",
    )


def print_first_failed_job(ctx, state):
    """Structured GitHub triage: no raw log bodies or accidental PASS."""
    args = state.get("command", [])
    if args[:3] != ["gh", "run", "view"]:
        raise Refused("RUN_VIEW_INVALIDE")
    data = gh(ctx, *args[1:])
    if not isinstance(data, dict) or not isinstance(data.get("jobs"), list):
        raise Refused("GH_JOBS_INVALIDE")
    failures = [
        job
        for job in data["jobs"]
        if isinstance(job, dict) and job.get("conclusion") == "failure"
    ]
    if not failures:
        print("PREUVE=aucun job échoué identifiable ; examiner la conclusion du run")
        return
    first = failures[0]
    job_id = first.get("databaseId")
    if type(job_id) is int and job_id > 0:
        print("JOB_ID=" + str(job_id))
        print(
            "COMMANDE_LOG=cd "
            + shlex.quote(str(ctx["root"]))
            + " && gh run view --repo "
            + shlex.quote(ctx["repo"]["github"])
            + " --job "
            + str(job_id)
            + " --log-failed",
        )
    steps = first.get("steps")
    if isinstance(steps, list):
        step = next(
            (
                x
                for x in steps
                if isinstance(x, dict) and x.get("conclusion") == "failure"
            ),
            None,
        )
        if step is not None:
            # No free-form step names or log payloads in the public report.
            index = step.get("number")
            if type(index) is int and index > 0:
                print("FIRST_FAILED_STEP=" + str(index))
    else:
        print("STEPS=NOT_RUN")


def gateway_example():
    print("# EXEMPLE_NON_DEPLOYE, aucun secret ni provider réel confirmé")
    print("litellm_settings:\n  drop_params: true")
    print(
        "router_settings:\n  fallbacks:\n    - gpt-5.3-codex: [claude, gpt-4.1]\n"
        "    - claude: [gpt-4.1]",
    )
    print("model_list:")
    for name in FALLBACKS:
        env = "MODEL_PROVIDER_ID_" + name.upper().replace("-", "_").replace(".", "_")
        print("  - model_name: " + name)
        print("    model_info:")
        print(
            "      supports_reasoning: "
            + ("true" if MODEL_REASONING[name] else "false"),
        )
        print("    litellm_params:")
        print("      model: $" + "{" + env + "}")
        if name == "gpt-5.3-codex":
            print("      reasoning_effort: medium")
        else:
            print("      drop_params: true")
    # LiteLLM per-model caps are NOT enforced without an explicit time_period.
    per_model = {
        name: {"budget_limit": cap, "time_period": "1d"}
        for name, cap in MODEL_CAPS.items()
    }
    key_payload = {
        "models": FALLBACKS,
        "model_max_budget": per_model,
        "max_budget": sum(MODEL_CAPS.values()),
        "budget_duration": "1d",
    }
    print("# Virtual key payload example for /key/generate (review before using):")
    print("# " + json.dumps(key_payload, sort_keys=True))
    print("# Each per-model limit requires budget_limit AND time_period.")
    print("# Apply only through an approved private LiteLLM operator, never in CI.")
