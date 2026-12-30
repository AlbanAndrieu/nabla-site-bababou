"""Appels GitHub, triage des jobs et exemple LiteLLM de pass_triage."""

import json
import shlex
import shutil
import subprocess

MODEL_CAPS = {"gpt-5.3-codex": 2.0, "claude": 3.0, "gpt-4.1": 0.5}


MODEL_REASONING = {"gpt-5.3-codex": True, "claude": True, "gpt-4.1": False}


FALLBACKS = ["gpt-5.3-codex", "claude", "gpt-4.1"]


REST_PAGE = 100
REST_MAX_PAGES = 30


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
        # Programme et sous-commande seulement : ni arguments, ni sortie.
        raise Refused("COMMANDE_ECHOUEE: " + " ".join(argv[:2]))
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


def rest_list(ctx, path, query=""):
    """Every page of a REST collection; an incomplete inventory is refused."""
    rows = []
    for page in range(1, REST_MAX_PAGES + 1):
        batch = gh(ctx, "api", f"{path}?{query}per_page={REST_PAGE}&page={page}")
        if not isinstance(batch, list) or not all(isinstance(x, dict) for x in batch):
            raise Refused("GH_SCHEMA_INVALIDE")
        rows += batch
        if len(batch) < REST_PAGE:
            return rows
    raise Refused("GH_INVENTAIRE_INCOMPLET")


def open_prs(ctx):
    """REST rather than `gh pr list`: GraphQL is refused in cloud sessions."""
    owner = ctx["repo"]["github"]
    try:
        return [
            {
                "number": pr["number"],
                # A fork may reuse our branch name; it is never our own PR.
                "headRefName": pr["head"]["ref"]
                if (pr["head"]["repo"] or {}).get("full_name") == owner
                else None,
                "baseRefName": pr["base"]["ref"],
                "isDraft": pr["draft"],
            }
            for pr in rest_list(ctx, f"repos/{owner}/pulls", "state=open&")
        ]
    except (KeyError, TypeError, AttributeError) as exc:
        raise Refused("GH_SCHEMA_INVALIDE") from exc


def pr_paths(ctx, number):
    owner = ctx["repo"]["github"]
    rows = rest_list(ctx, f"repos/{owner}/pulls/{number}/files")
    if not all(isinstance(row.get("filename"), str) for row in rows):
        raise Refused("PR_FILES_NON_VERIFIES")
    # A rename also touches the path it leaves.
    return {
        row[key]
        for row in rows
        for key in ("filename", "previous_filename")
        if row.get(key)
    }


def workflow_runs(ctx, workflow, branch, limit):
    owner = ctx["repo"]["github"]
    rows = gh(
        ctx,
        "run",
        "list",
        "--repo",
        owner,
        "--workflow",
        workflow,
        "--branch",
        branch,
        "--limit",
        str(limit),
        "--json",
        "databaseId,status,conclusion,headSha",
    )
    if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
        raise Refused("GH_SCHEMA_INVALIDE")
    return rows[:limit]


def verify_node_pr_job(ctx, rows):
    """A Draft workflow may conclude success even though its only job skipped."""
    if not rows or rows[0].get("headSha") != ctx["sha"]:
        return rows
    row = rows[0]
    if row.get("status") != "completed" or row.get("conclusion") != "success":
        return rows
    data = gh(
        ctx,
        "run",
        "view",
        str(row["databaseId"]),
        "--repo",
        ctx["repo"]["github"],
        "--json",
        "jobs",
    )
    jobs = data.get("jobs") if isinstance(data, dict) else None
    if not isinstance(jobs, list):
        raise Refused("GH_JOBS_INVALIDE")
    gate = next(
        (
            job
            for job in jobs
            if isinstance(job, dict) and job.get("name") == "minimum-runtime"
        ),
        None,
    )
    if gate is None or gate.get("conclusion") != "success":
        return [{**row, "conclusion": "skipped"}]
    return rows


def snapshot(ctx):
    prs = open_prs(ctx)
    master = workflow_runs(ctx, "ci.yml", "master", 2)
    current = workflow_runs(ctx, "ci.yml", ctx["branch"], 1)
    # This gate has its own path filters; the latest relevant master run is
    # independent of Quality, and an older PR run is not evidence for HEAD.
    node_master = workflow_runs(ctx, "node24-compat.yml", "master", 1)
    node_current = verify_node_pr_job(
        ctx,
        workflow_runs(ctx, "node24-compat.yml", ctx["branch"], 1),
    )
    own = [
        p
        for p in prs
        if p["headRefName"] == ctx["branch"] and p["baseRefName"] == "master"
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
            "--no-renames",
            "-z",
            "refs/remotes/origin/master...HEAD",
        ],
        ctx["root"],
    ).split("\0")
    # Le NUL conserve les noms exacts ; sans détection des renommages,
    # l'ancien chemin est aussi comparé aux fichiers des PR ouvertes.
    changed = [path for path in changed if path]
    overlapping = []
    if not own and changed:
        targets = set(changed)
        for candidate in prs:
            if candidate["baseRefName"] != "master":
                continue
            if targets & pr_paths(ctx, candidate["number"]):
                overlapping.append(candidate)
    if len(overlapping) > 1:
        raise Refused("PR_COMPATIBLE_AMBIGUE")
    return {
        "pr": own[0] if own else None,
        "compatible": overlapping[0] if overlapping else None,
        "count": len(prs),
        "master": master[:2],
        "current": current[:1],
        "node_master": node_master,
        "node_current": node_current,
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


def print_node_gates(node_master, node_exact):
    for label, rows in (("NODE24_MASTER", node_master), ("NODE24_PR", node_exact)):
        status = "NOT_RUN"
        if rows:
            if is_red(rows[0]):
                status = "FAIL"
            elif is_running(rows[0]):
                status = "IN_PROGRESS"
            elif (
                rows[0].get("status") == "completed"
                and rows[0].get("conclusion") == "success"
            ):
                status = "PASS"
        print(label + "=" + status)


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
