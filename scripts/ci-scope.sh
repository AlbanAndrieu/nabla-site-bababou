#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "${ROOT}"

resolve_base_ref() {
    if [[ -n "${QUALITY_BASE_REF:-}" ]]; then
        printf '%s\n' "${QUALITY_BASE_REF}"
    elif git symbolic-ref --quiet refs/remotes/origin/HEAD >/dev/null 2>&1; then
        git symbolic-ref --quiet --short refs/remotes/origin/HEAD
    elif git rev-parse --verify origin/main >/dev/null 2>&1; then
        printf '%s\n' "origin/main"
    elif git rev-parse --verify origin/master >/dev/null 2>&1; then
        printf '%s\n' "origin/master"
    elif git rev-parse --verify HEAD~1 >/dev/null 2>&1; then
        printf '%s\n' "HEAD~1"
    else
        printf '%s\n' "HEAD"
    fi
}

BASE_REF="${1:-$(resolve_base_ref)}"
HEAD_REF="${2:-HEAD}"
# WORKTREE is a local-only sentinel used by the dependency-free agent preflight.
# It classifies committed, staged, unstaged and untracked paths through the same
# policy functions used by CI, without inventing a second scope implementation.

if ! git rev-parse --verify "${BASE_REF}^{commit}" >/dev/null 2>&1; then
    printf '❌ CI_SCOPE_BASE_MISSING: %s\n' "${BASE_REF}" >&2
    exit 1
fi
if [[ "${HEAD_REF}" != "WORKTREE" ]] && ! git rev-parse --verify "${HEAD_REF}^{commit}" >/dev/null 2>&1; then
    printf '❌ CI_SCOPE_HEAD_MISSING: %s\n' "${HEAD_REF}" >&2
    exit 1
fi

is_source_file() {
    case "$1" in
        *.cjs | *.js | *.jsx | *.mjs | *.py | *.ts | *.tsx)
            return 0
            ;;
        *)
            return 1
            ;;
    esac
}

is_maintenance_only_path() {
    # Only root Markdown is repository-only: public/**/*.md is live content.
    if [[ "$1" == *.md && "$1" != */* ]]; then
        return 0
    fi
    case "$1" in
        docs/* | unit-tests/* | tests/* | .opencode/* | \
            .pre-commit-config.yaml | .pre-commit-pre-push.yaml | .python-version | \
            Makefile | justfile | .mega-linter.yml | .betterleaks.toml | \
            mise.toml | opencode.json | renovate.json | eslint.config.js | stylelint.config.cjs | commitlint.config.* | playwright.config.* | \
            scripts/agent-quality-gate.sh | scripts/agent-local-loop.sh | scripts/agent-p0-check.sh | scripts/agent-offline-check.sh | scripts/agent-output-metrics.sh | scripts/agent-publish.sh | scripts/lib/agent-quality-support.sh | scripts/lib/quality-log-excerpt.awk | \
            scripts/quality-gate.sh | scripts/check_code_size.py | scripts/ci-scope.sh | \
            scripts/verify-production-baseline.sh | scripts/verify-production-live.sh | \
            scripts/ci-performance-budget.sh | scripts/publish-vercel-preview-checkpoint.sh | \
            scripts/eslint-github-formatter.mjs)
            return 0
            ;;
        *)
            return 1
            ;;
    esac
}

is_preview_safe_path() {
    # Preview-safe is a strict superset of the canonical maintenance policy.
    if is_maintenance_only_path "$1"; then
        return 0
    fi
    case "$1" in
        .github/* | .zap/* | .vscode/* | .idea/* | .agents/* | .cursor/* | .claude/* | \
            .assetsignore | scripts/lib/production-baseline-classification.sh)
            return 0
            ;;
        *)
            return 1
            ;;
    esac
}

# Count both sides of a rename: moving public/ content into docs/ must
# never become maintenance-only simply because Git chose a rename status.
# Use NUL-delimited names: a Git filename can contain newlines or tabs.
# Git errors must stay visible; process substitution can swallow failures.
scope_file="$(mktemp)"
trap 'rm -f "$scope_file"' EXIT
if [[ "${HEAD_REF}" == "WORKTREE" ]]; then
    # Each Git command must be checked separately. A successful last command
    # may otherwise conceal a failed earlier diff inside a command group.
    if [[ "${BASE_REF}" != "HEAD" ]]; then
        if ! git diff --no-renames --name-only -z --diff-filter=ACMRD "${BASE_REF}...HEAD" >>"${scope_file}"; then
            echo '❌ CI_SCOPE_GIT_FAILED: cannot enumerate committed changes' >&2
            exit 2
        fi
    fi
    if ! git diff --no-renames --name-only -z --diff-filter=ACMRD >>"${scope_file}" ||
        ! git diff --no-renames --cached --name-only -z --diff-filter=ACMRD >>"${scope_file}" ||
        ! git ls-files --others --exclude-standard -z >>"${scope_file}"; then
        echo '❌ CI_SCOPE_GIT_FAILED: incomplete worktree inventory' >&2
        exit 2
    fi
else
    if ! git diff --no-renames --name-only -z --diff-filter=ACMRD "${BASE_REF}" "${HEAD_REF}" >"${scope_file}"; then
        echo '❌ CI_SCOPE_GIT_FAILED: unable to enumerate committed changes' >&2
        exit 2
    fi
fi
if ! LC_ALL=C sort -zu -o "${scope_file}" "${scope_file}"; then
    echo '❌ CI_SCOPE_GIT_FAILED: unable to sort changed paths' >&2
    exit 2
fi
mapfile -d "" -t CHANGED_FILES <"${scope_file}"

maintenance_only=true
application=false
sast=false
build=false
preview_required=false
zap_bootstrap=false
dependencies=false

if (("${#CHANGED_FILES[@]}" == 0)); then
    # An empty diff is unusual in CI. Prefer the safe/full path rather than
    # silently skipping application validation.
    maintenance_only=false
    application=true
    sast=true
    build=true
    preview_required=true
else
    for file in "${CHANGED_FILES[@]}"; do
        case "${file}" in
            package.json | package-lock.json)
                dependencies=true
                ;;
        esac

        if ! is_maintenance_only_path "${file}"; then
            maintenance_only=false
        fi

        if ! is_preview_safe_path "${file}"; then
            preview_required=true
            application=true
            build=true
        fi

        if [[ "${file}" == ".github/workflows/zap-preview.yml" ]]; then
            zap_bootstrap=true
        fi

        case "${file}" in
            app/* | components/* | i18n/* | lib/* | api/* | scripts/*)
                if is_source_file "${file}"; then
                    sast=true
                fi
                ;;
            .github/workflows/*.yml | .github/workflows/*.yaml | next.config.mjs | proxy.ts)
                sast=true
                ;;
        esac
    done
fi

emit() {
    printf 'maintenance_only=%s\n' "${maintenance_only}"
    printf 'application=%s\n' "${application}"
    printf 'sast=%s\n' "${sast}"
    printf 'build=%s\n' "${build}"
    printf 'preview_required=%s\n' "${preview_required}"
    printf 'zap_bootstrap=%s\n' "${zap_bootstrap}"
    printf 'dependencies=%s\n' "${dependencies}"
    printf 'changed_count=%d\n' "${#CHANGED_FILES[@]}"
}

emit
if [[ "${HEAD_REF}" == "WORKTREE" ]]; then
    echo "ℹ️ Scope source: committed + staged + unstaged + untracked worktree paths."
fi
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
    emit >>"${GITHUB_OUTPUT}"
fi

if [[ "${maintenance_only}" == true ]]; then
    echo "ℹ️ CI scope: maintenance-only change; application SAST/build may be skipped."
elif [[ "${preview_required}" == true ]]; then
    echo "ℹ️ CI scope: deploy-relevant application change; build/Preview remain mandatory."
elif [[ "${sast}" == true ]]; then
    echo "ℹ️ CI scope: security-sensitive non-deployable source change; SAST remains mandatory."
else
    echo "ℹ️ CI scope: non-deployable policy change; canonical quality remains mandatory without fake SAST/build work."
fi

if [[ "${preview_required}" == true ]]; then
    echo "ℹ️ Preview scope: deploy-relevant change; Preview security gates are required."
else
    echo "ℹ️ Preview scope: no deploy-relevant changes; Preview runner may be skipped."
fi
