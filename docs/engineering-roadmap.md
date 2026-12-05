# Roadmap d’ingénierie — Site Bababou

**Mise à jour le 5 décembre 2026 — preuves DAST des 2/4 décembre, contrôles BB-01 et BB-02 préparés.** Ce document complète l’unique [roadmap des priorités](roadmap.md) : **méthodes, critères de sortie et commandes**, sans répliquer une liste de tâches par passe. Les détails d’exécution historiques sont conservés dans [l’archive](archive/roadmap-loop-through-2026-12-02.md).

## Définition de terminé

1. **L0 — Source** : branche isolée, diff limité, synchronisation `master`, inventaire des consommateurs, aucune modification des pièces publiques ou originales sans autorisation.
2. **L1 — Contrats locaux** : `just toolchain-check`, `just docs-audit`, `just offline-l1`, `just offline-contracts`, tests ciblés ; conserver les patches autoformatés dans le commit.
3. **L2 — Qualité** : `just p0`, `just quality` et `just publish` en environnement disponible ; BetterLeaks, npm audit, Semgrep, Trivy, CodeQL et confidentialité jamais neutralisés pour « passer ».
4. **L3 — CI/déploiement** : CI GitHub sur SHA exact, Preview Vercel liée au SHA, Playwright/axe et OWASP ZAP avec statuts réellement `success`, puis smoke et DAST Production sur le nouveau `master`.
5. **Décision** : `MERGED`, `READY`, `SKIPPED` et `IN_PROGRESS` ne sont pas des preuves de couverture ; une redirection, une nouvelle donnée publique, un changement WAF ou une bascule d’accueil nécessitent un GO séparé.

## Gates minimales par BB-xx (ordre identique à la roadmap)

| ID | Critère de réception technique |
| --- | --- |
| BB-02 | Quality `master` et SAST/SCA/Trivy verts, ZAP Production avec triage explicite (comparaison SARIF expurgés), Nuclei complet et WAF mesuré ou blocage forfait documenté ; scanner non contourné. |
| BB-03 | Recette exacte des cartes, composants, pied de page, liens, quatre langues et images ; Playwright/axe sur Preview SHA. |
| BB-04 | BB-01/02/03/08/09, revue SEO, rollback vérifié et GO explicite avant modification de `/`. |
| BB-05 | Parité ARF/contacts, navigation clavier et links ; URL historiques préservées jusqu’au GO de redirection. |
| BB-08 | Export Vercel Usage 30 jours, unités et fenêtre vérifiées, Active CPU/mémoire/invocations, seuils et alertes définis. |
| BB-09 | WCAG 2.2 AA, 320 px/200 %, axe, trois moteurs, quatre locales, impression, SEO/canonical/hreflang. |
| BB-01 | Inventaire de **métadonnées** de `public/` en lecture seule, manifeste privé optionnel `0600`, puis classification/maintien/caviardage/retrait approuvés pièce par pièce. Le scan n'autorise ni suppression ni publication. |
| BB-06 | Ledger NRE, exceptions documentées, sources et i18n concordants, estimations explicitement distinguées des faits. |
| BB-07 | Cloudflare Access/MFA, ACL, contrôle `iss`/`aud`/`exp`, tests refus/révocation et absence de cache public. |
| BB-10 | `reactLegacyStyleOwnership.test.mjs` interdit l'import des feuilles historiques dans les sources React tout en préservant les pages `public/`; extractions CSS/modules couvertes par tests de parité et baisse mesurée du volume/complexité. |
| BB-11 | Transcription exacte des 13 messages, ancres, PDF, impression, footer et navigation ; GO avant redirection des HTML. |

## Exécution ciblée — BB-02

| Sous-système | Référence validée | Condition avant clôture |
| --- | --- | --- |
| CI / Node 24 / Docker | [#294](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/294) fusionnée ; [Quality #46954105163](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46954105163) et [Docker #46954105207](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46954105207) PASS sur `b386aa7e`. Les corrections Stylelint/npm de [#291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291) sont fusionnées. | [Quality `master@38df8902` #46956951299](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46956951299) **PASS** le 02/12 ; maintenir la surveillance des nouveaux commits sans rouvrir les défauts du 29/11. |
| ZAP Preview | [#46955401748](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46955401748) PASS, exact SHA #294 ; fallback automatique ZAP si `repository_dispatch` manque. | Garder l’obligation d’un vrai statut `OWASP ZAP Preview=success`, le checkout SHA, l’auth Vercel et la suppression des preuves brutes. |
| ZAP Production | Le 02/12 et le [04/12 sur `master@83c8ee26`](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47347374873), jobs réussis et SARIF minimisés concordants : **H0 M5**, trois `10055`, un `10099` et un `90003`. | Qualifier les cinq alertes avec les preuves autorisées. Comparatif M6 → M5 bloqué par l'absence de SARIF du 29/11 dans GitHub. Voir le [relevé ZAP/WAF](security-zap-waf-remediation.md). |
| Nuclei | 55 min max de scan, 2 req/s, conditions CVE restreintes à la pile servie. | Produire la preuve d’une exécution **complète**, nombre de modèles chargés, statut, couverture et éventuel WAF 429 ; aucun doublon de planning ni contournement. |
| WAF | Configuration active Vercel relue le **04/12** : SQLi/XSS/RCE et générique en `log`, Bot Protection en `challenge`, aucune règle de débit. [Compose #450](https://github.com/AlbanAndrieu/nabla-compose/pull/450) fusionnée (tests/contrôle de plan seulement). | Éligibilité du forfait (`payment_required` connu), plan importé vérifié dans Garage, revue de la règle 300/60/IP et validation financière avant tout apply, puis recette 429/403/Preview et rollback. **Aucun apply automatique**. |

Commandes canoniques, dans l’ordre correspondant au périmètre :

```bash
just docs-audit                  # 11 IDs BB-xx, ordre approuvé, tests négatifs
just nuclei-zap-parity-test
just zap-report-privacy-test
just waf-snapshot-test
just workflow-audit
just p0
just quality
```

### Contrôles supplémentaires sans accès aux pièces brutes

```bash
# BB-02 : rapports ZAP déjà expurgés, jamais les sorties JSON brutes du scan
node --test unit-tests/zapSafeComparison.test.mjs
node scripts/security/compare-zap-safe-sarif.mjs \
  "$OLD_MINIMIZED_SARIF" "$NEW_MINIMIZED_SARIF" --strict

# BB-01 : uniquement les métadonnées des documents physiquement publics
node --test unit-tests/publicDocumentsInventory.test.mjs
just public-documents-inventory
node --test unit-tests/reactLegacyStyleOwnership.test.mjs  # BB-10
# Option explicite, sur poste privé seulement ; crée un manifeste non versionné :
just public-documents-review-manifest
```

La sortie ZAP ne contient que les IDs numériques HIGH/MEDIUM et les deltas ;
un compteur inférieur n'est **pas** une preuve de correction. L'inventaire
public ne lit aucun contenu : il prépare une **revue humaine distincte** sans
changer les accès ni les URL du site.

Le DAST Production doit rester à trafic borné (hook ZAP 1 req/s), rapport privé minimisé, rétention courte. L’actif ne cible qu’une Preview explicitement autorisée, jamais la Production. Le collecteur DefectDojo inter-dépôts doit être revu après le renommage `production-dast.yml` → `master-dast.yml` ([références ZAP/WAF](security-zap-waf-remediation.md), [ingestion](security-defectdojo-ingestion.md)).

## Autres critères sans duplication des tâches

- **React (BB-03/05/11)** : comparer le contenu de revue avec les anciennes pages accessibles (cartes, contacts ARF, 13 courriels juridiques approuvés), les quatre locales, la version imprimée et les liens ; les citations et correspondances juridiques ne doivent pas être retraduites ou réécrites automatiquement.
- **Cutover (BB-04)** : vérifier les barrières de confidentialité, FinOps, SEO, WCAG et le [runbook de bascule](homepage-react-cutover.md), puis GO séparé. Jamais de redirection depuis une simple migration de code.
- **Pièces/NRE/accès (BB-01/06/07)** : revue humaine des pièces, `data/nre-evidence.public.json`, estimations vs preuve attestée, accès Docling/OpenRAG entièrement privé et tests 401/403.
- **FinOps/a11y/refactoring (BB-08/09/10)** : mesurer CPU sur données Vercel Usage réelles, tester 320 px/200 % et impression sur tous les moteurs, refactoriser CSS/`homeAudienceCopy.mjs`/politiques seulement après tests de parité ; les archives `public/` et `public/wireframe.css` ne sont pas des styles de base pour de nouvelles pages.

## Propriétaires des procédures

[Roadmap générale](roadmap.md) · [Exploitation](operations.md) · [Commandes et scripts](script-ownership.md) · [Vercel Usage](vercel-finops.md) · [NRE](nre-visit-ledger.md) · [Publication](publication-redaction.md) · [Archives](archive/roadmap-loop-through-2026-12-02.md).

**Pas de validation inventée : les statuts historiques sont horodatés et les contrôles nouveaux doivent être constatés sur le SHA réellement publié.**
