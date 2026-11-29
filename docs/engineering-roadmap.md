# Roadmap d’ingénierie — Site Bababou

**Réconciliation technique du 29 novembre 2026.** Ce document complète [l'unique roadmap priorisée](roadmap.md) avec les **preuves et commandes de clôture** ; il n'introduit aucun deuxième backlog. L'historique détaillé demeure disponible dans [la version Git précédente](https://github.com/AlbanAndrieu/nabla-site-bababou/blob/1f905da881f585d69d633e6c6562b01791db4926/docs/engineering-roadmap.md) et les runbooks spécialisés.

## Contrat commun

1. **L0 — Source** : branche isolée, `master` frais, revue du diff, conservation des textes approuvés et des frontières public/privé.
2. **L1 — Contrats** : `just toolchain-check`, `just docs-audit`, `just offline-l1`, `just offline-contracts` et tests ciblés de la fonctionnalité.
3. **L2 — Qualité complète** : `just p0`, `just quality`, `just publish` ; aucun `QG_AUTOFIX_REQUIRED`, code scanning et SCA sans exclusion opportuniste. En cas de correctif pré-commit, appliquer puis commiter le diff réel.
4. **L3 — Déploiement** : CI GitHub au **HEAD exact**, Preview Vercel sur SHA vérifié, Playwright/axe et tests réseau, puis smoke Production. `SKIPPED` et `READY` ne valent pas PASS.
5. **Clôture** : PR fusionnée et nouveau run `master` validé ; autorisation distincte pour tout retrait de documents, bascule de l'accueil, changement WAF/forfait ou exposition d'une donnée personnelle.

## Gates minimales par identifiant (même ordre que la roadmap générale)

| ID | Preuve obligatoire de clôture |
| --- | --- |
| BB-02 | CI/quality au SHA exact, Trivy/Semgrep/CodeQL, ZAP et Nuclei sans couverture incomplète ; WAF prouvé |
| BB-03 | Parcours six cartes et footer sur Preview, quatre locales, Playwright/axe |
| BB-04 | BB-01/02/03/08/09 validés, SEO, GO utilisateur, rollback testé |
| BB-05 | Parité React/ARF, clavier/liens, pas de redirection sans GO |
| BB-08 | CPU/mémoire/invocations réels, coûts et seuils audités |
| BB-09 | WCAG 2.2 AA, responsive, quatre locales et impression |
| BB-01 | Pièces publiques classifiées et décisions de publication approuvées |
| BB-06 | Registre NRE réconcilié avec preuves et traductions |
| BB-07 | Accès privé MFA/ACL/JWT, refus et révocation testés |
| BB-10 | Parité des extractions, CSS et empreinte de code, qualité verte |
| BB-11 | Transcription des 13 messages, impression/footer, GO de redirection |

## BB-02 — Sécurité et CI (premier chantier)

| Livrable | Preuve actuelle | Gate encore nécessaire |
| --- | --- | --- |
| Stylelint NRE | 20 doublons de sélecteurs sur `master@1f905da`, [CI rouge #46274033438](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274033438) | [PR #291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291) : consolidation des 20 règles, patch exact du formateur Biome ; CI complète après merge |
| Follow-up CI | [#46274139798](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274139798) rejetait `npm 12.2.1` avec une constante obsolète `11.17.0` | #291 remplace le littéral par `scripts/verify-mise-npm.sh` et étend `miseNpmContract.test.ts` |
| Hygiène Python | Hooks créaient `scripts/quality/__pycache__` et `unit-tests/__pycache__` pendant la gate | #291 ignore `__pycache__/` et `*.py[cod]` dans Git, sans modifier la règle de qualité |
| OWASP ZAP | [#46274112576](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274112576) : scanner **PASS**, H0 M6 L4 I6 ; MEDIUM `10055×3`, `10098`, `10099`, `90003` | Collecter les sous-règles CSP via `zap-rule-triage.mjs`, reproduire CORS/PHP/SRI dans l'environnement autorisé et rerun au SHA déployé. Ne jamais ignorer ces WARN |
| Nuclei | [#289](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/289) fusionnée : 60 min job / 55 min scanner, 2 req/s, erreur = INCOMPLETE | Nouveau run hebdomadaire complet après fusion (précédent [#45195552723](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/45195552723) annulé à 15 min). Aucun doublon de scan |
| Trivy / Semgrep / CodeQL | Jobs `success` [23/11 #45195552723](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/45195552723) | Conserver SCA/CodeQL/Semgrep sur les nouveaux commits, analyser findings, SBOM CycloneDX |
| Vercel WAF | **Active, lu le 29/11** : bots `challenge`, `gen/sqli/xss/rce=log`, aucune règle personnalisée | `nabla-compose/terraform/vercel-waf` [#433](https://github.com/AlbanAndrieu/nabla-compose/pull/433) est le propriétaire unique. Inventaire + import de l'état Garage, plan revu, éligibilité et coût, GO puis apply surveillé/rollback ; aucun changement direct sans ces prérequis |

**Commandes contractuelles ciblées :**

```bash
just nuclei-zap-parity-test
just zap-report-privacy-test
just waf-snapshot-test
just workflow-audit
just p0
just quality
```

Le ZAP Production reste **passif à 1 requête/seconde** avec SARIF anonymisé et rétention de trois jours ; les rapports HTTP bruts ne doivent jamais être publiés. Le scan ZAP actif est réservé à un Preview autorisé sans pièces privées. Nuclei reste borné (`-rl 2 -c 1 -timeout 5 -retries 0`), sans OAST, sans double calendrier. Voir [runbook ZAP/WAF](security-zap-waf-remediation.md), [ingestion DefectDojo](security-defectdojo-ingestion.md) et [opérations](operations.md).

## BB-03 / BB-04 / BB-05 / BB-11 — React et contenu approuvé

- **BB-03** : sur Preview exact-SHA, vérifier six cartes, AVIF, petites cartes de contacts, footer, liens, responsive et FR/EN/DE/NO. Exiger Playwright/axe ; le smoke Production du 29/11 ne remplace pas cette recette.
- **BB-05** : comparer `/people-contacted` React à `/people-contacted.html` (cartes, ARF/D3, navigation clavier et liens). Préserver les données historiques ; redirection seulement après GO spécifique.
- **BB-11** : contrôler la parité textuelle des **13 messages** approuvés de `/ca/demande-explications-autorites-competentes-fr.html`, les liens PDF, les destinataires, l'impression et les trois liens de footer Contact/Calendly/GitHub. Aucune retranscription modifiant le fond juridique.
- **BB-04** : laisser la homepage historique publiée. Avant bascule : privacy BB-01, contrôles qualité BB-02, recette BB-03, mesures BB-08 et WCAG/SEO BB-09 ; ensuite appliquer exclusivement [la procédure GO/NO-GO et rollback](homepage-react-cutover.md) avec approbation explicite.

## BB-01 / BB-06 / BB-07 — Confidentialité et preuve

- **BB-01** : dresser un inventaire **en lecture seule** des PDF/Office sous `public/` et de leurs URLs ; classifier par pièce. Toute décision de caviardage, de suppression, de réindexation ou de purge CDN requiert une approbation.
- **BB-06** : réconcilier `data/nre-evidence.public.json`, [registre NRE](nre-visit-ledger.md), traductions et références `SITE-DOC-*` ; ne jamais convertir une estimation d'heures ou un contact présumé en fait judiciaire établi.
- **BB-07** : concevoir l'ingestion privée TrueNAS/Docling/OpenRAG, Cloudflare Access MFA, ACL par pièce et contrôle strict des JWT (`iss/aud/exp`) ; tests 401/403, zéro cache public, révocation, puis GO de sécurité distinct.

## BB-08 / BB-09 / BB-10 — FinOps, accessibilité et dette

- **BB-08** : le 29/11 l'API Billing Vercel renvoie `costs_not_found` et la lecture de métriques Observability n'a pas abouti. **NOT_MEASURED**, pas « zéro coût » : lire les métriques officielles **Active CPU, Peak Memory, Invocations, bandwidth**, documenter la période et définir alertes 50/75/90 %. Ne pas activer la bascule BB-04 sans baseline.
- **BB-09** : parcourir les quatre locales, Safari/Firefox/Chromium, 320 px/200 % zoom, WCAG 2.2 AA, focus, couleurs, SEO/canonical/hreflang, mode sombre et impression. Garder les anciennes pages accessibles et leurs CSS propres tant que leur migration n'est pas approuvée.
- **BB-10** : réduire les hotspots `homeAudienceCopy.mjs` / `publicPolicies.ts` avec preuves de parité du texte et du comportement ; la consolidation du CSS NRE est dans #291. Comparer les contrats d'ingénierie à Site Alban sans importer de contenu éditorial. Voir [audit du code](code-hotspots.md).

## Références canoniques

[Roadmap des priorités](roadmap.md) · [Exploitation](operations.md) · [Scripts](script-ownership.md) · [Parité React](homepage-migration-parity.md) · [Confidentialité](publication-redaction.md) · [NRE](nre-visit-ledger.md) · [FinOps](vercel-finops.md) · [Accès documentaire](sitewide-document-access.md).

**Aucun passage automatique à DONE : la preuve doit correspondre au SHA et au périmètre réellement testés.**
