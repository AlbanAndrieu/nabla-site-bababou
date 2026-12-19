#!/usr/bin/env python3
"""BB-10 : banc qui départage les modèles de code via LiteLLM (clé bababou-bb10).

Chaque tâche a des cas limites et des tests cachés : le modèle écrit la fonction,
le score est la part d'asserts cachés réussis (bac à sable : sous-processus isolé,
délai court). Cache LiteLLM désactivé pour mesurer chaque appel. Prompts
synthétiques, sans donnée familiale ni juridique.

  python3 scripts/agent/model_bench.py --self-check        # hors ligne : références = 100 %
  LITELLM_API_KEY=... python3 scripts/agent/model_bench.py --models gpt-4.1 coder-small bonsai
"""

from __future__ import annotations

import argparse
import http.client
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

BASE = os.environ.get("LITELLM_BASE_URL", "http://172.17.0.24:4000")
# Une réponse servie par fallback LiteLLM dépasse la limite de 100 en-têtes de http.client.
http.client._MAXHEADERS = 1000

# (nom, énoncé, solution de référence, tests cachés : un assert par ligne)
TASKS = [
    (
        "slugify",
        (
            "def slugify(title: str) -> str: lowercase; transliterate accents and Nordic letters "
            "(é->e, ü->u, ß->ss, ø->o, å->a, æ->ae); collapse every run of other non [a-z0-9] chars "
            "into one '-'; strip leading/trailing '-'; empty result -> 'n-a'."
        ),
        """
import unicodedata
def slugify(title):
    t = title.lower()
    for a, b in (("ß", "ss"), ("ø", "o"), ("æ", "ae"), ("å", "a")):
        t = t.replace(a, b)
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode()
    import re
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-")
    return t or "n-a"
""",
        [
            "slugify('Père Noël') == 'pere-noel'",
            "slugify('Straße') == 'strasse'",
            "slugify('Tromsø Ålesund') == 'tromso-alesund'",
            "slugify('Æble---  pie!') == 'aeble-pie'",
            "slugify('***') == 'n-a'",
            "slugify('  A  ') == 'a'",
        ],
    ),
    (
        "iso_week",
        (
            "def iso_week(d: str) -> str: given 'YYYY-MM-DD' return the ISO 8601 week as 'YYYY-Www' "
            "(ISO week-numbering year, zero-padded week)."
        ),
        """
import datetime
def iso_week(d):
    y, w, _ = datetime.date.fromisoformat(d).isocalendar()
    return f"{y}-W{w:02d}"
""",
        [
            "iso_week('2026-12-19') == '2026-W51'",
            "iso_week('2027-01-01') == '2026-W53'",
            "iso_week('2024-12-30') == '2025-W01'",
            "iso_week('2021-01-03') == '2020-W53'",
            "iso_week('2026-01-05') == '2026-W02'",
        ],
    ),
    (
        "csp_merge",
        (
            "def csp_merge(base: str, extra: dict[str, list[str]]) -> str: base is a CSP header "
            "'dir a b; dir2 c'. Append each extra source to its directive keeping order and without "
            "duplicates; add missing directives at the end in the dict's order; output joined by '; '. "
            "Ignore empty segments and surrounding whitespace."
        ),
        """
def csp_merge(base, extra):
    out = {}
    for seg in base.split(";"):
        parts = seg.split()
        if parts:
            out.setdefault(parts[0], [])
            for p in parts[1:]:
                if p not in out[parts[0]]:
                    out[parts[0]].append(p)
    for k, vals in extra.items():
        out.setdefault(k, [])
        for v in vals:
            if v not in out[k]:
                out[k].append(v)
    return "; ".join(" ".join([k, *v]) for k, v in out.items())
""",
        [
            "csp_merge(\"default-src 'self'\", {}) == \"default-src 'self'\"",
            "csp_merge(\"script-src 'self'; img-src data:\", {'script-src': ['https://a']}) == \"script-src 'self' https://a; img-src data:\"",
            "csp_merge(\"script-src 'self'\", {'script-src': [\"'self'\"]}) == \"script-src 'self'\"",
            "csp_merge(' ; style-src a ;; ', {'font-src': ['b']}) == 'style-src a; font-src b'",
            "csp_merge('a x', {'b': ['y'], 'a': ['z']}) == 'a x z; b y'",
        ],
    ),
    (
        "merge_ranges",
        (
            "def merge_ranges(r: list[tuple[int, int]]) -> list[tuple[int, int]]: merge closed integer "
            "intervals (a<=b) that overlap OR touch (b+1 == next a); return sorted; ignore invalid a>b."
        ),
        """
def merge_ranges(r):
    out = []
    for a, b in sorted(x for x in r if x[0] <= x[1]):
        if out and a <= out[-1][1] + 1:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out
""",
        [
            "merge_ranges([]) == []",
            "merge_ranges([(5, 6), (1, 2), (3, 4)]) == [(1, 6)]",
            "merge_ranges([(1, 10), (2, 3)]) == [(1, 10)]",
            "merge_ranges([(1, 2), (4, 5)]) == [(1, 2), (4, 5)]",
            "merge_ranges([(3, 1), (7, 7)]) == [(7, 7)]",
        ],
    ),
    (
        "semver_cmp",
        (
            "def semver_cmp(a: str, b: str) -> int: compare SemVer 2.0.0 versions, return -1/0/1. "
            "Ignore build metadata (+...). Pre-release has lower precedence; numeric identifiers compare "
            "numerically and rank below alphanumeric ones; a longer pre-release wins when the prefix is equal."
        ),
        """
def semver_cmp(a, b):
    def parse(v):
        v = v.split("+")[0]
        core, _, pre = v.partition("-")
        return [int(x) for x in core.split(".")], (pre.split(".") if pre else [])
    (ca, pa), (cb, pb) = parse(a), parse(b)
    if ca != cb:
        return -1 if ca < cb else 1
    if pa == pb:
        return 0
    if not pa:
        return 1
    if not pb:
        return -1
    for x, y in zip(pa, pb):
        if x == y:
            continue
        if x.isdigit() and y.isdigit():
            return -1 if int(x) < int(y) else 1
        if x.isdigit() != y.isdigit():
            return -1 if x.isdigit() else 1
        return -1 if x < y else 1
    return -1 if len(pa) < len(pb) else 1
""",
        [
            "semver_cmp('1.0.0', '1.0.0+build') == 0",
            "semver_cmp('1.0.0-alpha', '1.0.0') == -1",
            "semver_cmp('1.0.0-alpha.1', '1.0.0-alpha.beta') == -1",
            "semver_cmp('1.0.0-beta.11', '1.0.0-beta.2') == 1",
            "semver_cmp('1.0.0-alpha', '1.0.0-alpha.1') == -1",
            "semver_cmp('1.10.0', '1.9.9') == 1",
        ],
    ),
    (
        "parse_duration",
        (
            "def parse_duration(s: str) -> int: parse '1h30m', '45s', '2d', '1h 5s' (spaces allowed, units "
            "d,h,m,s each at most once, in that order) into seconds; raise ValueError on anything else "
            "including '' and '10'."
        ),
        """
import re
def parse_duration(s):
    m = re.fullmatch(r"\\s*(?:(\\d+)d)?\\s*(?:(\\d+)h)?\\s*(?:(\\d+)m)?\\s*(?:(\\d+)s)?\\s*", s)
    if not m or not any(m.groups()):
        raise ValueError(s)
    d, h, mi, se = (int(x or 0) for x in m.groups())
    return ((d * 24 + h) * 60 + mi) * 60 + se
""",
        [
            "parse_duration('1h30m') == 5400",
            "parse_duration('45s') == 45",
            "parse_duration('2d') == 172800",
            "parse_duration('1h 5s') == 3605",
            "_raises('')",
            "_raises('10')",
            "_raises('5m1h')",
            "_raises('1x')",
        ],
    ),
    (
        "pick_locale",
        (
            "def pick_locale(header: str, supported: list[str], default: str) -> str: RFC 9110 "
            "Accept-Language negotiation. Entries are separated by ',', optional ';q=' weight (default 1, "
            "q=0 means not acceptable, malformed q -> skip entry). Compare case-insensitively. A range "
            "matches a supported tag if equal or if the range is a prefix followed by '-' (e.g. 'de' "
            "matches 'de-AT'; 'de-AT' does NOT match 'de') and 'nb' or 'nn' match 'no'. '*' matches any "
            "supported tag not explicitly listed with q=0. Highest q wins; ties keep header order, then "
            "the supported list order. Return the supported tag as written in supported, else default."
        ),
        """
def pick_locale(header, supported, default):
    entries = []
    for i, part in enumerate(header.split(",")):
        bits = [b.strip() for b in part.split(";")]
        rng = bits[0].lower()
        if not rng:
            continue
        q = 1.0
        bad = False
        for b in bits[1:]:
            if b.lower().startswith("q="):
                try:
                    q = float(b[2:])
                except ValueError:
                    bad = True
                if not 0 <= q <= 1:
                    bad = True
        if not bad:
            entries.append((q, i, rng))
    refused = {r for q, _, r in entries if q == 0}
    def match(rng, tag):
        t = tag.lower()
        if rng in ("nb", "nn"):
            rng = "no"
        return t == rng or t.startswith(rng + "-")
    best = None
    for q, i, rng in entries:
        if q == 0:
            continue
        for j, tag in enumerate(supported):
            if rng == "*":
                if any(match(r, tag) for r in refused):
                    continue
            elif not match(rng, tag):
                continue
            key = (-q, i, j)
            if best is None or key < best[0]:
                best = (key, tag)
    return best[1] if best else default
""",
        [
            "pick_locale('de-AT,de;q=0.9,en;q=0.8', ['fr', 'en', 'de', 'no'], 'fr') == 'de'",
            "pick_locale('de-AT', ['fr', 'de'], 'fr') == 'fr'",
            "pick_locale('nb-NO,nb;q=0.9', ['fr', 'no'], 'fr') == 'no'",
            "pick_locale('nb;q=0.9,en;q=0.5', ['fr', 'en', 'no'], 'fr') == 'no'",
            "pick_locale('*;q=0.5,fr;q=0', ['fr', 'en'], 'de') == 'en'",
            "pick_locale('EN;q=0.7,de;q=0.7', ['de', 'en'], 'fr') == 'en'",
            "pick_locale('en;q=abc,de', ['en', 'de'], 'fr') == 'de'",
            "pick_locale('', ['en'], 'fr') == 'fr'",
        ],
    ),
    (
        "topo_order",
        (
            "def topo_order(deps: dict[str, list[str]]) -> list[str]: deps maps a node to the nodes it "
            "depends on (they must come first). Nodes appearing only as dependencies are included. Return a "
            "topological order where, among nodes ready at the same time, the lexicographically smallest "
            "comes first. Raise ValueError if there is a cycle (including self-dependency)."
        ),
        """
import heapq
def topo_order(deps):
    nodes = set(deps) | {d for ds in deps.values() for d in ds}
    indeg = {n: 0 for n in nodes}
    users = {n: [] for n in nodes}
    for n, ds in deps.items():
        for d in set(ds):
            indeg[n] += 1
            users[d].append(n)
    ready = [n for n in nodes if indeg[n] == 0]
    heapq.heapify(ready)
    out = []
    while ready:
        n = heapq.heappop(ready)
        out.append(n)
        for u in users[n]:
            indeg[u] -= 1
            if indeg[u] == 0:
                heapq.heappush(ready, u)
    if len(out) != len(nodes):
        raise ValueError("cycle")
    return out
""",
        [
            "topo_order({}) == []",
            "topo_order({'b': ['a'], 'c': ['a']}) == ['a', 'b', 'c']",
            "topo_order({'a': ['z'], 'b': []}) == ['b', 'z', 'a']",
            "topo_order({'x': ['y', 'y']}) == ['y', 'x']",
            "_raises_topo({'a': ['b'], 'b': ['a']})",
            "_raises_topo({'a': ['a']})",
        ],
    ),
]

PRELUDE = """
def _raises_topo(v):
    try:
        topo_order(v)
    except ValueError:
        return True
    return False

def _raises(v):
    try:
        parse_duration(v)
    except ValueError:
        return True
    return False
"""


def score(code: str, tests: list[str]) -> tuple[int, int]:
    """Exécute le code puis chaque assert caché séparément ; renvoie (réussis, total)."""
    harness = code + "\n" + PRELUDE + "\nimport json\nok = 0\n"
    for t in tests:
        harness += f"try:\n    assert {t}\n    ok += 1\nexcept Exception:\n    pass\n"
    harness += "print(json.dumps(ok))\n"
    try:
        res = subprocess.run(
            [sys.executable, "-I", "-c", harness],
            check=False,
            capture_output=True,
            text=True,
            timeout=10,
        )
        return (
            int(res.stdout.strip().splitlines()[-1]) if res.returncode == 0 else 0
        ), len(tests)
    except (subprocess.TimeoutExpired, ValueError, IndexError):
        return 0, len(tests)


def extract(answer: str) -> str:
    blocks = re.findall(r"```(?:python)?\n(.*?)```", answer, re.DOTALL)
    return blocks[0] if blocks else answer


def ask(model: str, spec: str, key: str, nonce: str = "") -> tuple[str, dict]:
    body = {
        "model": model,
        "temperature": 0.2,
        "max_tokens": 900,
        "cache": {"no-cache": True},
        "messages": [
            {
                "role": "user",
                "content": f"Write this Python 3 function, standard library only. {spec} "
                "Answer with one python code block containing only the implementation."
                # Le cache LiteLLM ignore `no-cache` : un nonce rend chaque appel unique.
                f" (run {nonce})",
            },
        ],
    }
    req = urllib.request.Request(
        BASE + "/v1/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
    )
    start = time.monotonic()
    with urllib.request.urlopen(req, timeout=240) as resp:
        data = json.load(resp)
        meta = {
            "served": data.get("model"),
            "s": round(time.monotonic() - start, 1),
            "usd": float(resp.headers.get("x-litellm-response-cost") or 0),
            "tok": (data.get("usage") or {}).get("total_tokens"),
        }
    return data["choices"][0]["message"]["content"], meta


def ask_retry(model: str, spec: str, key: str, run: int) -> tuple[str, dict]:
    """Relance sur 429 (fenêtre rpm) et sur coupure réseau ; une erreur durable remonte."""
    for attempt in range(4):
        try:
            return ask(model, spec, key, f"{run}-{time.time_ns()}")
        except urllib.error.HTTPError as exc:
            if exc.code != 429 or attempt == 3:
                raise
            time.sleep(30)
        except (OSError, http.client.HTTPException):
            if attempt == 3:
                raise
            time.sleep(10)
    raise AssertionError("inatteignable")


def main() -> int:
    p = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    p.add_argument("--self-check", action="store_true")
    p.add_argument("--models", nargs="+", default=["gpt-4.1", "coder-small", "bonsai"])
    p.add_argument("--runs", type=int, default=2)
    args = p.parse_args()
    if args.self_check:
        for name, _, ref, tests in TASKS:
            ok, total = score(ref, tests)
            assert ok == total, f"{name}: référence {ok}/{total}"
            assert score("def nope(): pass", tests)[0] == 0, (
                f"{name}: test non discriminant"
            )
        print(f"SELF_CHECK_OK: {len(TASKS)} tâches, références 100 %, code vide 0 %")
        return 0
    key = os.environ.get("LITELLM_API_KEY") or sys.exit(
        "LITELLM_API_KEY requis (Vaultwarden)",
    )
    for model in args.models:
        ok = total = errors = 0
        usd = secs = 0.0
        served = set()
        for run in range(args.runs):
            for name, spec, _, tests in TASKS:
                time.sleep(2.5)  # la clé bababou-bb10 est limitée à 30 requêtes/min
                try:
                    answer, meta = ask_retry(model, spec, key, run)
                except (
                    OSError,
                    http.client.HTTPException,
                    KeyError,
                    ValueError,
                ) as exc:
                    errors += 1
                    total += len(tests)
                    print(
                        json.dumps(
                            {
                                "model": model,
                                "task": name,
                                "error": type(exc).__name__,
                                "http": getattr(exc, "code", None),
                            },
                        ),
                    )
                    continue
                o, t = score(extract(answer), tests)
                ok, total, usd, secs = (
                    ok + o,
                    total + t,
                    usd + meta["usd"],
                    secs + meta["s"],
                )
                served.add(meta["served"])
                print(
                    json.dumps(
                        {"model": model, "task": name, "pass": f"{o}/{t}", **meta},
                    ),
                )
        print(
            json.dumps(
                {
                    "SUMMARY": model,
                    "served": sorted(s for s in served if s),
                    "score": f"{ok}/{total}",
                    "pct": round(100 * ok / max(total, 1), 1),
                    "errors": errors,
                    "usd": round(usd, 4),
                    "s_total": round(secs, 1),
                },
            ),
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
