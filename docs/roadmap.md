# Roadmap générale — Site Bababou

**Réconciliée au 5 décembre 2026 après fusion des PR #295 et #296, avec les preuves DAST des 2 et 4 décembre.** Ce document est la **seule source des priorités BB-xx**. La [roadmap d’ingénierie](engineering-roadmap.md) décrit les critères d’acceptation, sans backlog concurrent. Les preuves datées et les anciennes passes sont archivées ([avant le 13 novembre](archive/roadmap-through-2026-11-13.md), [passes novembre–décembre](archive/roadmap-loop-through-2026-12-02.md)).

## Convention de statut

- **MERGED** : code présent sur `master` ; ce n’est ni un déploiement prouvé ni un GO de publication. **PASS** : contrôle terminé avec succès sur le SHA et la cible indiqués. **PARTIEL** : périmètre restant à recetter. **NOT_RUN / IN_PROGRESS / BLOCKED / NO-GO** ne constituent pas des réussites.
- Les sources historiques, archives, NRE et documents juridiques approuvés restent accessibles : ni suppression, ni redirection, ni changement éditorial sans autorisation explicite. L’accueil `/` historique demeure publié ; `/home-preview` est une surface de revue **non indexable**.
- Les décisions de publication, d’accès privé, de hausse de forfait et de déploiement WAF sont distinctes d’une fusion Git.

## État factuel de la livraison

| Lot | Livré et vérifié | Reste ouvert |
| --- | --- | --- |
| React et qualité de livraison | [#270](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/270), [#291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291) et [#294](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/294) **MERGED**. Dernier HEAD #294 `b386aa7e` : [Quality](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46954105163), [Docker](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46954105207), [Node 24](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46954105121), [Playwright](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46955243328) et [ZAP Preview](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46955401748) **PASS**. | À la lecture du 02/12 : [Quality `master@38df8902`](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46956951299) **PASS** (terminé le 02/12) ; le DAST Production demeure un contrôle distinct. Recette éditoriale/impression et GO des redirections restent distincts. |
| ZAP Production | [29/11](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46274112576) : **PASS H0 M6 L4 I6**. [02/12 `master@38df8902`](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46957163033) et [04/12 `master@83c8ee26`](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47347374873) : jobs réussis et SARIF minimisés concordants **H0 M5**. | Qualifier les cinq alertes actives CSP `10055`, code source `10099` et SRI `90003`. GitHub ne liste plus l'artefact du 29/11. La baisse de M6 à M5 reste inexpliquée. |
| Nuclei | Paramétrage 60 min de job, borne 55 min et restriction CVE au périmètre servi intégrés ; contrats présents. | [Scan du 30/11](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46449516294) **TIMEOUT** avant restriction : premier scan hebdomadaire complet **non confirmé**. Vérifier la couverture et le résultat, sans dupliquer la cadence. |
| SAST / SCA / conteneur | CI #294 réussie ; digest Docker/Trivy et correctifs npm intégrés. Remédiations `Pipfile.lock` reprises dans le code. | Surveiller les nouvelles CVE et la fermeture effective des alertes Dependabot ; maintenir Semgrep/CodeQL/Trivy sans filtrer les résultats. |
| WAF Vercel | Lecture `active` les **04–05/12** : pare-feu activé, bots `challenge`, `gen/sqli/xss/rce=log`, **0 règle personnalisée**. Terraform et garde-fou de plan dans [nabla-compose #450](https://github.com/AlbanAndrieu/nabla-compose/pull/450), fusionnée ; code ≠ déploiement. | **BLOCKED (`payment_required`, forfait)** : ni `deny` SQLi/XSS/RCE ni rate limiting en production. Vérifier les droits de l'offre, le plan Garage et les coûts avant toute action ; conserver la vérification en lecture seule et aucun `apply` automatique. |
| FinOps Vercel | Script d’audit et smoke à faible trafic documentés. Lecture Billing Charges du **04/12**, période du 04/11 au 04/12 : **`404 costs_not_found`** ; le schéma Observability ne fournit pas de consommation réelle. | **NOT_MEASURED** : exporter les 30 jours de Fluid Active CPU, mémoire, invocations et coûts depuis Vercel Usage / CLI, avec unités et périmètre d’équipe ; aucune économie à annoncer ([procédure](vercel-finops.md)). |

## Backlog unique — ordre déjà validé

**Ordre de traitement : BB-02 → BB-03 → BB-04 → BB-05 → BB-08 → BB-09, puis BB-01/06/07/10/11.** Ce périmètre est verrouillé par `just docs-audit` (11 IDs et ordre identique dans les deux documents), sans ajouter un second backlog. BB-04 figure à sa place décisionnelle, mais **ne peut pas commencer sa bascule** sans les validations préalables BB-01, BB-02, BB-03, BB-08 et BB-09. Les travaux de ces prérequis peuvent avancer en parallèle.

| ID | Chantier | État au 04/12 | Prochaine preuve de sortie |
| --- | --- | --- | --- |
| **BB-02** | Sécurité CI, ZAP, Nuclei, WAF, SCA | **PARTIEL / WAF BLOCKED ; COMPARATEUR CODED ; TAG_BRIDGE CODED** | Comparer les SARIF **expurgés uniquement** avec `compare-zap-safe-sarif.mjs`, qualifier les 5 MEDIUM ZAP, confirmer un Nuclei complet et vérifier l'éligibilité du WAF. Pont de tags release (legacy numérique > `v*`) corrigé via `scripts/ci/release-tag-bridge.mjs` + `unit-tests/releaseTagBridge.test.mjs` (05/12, commit `9e49fa60`). Ne pas assimiler baisse de compteur et correctif. |
| **BB-03** | Recette React accueil : cartes, footer, images, liens, quatre langues | **MERGED / PASS automatique / RECETTE PARTIELLE** | Vérifier les **6 cartes Home et 7 Abduction**, les quatre langues, images, footer et impression sur le Preview exact-SHA ; consigner les écarts réels. |
| **BB-04** | Bascule de `/` vers l’accueil React | **NO-GO** | BB-01/02/03/08/09, SEO/canonical, rollback vérifié et **GO distinct** avant changement de route. |
| **BB-05** | Contacts et personnes contactées React | **MERGED / GO REDIRECTION ABSENT** | Parité `public/arf.json`, navigation clavier, liens et versions historiques ; décision de redirection explicite. |
| **BB-08** | FinOps et garde-fous Vercel | **NOT_MEASURED / BLOCKED** | Export officiel sur période datée, budgets et seuils 50/75/90 %, sans inférence depuis un test de build. |
| **BB-09** | WCAG 2.2 AA, responsive, i18n, SEO et impression | **PARTIEL** | Audit quatre langues, 320 px / 200 % zoom, trois moteurs, axe, focus, impression et pages historiques. |
| **BB-01** | Classification des pièces publiques et sources privées | **INVENTAIRE MÉTADONNÉES CODED / APPROBATION REQUISE** | Exécuter `just public-documents-inventory`, créer le manifeste privé `0600` seulement après choix explicite, puis décider pièce par pièce du maintien/caviardage/retrait. Aucun traitement automatique. |
| **BB-06** | NRE et registre probatoire | **PARTIEL** | Cohérence `data/nre-evidence.public.json`, week-ends, exceptions attestées, estimations d’heures et traductions ; aucune durée inventée. |
| **BB-07** | Accès documentaire privé Docling/OpenRAG | **NON ACTIVÉ** | Cloudflare Access/MFA, ACL par pièce, validation JWT, 401/403, révocation, non-cache public et GO. |
| **BB-10** | Dette CSS / composants et scripts | **PARTIEL / PROTOCOLE AGENT CODED** | Conserver le contrat CSS. PR #300 : scripts agent SHA/CI et tests hermétiques ; recette modèle×3, coûts réels et intégration LiteLLM **NOT_RUN** hors Workstation. Refactoriser les hotspots après parité sans supprimer `public/wireframe.css`. |
| **BB-11** | Archives des autorités et documents externes | **MERGED / RECETTE PARTIELLE** | Parité stricte des 13 messages, liens documentaires, traduction du chrome, impression et footer ; aucun « Request a copy » si la page publique approuvée est disponible ; GO des redirections. |

## Décisions et dépendances (sans créer un deuxième backlog)

Pour un lot local, exécuter `just p0` puis les contrôles ciblés du chantier. Les
[gates techniques](engineering-roadmap.md) définissent les preuves attendues.

- [ ] **BB-02** : qualifier les cinq alertes MEDIUM dans un environnement approuvé. Le comparateur de SARIF minimisés fournit une comparaison **d'identifiants et de compteurs**, pas une preuve de correction ; l'artefact du 29/11 n'est plus disponible sur GitHub. Confirmer le prochain Nuclei planifié complet.
- [ ] **BB-01 / BB-03 / BB-09** : inventorier les sources documentaires par métadonnées **locales** avant toute décision de publication ; recetter six cartes Home et sept cartes Abduction, impression et WCAG sur le SHA déployé. Aucun contenu n'est modifié automatiquement.
- [ ] **BB-08 / BB-04** : obtenir les métriques FinOps officielles et toutes les validations manquantes avant de demander un GO séparé pour le basculement de l'accueil.
- **Dépendance externe :** vérifier l’éligibilité tarifaire Vercel avant le plan ciblé WAF `nabla-compose`; aucune configuration `deny` ni rate limit n’est appliquée sur la seule foi de la roadmap. Contrôler aussi les consommateurs DefectDojo du workflow renommé `master-dast.yml` dans `nabla-compose`.
- **Décisions réservées :** BB-01 publication documentaire, BB-04 bascule de l’accueil, BB-05/11 redirections, BB-07 ouverture de l’accès privé. Les validations de code ne remplacent pas ces décisions.

## Sources de référence

[Gates techniques](engineering-roadmap.md) · [Exploitation](operations.md) · [Scripts canoniques](script-ownership.md) · [ZAP/WAF](security-zap-waf-remediation.md) · [FinOps](vercel-finops.md) · [Parité React](homepage-migration-parity.md) · [Bascule / rollback](homepage-react-cutover.md) · [NRE](nre-visit-ledger.md) · [Publication sûre](publication-redaction.md) · [Archives](archive/roadmap-loop-through-2026-12-02.md).

**Aucun retrait de document, application Terraform WAF, achat de forfait ou changement de `/` n’est autorisé par cette consolidation.**
