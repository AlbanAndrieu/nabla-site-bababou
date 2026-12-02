# Roadmap générale — Site Bababou

**État vérifié le 29 novembre 2026 — référence `master@1f905da881f585d69d633e6c6562b01791db4926`.** Cette page est le **seul backlog priorisé**. [La roadmap d’ingénierie](engineering-roadmap.md) définit les contrôles de réception, sans réinventer de priorités. Les détails historiques restent accessibles dans [l'archive](archive/roadmap-through-2026-11-13.md) et [la version Git précédente](https://github.com/AlbanAndrieu/nabla-site-bababou/blob/1f905da881f585d69d633e6c6562b01791db4926/docs/roadmap.md).

## Principes de validation

- **MERGED** signifie « code sur `master` », pas « valide en production ». **PASS** exige un run réussi au SHA et sur la cible pertinente. **NOT_RUN**, **BLOCKED** et **NO-GO** ne deviennent jamais implicitement PASS.
- Les documents familiaux, NRE et textes juridiques approuvés ne sont ni réécrits, ni retirés, ni redirigés sans validation de publication explicite.
- L'accueil `/` reste sur la version historique tant que le protocole de [bascule React et retour arrière](homepage-react-cutover.md) n'a pas reçu de GO distinct.

## État de la livraison

| Domaine | Résultat attesté | Suite |
| --- | --- | --- |
| ZAP Production | [29/11 #46274112576](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274112576) : **PASS H0 M6 L4 I6**. MEDIUM : `10055×3`, `10098×1`, `10099×1`, `90003×1`. | Ventilation locale 02/12 : `10055-4/5/6` = CSP appliquée sans `default-src`/`script-src`/`style-src` ; `10099` = faux positif éditorial ; `90003` = Better Stack + avatar `ContactHero` préchargé ; `10098` = couche CDN ([détail](security-zap-waf-remediation.md)). Remédiation CSP **NOT_RUN** (recette navigateur requise) |
| Nuclei | [23/11 #45195552723](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/45195552723) : 4 885 modèles chargés puis annulation. Correctif 60 min/scan borné 55 min [#289](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/289) **fusionné**. | 30/11 #46449516294 : **TIMEOUT** à 55 min malgré #289 (≈8 600 requêtes pour 6 600 possibles). Passe 3 : CVE limitées à la pile servie (`-tc`, ≈1 800 requêtes) **CODED / TESTED contrat** ; premier run complet **NOT_RUN** |
| AppSec / SAST / SCA : Trivy / Semgrep / CodeQL | [23/11 Security Deep #45195552723](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/45195552723) : trois jobs réussis. 62 alertes Dependabot ouvertes, toutes dans `Pipfile.lock` (outillage dev) : Pillow 12.1.1 et `sh` 1.14.3. | **CODED / TESTED local (passe 3)** : Pillow 13.0.0, `gitlint-core` + `sh` 2.4.0 ; fermeture des alertes à constater après fusion |
| CI master | [29/11 #46274033438](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274033438) : **FAIL**, 20 doublons CSS NRE. Post-merge [#46274139798](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274139798) : version npm 11 obsolète. | Corrections dans [PR #291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291), à prouver par CI complète ; aucune quality gate désactivée |
| Vercel / UX | [29/11 smoke production #46274112562](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274112562) : **PASS** ; job Playwright sur Preview **SKIPPED**. | Recette navigateur exact-SHA, quatre locales, impression, mobile et WCAG 2.2 AA |
| Vercel WAF | Configuration **active** relue le 29/11 : Firewall activé ; bots `challenge` ; `gen/sqli/xss/rce=log`, aucune règle personnalisée. GO `deny` donné le 29/11 ; apply ciblé Compose H04 refusé : `payment_required` (OWASP Core Ruleset, y compris la règle de débit seule). Production inchangée. | **BLOCKED (forfait)** : passer le projet en Pro + Priority Projects ou Enterprise, puis relancer le plan ciblé `-target=vercel_firewall_config.bababou` ([runbook](runbooks/2026-11-27-roadmap-loop-state.md)) |
| FinOps | L'API Billing Vercel renvoie `costs_not_found` au 29/11, l'Observability API refuse la requête ; les coûts et CPU ne sont **pas mesurés**. | Mesures officielles Usage : Active CPU, mémoire, invocations, quotas et seuils 50/75/90 % |

## Priorités restant ouvertes

**Ordre de traitement approuvé : BB-02 → BB-03 → BB-04 → BB-05 → BB-08 → BB-09**, puis BB-01/06/07/10/11. L'ordre des travaux ne dispense pas de satisfaire les **conditions BB-01/08/09 avant le GO de BB-04**.

| ID | Travail | Statut / critère de sortie |
| --- | --- | --- |
| **BB-02** | Sécurité, chaîne CI, ZAP/Nuclei, WAF et SCA | **EN COURS** : finaliser #291, CI exacte, six MEDIUM ZAP, premier Nuclei complet, preuves WAF non `log` et rate limiting |
| **BB-03** | Recette de #270 : six cartes, footer, images, liens et FR/EN/DE/NO | **CODE_MERGED / PREVIEW À RECETTER** : Playwright/axe local **168/168** en dev et en build (30/11, `next dev` réparé, copie de revue validée côté confidentialité) ; reste la Preview exact-SHA |
| **BB-04** | Bascule de la homepage historique vers React | **NO-GO** : nécessite BB-02/03 et validations minimales BB-01/08/09, budget, SEO, rollback et approbation explicite |
| **BB-05** | Contacts et personnes contactées sous React | **CODE_MERGED** : parité ARF, clavier, liens et données à vérifier ; redirections non autorisées |
| **BB-08** | FinOps Vercel et garde-fous de budget | **BLOCKED / NOT_MEASURED** : relevés officiels CPU, mémoire, invocations et alertes de seuil nécessaires |
| **BB-09** | WCAG 2.2 AA, navigation, quatre langues, SEO, CSS natif/impression | **PARTIEL** : composants migrés ; recette exacte et contrôle des pages historiques restants |
| **BB-01** | Classification des pièces publiques et sources privées | **APPROBATION REQUISE** : inventaire, risque d'exposition, maintien/caviardage/retrait par pièce |
| **BB-06** | NRE, dates, exceptions de contacts, heures estimées, preuves | **PARTIEL** : revue probatoire et parité des quatre langues ; aucune durée inventée |
| **BB-07** | Accès privé Docling/OpenRAG / Cloudflare Access et MFA | **NON ACTIVÉ** : ACL par pièce, contrôle JWT, absence de cache public, révocation, approbation |
| **BB-10** | Réduction de dette CSS et refactoring des hotspots inter-sites | **EN COURS** : CSS NRE dans #291 ; extractions `homeAudienceCopy.mjs` / `publicPolicies.ts` après tests de parité |
| **BB-11** | Migration juridique des 13 messages et documents externes | **CODE_MERGED / PARITÉ À RECETTER** : texte, citations, impression et footer Contact/Calendly/GitHub avant GO de redirection |

## Documentation et propriétaires

- [Exécution, contrôles et définition de terminé](engineering-roadmap.md) · [Exploitation](operations.md) · [Scripts canoniques](script-ownership.md)
- [Correctifs ZAP / Vercel WAF](security-zap-waf-remediation.md) · [Conformité de publication](publication-redaction.md) · [Accès documentaire](sitewide-document-access.md)
- [Parité de l'accueil React](homepage-migration-parity.md) · [GO/NO-GO](homepage-react-cutover.md) · [NRE](nre-visit-ledger.md)
- [FinOps Vercel](vercel-finops.md) · [Hotspots et comparaison Site Alban](code-hotspots.md) · [Historique](archive/roadmap-through-2026-11-13.md)

**Contrôles avant publication :** `just p0`, `just quality` et tests exact-SHA définis dans la [roadmap d’ingénierie](engineering-roadmap.md).\n\n**Aucun retrait de document, changement de forfait, application Terraform WAF ou bascule de l'accueil n'est autorisé par la simple fermeture d'une PR.**
