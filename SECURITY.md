# Security

## Runtime and deployment boundary

- Production is a root Next.js application deployed through Vercel Git Integration.
- The local Vercel CLI, npm D3, Wrangler and unused browser observability SDK roots are intentionally retired.
- Bababou has no active Stripe SDK dependency; hosted payment result routes do not require one.
- Browser Vercel/Datadog analytics use the shared site analytics integration rather than root npm SDKs.
- OpenCommit is intentionally retained as dev-only commit tooling and is not part of the runtime bundle.

## Dependency supply-chain controls

- The Node.js package engine is `>=24.15.0 <25 || >=26.0.0 <27`; GitHub CI is pinned by `.nvmrc` to Node 26 LTS (`v26.13.1`), while Mise defaults to Node 24 LTS for local Claude compatibility (reviewed master change `5831394`). Vercel production uses its supported Node 24.x runtime, which remains an explicit compatibility target rather than the development source of truth. Node 25 is EOL and must not be reintroduced.
- One-off stack upgrade requested by the owner on 2026-12-05 updates Next 16.5.0, React 19.3.1 and next-intl 4.16.3 on the Draft PR, with npm 12.2.1 lock regeneration. This manual maintenance exception does not weaken Renovate's seven-day minimum release age for routine bot updates or allow scripts disabled in `allowScripts`.
- npm is constrained to `>=12.2.0 <13`, with 12.2.1 pinned by Mise in local development, CI, Node 24 compatibility checks, Playwright and release. Node 26 remains the development runtime and Node 24 remains the Vercel compatibility target (the committed Mise lock pins 24.23.0 with SHA-256 checksums for seven platform artifacts) (`.nvmrc-production`: `v24.23.0`); Vercel currently uses bundled npm 11.19.1, producing non-blocking EBADENGINE until a reviewed npm 12 install contract is in place.
- `.npmrc` enables `strict-allow-scripts=true`.
- Packages with reviewed install scripts are explicitly denied through `package.json#allowScripts`; any new install script must fail until reviewed.
- Never enable `dangerously-allow-all-scripts`.
- Keep the application dependency graph limited to packages with a proven runtime or build consumer.
- Routine version updates are owned by Renovate: npm runtime updates are grouped weekly, devDependencies monthly, and GitHub Actions/pre-commit maintenance monthly. The beta pre-commit manager is explicitly enabled. npm releases must age 7 days before routine Renovate upgrades; branch/PR churn is capped to one bot commit and one new PR per hour.
- GitHub Dependency Graph + Dependabot Alerts remain the vulnerability signal, but Renovate is the single PR engine for dependency changes. The repository intentionally has no `.github/dependabot.yml`, and GitHub Dependabot Security Updates must remain disabled so Dependabot does not create competing fix PRs.
- Renovate reads GitHub vulnerability alerts through the Mend Renovate App (`Dependabot alerts: read`) and creates immediate vulnerability-fix PRs with the additional `security` label. These fixes bypass the routine npm 7-day release-age delay and have a dedicated concurrency budget of 1 PR; OSV PR generation remains disabled to avoid a second security-alert source.

## Content/privacy boundary

- The repository privacy gate is part of the canonical quality checks.
- Family/legal publication rules are defined in `AGENTS.md` and the dedicated privacy skill; do not duplicate sensitive values in security documentation.
- `public/404.html` and the owner-controlled homepage have explicit repository policies that security refactors must preserve.

## Validation

- Ready PR Quality validates the current production base and canonical live smoke before dependency installation. Changed-source Semgrep runs before Node/npm only when source scope requires SAST; maintenance-only changes intentionally skip Semgrep, the production Next build and dependency scanning while still running lint/CSS/unit checks.
- Semgrep remains blocking whenever its source scope is active. SARIF publication to GitHub Code Scanning is opt-in because Code Scanning is currently disabled for this private repository. Successful scans do not retain a redundant SARIF workflow artifact when Code Scanning is disabled; a failed scan keeps `semgrep-sast-report` for 7 days for diagnosis. After enabling Code Scanning, set repository variable `ENABLE_CODE_SCANNING_SARIF=true`.
- Snyk runs only for dependency-scope Quality changes when `SNYK_TOKEN` is configured; otherwise it is skipped to avoid unnecessary process/download cost.
- Preview Playwright validates deploy-relevant PR revisions on the exact Vercel checkpoint SHA.
- Preview OWASP ZAP runs independently on the same exact checkpoint, uses the versioned `.zap/rules.tsv` policy, negotiates Vercel Automation Bypass with an OIDC trusted-source fallback, and reports H/M/L/Informational alert counts plus the top alert types.
- Production publishes independent `Production Post-deploy Smoke` and `Production DAST` statuses. Production DAST runs after successful Vercel production deployments, on demand, and daily against `www.bababou.com`.
- Pre-merge Quality requires a healthy production base with Vercel, `Production Post-deploy Smoke` and `Production DAST`; a metadata-only semantic-release commit may inherit its parent production baseline only under the strict bounded release-hop contract.
- `npm audit` is an advisory signal; review upgrades instead of applying blind `--force` fixes.
- Interpret CodeQL, dependency and deployment posture from current runs rather than historical vulnerability counts.

Secrets must never be committed. Use the minimum permissions required by each workflow and keep release/deployment credentials scoped to their task.
