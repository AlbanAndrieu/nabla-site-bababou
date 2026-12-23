# Scripts et commandes canoniques — Site Bababou

**Répertoire opérationnel, réconcilié le 5 décembre 2026.** Le point d'entrée utilisateur est `justfile`, pas une seconde liste de pipelines shell. `Makefile` conserve les anciennes commandes compatibles. Les scripts ci-dessous sont des implémentations, **pas** des chemins alternatifs équivalents vers une quality gate.

| Besoin | Commande canonique | Implémentation / distinction |
| --- | --- | --- |
| Test rapide sans réseau | `just offline-l1` | `scripts/agent-offline-check.sh` ; L1, pas sécurité complète |
| Contrats hors ligne | `just offline-contracts` | Tests Node ciblés + contrôle des roadmaps ; pas de build |
| Préflight / périmètre | `just preflight` | `scripts/agent-quality-gate.sh` en mode `--preflight` |
| Défauts P0 | `just p0` | `scripts/agent-p0-check.sh` |
| Qualité et corrections | `just quality-fix` puis `just quality` | `scripts/agent-quality-gate.sh` ; ne pas confondre avec la gate CI `scripts/quality-gate.sh` |
| Publication de preuve | `just publish` / `just publish-status` | `scripts/agent-publish.sh` ; exige HEAD et base compatibles |
| Bascule React | `just home-cutover-verify` | `scripts/verify-home-cutover.mjs` + navigateur exact-SHA |
| Confidentialité | `just privacy-check` + `just privacy-publication` | `scripts/privacy-gate.ts` et `scripts/publication-privacy-gate.ts` ont des finalités distinctes |
| Résoudre une référence publique | `node scripts/resolve-site-document-ref.mjs SITE-DOC-...` | Lecture locale ; n'autorise aucun accès privé |
| Diagnostic runner | `just ci-diagnose RUN_ID` | `scripts/ci/diagnose-actions-startup.sh` ; lecture seule |
| Contrôle de pages publiques | Procédure [FinOps](vercel-finops.md) | `scripts/finops/vercel-public-smoke.mjs` ; faible trafic, pas de mesure CPU |
| Budget Vercel | Procédure [FinOps](vercel-finops.md) | `scripts/finops/vercel-usage-budget.mjs` ; export explicite et daté |
| Audit SSG / ISR / fonctions | `just vercel-runtime-audit` / `just vercel-runtime-test` | `scripts/audit-vercel-runtime.mjs` ; reprend la méthode de Site Alban #293 mais réutilise `verify-next-prerender.mjs` et les 4 locales Bababou ; **aucune mesure CPU** |
| Comparaison ZAP (BB-02) | `node scripts/security/compare-zap-safe-sarif.mjs "$OLD_MINIMIZED_SARIF" "$NEW_MINIMIZED_SARIF" --strict` | Contrôle d'identifiants numériques uniquement, jamais de rapport brut ni preuve de remédiation |
| Inventaire de pièces (BB-01) | `just public-documents-inventory` | `scripts/security/public-document-inventory.mjs`, métadonnées seules ; manifeste privé seulement sur `just public-documents-review-manifest` |
| Chaîne des documents (BB-01) | `just documents <commande>` | `scripts/documents/cli.mjs`, espace privé hors Git ; [mode d'emploi](recettes/bb01-documents.md) |
| Documentation et scripts | `just docs-audit` | `scripts/quality/docs-roadmap-consistency.mjs` ; liens et IDs, sans réseau |
| Audit du volume du code | `just code-footprint` / `just code-footprint-test` | `scripts/quality/source-footprint.mjs` ; Git suivi uniquement, Ko et lignes, sujets ; tiers exclus par défaut, lecture seule |
| Dagger (optionnel) | `just dagger-p0` | `scripts/dagger-ci.sh` ; POC sans parité sécurité complète |

**Alias de compatibilité dans `justfile` :** `test-unit` → `unit`, `test-a11y` → `a11y`, `publish-check` → `publish`. Éviter de dupliquer les commandes dans des nouvelles recipes ; les alias ne doivent pas changer leur comportement.

**Ne pas fusionner** `scripts/production-home-smoke.sh`, `scripts/verify-production-live.sh` et le smoke FinOps : ils n'établissent pas les mêmes preuves et n'ont pas le même périmètre. De même, `scripts/quality-gate.sh`, `scripts/agent-p0-check.sh` et le launcher agent sont des niveaux de contrôle distincts. Une suppression n'est recevable qu'après inventaire des appels depuis `.github/workflows/`, tests et runbooks, plus validation d'équivalence.

Les optimisations des wrappers doivent rester locales au dépôt et **ne pas déclencher de CI uniquement pour diagnostiquer**. Les vérifications documentaires sont dependency-free ; les gates L2/L3, les tests navigateur, les secrets et les scanners AppSec demeurent obligatoires selon le scope. Pour toute modification : mesurer avant/après la durée et le volume des appels, ne pas annoncer un gain sans chiffres.

## Reprise inter-dépôts et retrait sûr

L'[index de proximité des scripts](../scripts/README.md) renvoie au présent répertoire canonique : **pas de deuxième inventaire de responsabilités**. Site Alban [#303](https://github.com/AlbanAndrieu/nabla-site-alban/pull/303) fournit le modèle d'index et de garde destructive ; dans Bababou, `scripts/agent-quality-gate.sh` dispose **déjà** de `QG_LARGE_DELETION`, de la vérification des modes exécutables et de l'inventaire des modifications. **Ne pas recopier** le guard Alban, ses exceptions homelab, ni son catalogue privé.

Les éléments terminés restent consultables via les PR et les archives ; les sources publiques `public/*.html`, PDF et pièces du dossier ne sont jamais supprimées sur simple état `CODE_MERGED`. Les contrôles `NODE24`, SAST/SCA, confidentialité et exact-SHA restent indépendants des raccourcis hors ligne.

## État de convergence avec nabla-site-alban — 14 novembre 2026

Comparaison des **arbres Git de la branche Bababou #271 et de la branche Alban #303**, sans supposer que le code commun doit devenir byte-identique :

| Périmètre | Identiques | Partagés mais différents | Propres à Alban | Propres à Bababou |
| --- | ---: | ---: | ---: | ---: |
| `scripts/` | 4 | 20 | 34 | 29 |
| `.github/` | 1 | 17 | 11 | 7 |

**Repris dans #271 :** l'index de proximité `scripts/README.md` et l'audit des artefacts Vercel SSG/ISR/fonctions, avec les invariants FR/EN/DE/NO de Bababou. **Déjà présent côté Bababou :** garde anti-suppression massive, contrôle des modes exécutables, analyse bornée du scope Git, `justfile`, publication exact-SHA et FinOps hors du runtime Next.

**À rapprocher, mais sans import aveugle :** `scripts/quality-gate.sh`, `scripts/agent-publish.sh`, `scripts/vercel-ignore-build.sh`, `.github/workflows/ci.yml` et `.github/workflows/vercel-preview.yml`. Les différences doivent être analysées en comportement et en coût, puis corrigées par lots testés. La source Alban #303 est encore Draft et ne constitue pas une release de politique commune.

**Hors périmètre Bababou :** catalogue homelab Backstage V2, outils OWNER/SERVICE, diagnostics TrueNAS et ses règles d'ACL ; conserver les éléments correspondants dans Site Alban / FastAPI / Compose. À l'inverse, conserver en Bababou les gates de confidentialité familiale et la conservation des archives HTML/PDF déjà publiques.
