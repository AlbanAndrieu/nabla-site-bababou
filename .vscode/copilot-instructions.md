# VS Code Copilot instructions — nabla-site-bababou

Follow `/AGENTS.md` as the canonical repository policy.

- Runtime: Next.js 16 / React 19 / TypeScript from the repository root.
- Node.js GitHub CI: `.nvmrc` `26.13.1`; local Mise: `24` for Claude compatibility; package engine: `>=24.15.0 <25 || >=26.0.0 <27`. Vercel production currently uses its supported Node 24.x runtime, which is a compatibility target rather than the development source of truth; npm: `>=12.2.0 <13`.
- First-class locales are `fr`, `en`, `de`, `no`; French is the unprefixed default for migrated routes.
- Vercel deployment uses Git Integration; the local Vercel CLI is retired. OpenCommit remains available through `npm run oco` / `npm run opencommit`.
- Ordinary PR branches do not auto-deploy; use the validated `vercel-preview-pr-*` checkpoint workflow for runtime Preview validation.
- `public/**` still contains hybrid runtime content. Keep a legacy page until Next parity is proven.
- `public/404.html` is the protected 404 source. Homepage disclosure/privacy rules are defined in `AGENTS.md`; do not override them here.
- Never mutate `master` directly; use a branch, validate it, then integrate through a pull request.
