# Tâches — Réception du moteur commun et des optimisations

## 1. Résidus à réceptionner

- [ ] 1.1 [BB-10/PT-01] Réutiliser l'extension Bababou contrôlée et épinglée d'OpenClaw #93 ; vérifier octets et empreinte, exécution locale réelle avec just p0/Quality et refus privacy, cache SHA et reçus identiques. Ne retirer le CLI natif qu'après preuve de parité.
- [ ] 1.2 [BB-10] Conserver le plafond LiteLLM total autorisé et scoped ; recevoir comparaison de trois modèles seulement avec autorisation et plafonds réels, coûts/jetons, fiabilité et durées. Refactor uniquement sur hotspot mesuré ; pas d'archives ou de documents privés dans les clones.

## 1bis. Convergence technique avec nabla-site-alban (inventaire du 22/12)

Cible propriétaire : seul le contenu diffère ; UI/UX, pipeline, scans, normes, hooks, skills et comportement devbox identiques, centralisés dans nabla-openclaw. Inventaire sur `origin/master` des deux dépôts : 43 fichiers techniques communs divergents, une trentaine propres à chaque côté.

- [x] 1b.1 Porté le 22/12 : masquage des secrets dans `scripts/lib/quality-log-excerpt.awk` (Alban → Bababou) ; badge Strix en texte, déclencheurs `node24-compat` et Python via `.python-version` (Bababou → Alban).
- [x] 1b.2 `quality-log-excerpt.awk` : un seul comportement (début et fin du premier hook en échec, masquage insensible à la casse), format validé par le propriétaire. Reporté dans Alban par nabla-site-alban#442, fusionnée le 23/12 ; fichiers identiques sur les deux `master` le 24/12 ([preuve](../../../docs/recettes/bb10-parite-agents.md#reçu)).
- [ ] 1b.3 Hooks : `.pre-commit-config.yaml` (Alban ~226 lignes propres, Bababou ~48), tâches `mise` (`commit-msg`, `agent-loop`, `hooks-update`), format `.betterleaks.toml` (`[[allowlists]]` contre `[allowlist]`) ; source unique dans nabla-openclaw. Fait le 24/12 côté Bababou : format `[[allowlists]]` et hook Betterleaks qui scanne les fichiers reçus, `commit-msg` (commitizen 4.21.1), `agent-loop`, hadolint 2.17.0. Codé le 24/12 côté Alban (branche `chore/hooks-parity-bababou-20261224`) : liste commune Betterleaks identique et mêmes versions de ruff, biome, shfmt, pyupgrade, check-jsonschema, validate-pyproject, hadolint et commitizen. Source unique codée dans nabla-openclaw (`policies/sites/common.json`, `just site-parity`) : 53 hooks communs, aucun écart entre les branches. À cocher quand les trois PR sont fusionnées et que `just site-parity` rend 0 sur les `master` ([preuves](../../../docs/recettes/bb10-parite-agents.md#reçu)).
- [ ] 1b.4 Pipeline : `ci.yml` (~880 lignes d'écart), `master-dast.yml`, `nuclei-public.yml`, `playwright.yml`, `docker-build.yml`, `release.yml`, `vercel-preview.yml`, `zap-preview.yml` ; workflows propres (Alban : `security-supply-chain`, `master-smoke`, `ci-policy`, `mega-linter` ; Bababou : `security-deep`, `zap-active-preview`, `agent-triage-contract`, `stack-upgrade-lock`) → workflows réutilisables paramétrés (dépôt, domaine) dans nabla-openclaw.
- [ ] 1b.5 Scans : scripts propres (Alban : `http-scan-preflight`, `minimize-*-report`, `trivy-report-gate`, `sarif-scan-evidence`, `nda-guard` ; Bababou : `nuclei-preflight`, `nuclei-safe-report`, `zap-safe-report`, `defectdojo-report-sanitizers`, `audit-external-sri`) et divergents (`render-zap-safe-report`, `vercel-waf-snapshot-audit`, `scan-run-receipt`, `zap-rate-limit-hook`) ; seuls le dépôt et le domaine deviennent paramètres.
- [ ] 1b.6 Normes et outillage : `biome.json`, `eslint.config.js`, `tsconfig.json`, `next.config.mjs`, `playwright.config.ts`, `justfile`, `package.json`, `mise.toml` (Python 3.12 contre 3.13, Go/dagger/hk/prek côté Alban).
- [ ] 1b.7 Skills et instructions : skills Nabla propres à Alban (`nabla-ci-debug`, `nabla-pr`, `nabla-quality`, `nabla-review`, `nabla-roadmap-loop`, `biome`…) contre `roadmap-local-first`, `quality-follow-up`, `liteparse` ; `AGENTS.md`, `.github/copilot-instructions*.md`, `.github/mcp.json` ; `protect-family-privacy` reste propre à Bababou.
- [ ] 1b.8 Fonctions : WebMCP (Alban #423) suit BB-12 après validation propriétaire de la liste d'outils ; pas d'authentification Keycloak sur Bababou sans décision.

## 2. Validation et clôture

- [ ] 2.1 Valider le changement `openspec validate complete-agent-parity --strict` avec CLI local épinglé, puis portes natives au SHA exact.
- [ ] 2.2 Conserver les reçus privés et mettre à jour le statut/owner dans la roadmap ; archiver seulement après recette indépendante et revue.
