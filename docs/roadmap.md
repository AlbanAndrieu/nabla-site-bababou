# Roadmap générale — Site Bababou

**État réconcilié le 5 décembre 2026 (20 h, Europe/Paris).** Ce fichier est la **seule source de priorités BB-xx** ; la [roadmap d’ingénierie](engineering-roadmap.md) fixe les preuves de réception, sans backlog concurrent. La livraison des passes précédentes reste documentée dans les [archives de novembre–décembre](archive/roadmap-loop-through-2026-12-02.md) et [archives antérieures](archive/roadmap-through-2026-11-13.md).

## Règles d’interprétation des statuts

**CODED** = code présent dans un commit ; **TESTED** = contrôle exécuté sur une cible et un SHA identifiés ; **DEPLOYED** = version effectivement servie et vérifiée ; **ACCEPTED** = recette/GO explicite. **MERGED**, `skipped`, `IN_PROGRESS`, `NOT_RUN`, `BLOCKED` et une CI verte sur un ancien SHA **ne prouvent aucune réception actuelle**. Les statuts ne s'infèrent pas les uns des autres.

Les pages historiques et les pièces approuvées restent accessibles : ni suppression/caviardage, ni redirection, ni changement de `/`, ni changement WAF/forfait sans décision indépendante. `/home-preview` reste la surface de recette non indexable.

## Situation vérifiée — preuves récentes (05/12)

| Domaine | Faits observés | Limite / action |
| --- | --- | --- |
| **P0 · CI `master`** | **Résolu le 07/12 (TESTED)** : le mode Git de `scripts/ci/release-tag-bridge.mjs` est `100755`. Deux runs `CI (Quality and Security)` `master` successifs : [#47888349031](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47888349031) sur `2cb12f5d` puis [#47889225704](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47889225704) sur `e0f7cd37`. Historique : [#47548076552](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47548076552) FAIL sur `b960e769` (hook `check-shebang-scripts-are-executable`). | Aucune. `OWASP ZAP Preview` #47889432906 est `skipped` (scan Preview exact-SHA non exécuté), ce n'est ni un échec ni une preuve : le DAST Preview reste NOT_RUN. |
| **DAST Production** | [05/12 #47548153408](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47548153408) **PASS H0 M5 L4 I6**, même nombre de MEDIUM que les [02/12](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46957163033) et [04/12](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47347374873). | **5 MEDIUM non qualifiées** : CSP `10055×3`, divulgation/code `10099×1`, SRI `90003×1`. Une baisse M6 → M5 depuis le 29/11 n'est pas une preuve de correction ; artefact ancien absent. |
| **Nuclei / SCA / Trivy** | Bornes de scan Nuclei et restriction de modèles déjà codées ; [30/11 #46449516294](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46449516294) **TIMEOUT** avant restriction. Dernier Quality `master` rouge. | Scan Nuclei **complet après restriction : NOT_RUN/non attesté**. Conserver SAST/SCA/Trivy et leur couverture, sans la réduire pour passer. |
| **React / Preview** | PR [#270](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/270), [#291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291), [#294](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/294) fusionnées ; [05/12 Playwright #47548153349](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47548153349) : **smoke Production PASS, étape Preview SKIPPED**. | La recette éditoriale/UI, les quatre langues, 6 cartes Home + 7 Abduction, l'accessibilité et l'impression sur **Preview exact-SHA** restent à accepter. |
| **WAF Vercel** | Dernière lecture `active` des **04–05/12** : bots `challenge`, groupes SQLi/XSS/RCE `log`, aucune règle de débit. Code Terraform [nabla-compose #450](https://github.com/AlbanAndrieu/nabla-compose/pull/450) fusionné. | **BLOCKED `payment_required`** : code ≠ règle appliquée. Pas d'activation, de montée de forfait ou de `deny` sans arbitrage. |
| **FinOps** | Vercel Billing Charges du **04/12** pour 30 jours : `404 costs_not_found` ; aucun export fiable de CPU/mémoire/invocations. | **NOT_MEASURED** ; documenter période, équipe, unités, budgets 50/75/90 %, puis décider du WAF et du GO React. |
| **Agents / dette** | PR [#300](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/300) **Draft** : [38 tests hermétiques PASS](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47550813963) sur `44712254`, mais Quality générale **SKIPPED** en Draft. | Benchmarks GPT-4.1 / GPT-5.3-Codex / Claude, coûts mesurés et activation LiteLLM **NOT_RUN**. Aucune réception multi-modèle ni déploiement. |

## Backlog unique — nouvel ordre du propriétaire : A → B → E → D → C

**Nouvel ordre approuvé le 5 décembre 2026 : A (BB-02) → B (BB-03/09/05/11) → E (BB-10) → D (BB-01/06/07) → C (BB-08), puis BB-04 (décision de bascule, NO-GO).** Les 11 identifiants restent inchangés. L'ordre est contrôlé par `just docs-audit` et `roadmap-id-contract.mjs`. BB-04 est à sa place **décisionnelle**, **pas** exécutable avant BB-01/02/03/08/09 et GO distinct. Les autres prérequis peuvent progresser en parallèle.

| ID | Périmètre canonique | État au 05/12 | Prochaine preuve de sortie |
| --- | --- | --- | --- |
| **BB-02** | CI, ZAP, Nuclei, WAF, SAST/SCA/Trivy | **PARTIEL · P0 CI ROUGE · WAF BLOCKED** | Faire repasser Quality `master` sur nouveau SHA et confirmer deux PASS successifs ; qualifier les 5 MEDIUM ZAP, Nuclei complet, WAF et couverture contrôlés. Le pont de tags de la PR #299 est **CODED** ; la PR #300 a été fusionnée ; Quality `master@cc04b693` est **FAIL** (formatage EOF de deux workflows et npm global hors verrouillage signalé par zizmor). Le correctif est dans la PR Draft #302, en attente de preuve CI. Stack candidate Next.js 16.5.0 / React 19.3.1 / next-intl 4.16.3, lock npm régénéré : recette applicative complète exigée. |
| **BB-03** | Accueil React et parité des contenus | **MERGED · CONTRATS CARTES/A11Y CODED · RECETTE PARTIELLE** | Contrat hors ligne `unit-tests/homeCardsRecette.test.mjs` (6+7 cartes, 4 langues, ancres/images/textes/liens, noms accessibles et focus clavier) ; recette sur Preview exact-SHA : 6 cartes Home et 7 Abduction, liens, images, footer, 4 langues, impression, anciennes URL et non-indexation. |
| **BB-09** | WCAG 2.2 AA, responsive, i18n, SEO, PDF | **PARTIEL** | Quatre langues, 320 px/200 % de zoom, clavier/focus, axe, trois moteurs, impression et SEO sur SHA ciblé. |
| **BB-05** | Contacts et personnes contactées React | **MERGED · REDIRECTION NON AUTORISÉE** | Parité `public/arf.json`, clavier, contacts, liens historiques ; accepter les redirections séparément. |
| **BB-11** | Archives autorités et documents externes | **MERGED · RECETTE PARTIELLE** | Parité des 13 messages, liens, impression et footer ; pas de « Request a copy » si page approuvée publique ; GO distinct des redirections. |
| **BB-10** | Dette React/CSS, scripts et agents | **CONTRATS CODED/TESTED · VALIDATION RUNTIME PARTIELLE** | Garder le contrat anti-CSS legacy ; PR #300 en Draft (38 tests stdlib PASS, Quality SKIPPED). Mesurer 3 modèles, coûts/jetons, fiabilité, corriger les hotspots après parité. **PT-01 — NOT_RUN** : intégrer pass-triage ([moteur principal](https://github.com/AlbanAndrieu/nabla-openclaw/blob/master/scripts/coder/devbox-pass-triage.py) ; [contrat d'extensions et déploiement](https://github.com/AlbanAndrieu/nabla-openclaw/pull/57)) ; extraire les contrôles propres à Bababou (P0, confidentialité, Quality master, publication) de `scripts/agent/pass_triage.py` en extension. Parité hermétique et gates existantes au SHA exact avant wrapper/retrait, sans modifier l'ordre A → B → E → D → C. [décision factory SF-04/SF-05](https://github.com/AlbanAndrieu/nabla-openclaw/pull/58) : OpenHands Community privé sur Talos, workers isolés Workstation ; clones temporaires sans documents familiaux/archives, secrets ni production Vercel ; parité PT-01 et garde de publication avant toute bascule. |
| **BB-01** | Classification des documents publics/privés | **INVENTAIRE CODED · APPROBATION REQUISE** | `just public-documents-inventory` et manifeste local `0600` si choisi, puis maintien/caviardage/retrait **pièce par pièce**. Aucune édition automatique. |
| **BB-06** | NRE et registre probatoire | **PARTIEL** | Vérifier `data/nre-evidence.public.json`, week-ends, exceptions attestées, estimations d'heures et quatre traductions ; aucun fait inventé. |
| **BB-07** | Accès documentaire privé Docling/OpenRAG | **NON ACTIVÉ** | Cloudflare Access/MFA et ACL par pièce, vérification JWT, 401/403, révocation, non-cache public et décision d'ouverture. |
| **BB-08** | FinOps, budget Vercel et garde-fous | **NOT_MEASURED · BLOCKED** | Export officiel sur 30 jours (CPU, mémoire, invocations, coûts, équipe/unité), alertes 50/75/90 % et estimation du coût WAF. |
| **BB-04** | Bascule de `/` vers React | **NO-GO** | BB-01/02/03/08/09, SEO/canonical/hreflang, rollback testé et **GO explicite** avant bascule. |

## Ordre de réalisation retenu — A → B → E → D → C (sans second backlog)

**Priorité préalable commune :** rétablir Quality `master` (**BB-02/P0**), sans désactiver de contrôle. Les axes ci-dessous sont **désormais ordonnés A → B → E → D → C**, conformément à la décision du propriétaire ; les chantiers correspondent aux identifiants du tableau précédent.

| Choix | Chantier directeur et objectif tangible | Exécutable sans GO de publication ? | Principal bloqueur |
| --- | --- | --- | --- |
| **A — Sécurité (proposition par défaut)** | **BB-02** : corriger/qualifier CSP–code–SRI, finaliser la preuve Nuclei et stabiliser ZAP/Trivy | **Oui, en partie** | WAF tarifé et couverture Nuclei non attestée |
| **B — React et accessibilité** | **BB-03 + BB-09 + BB-05/11** : parité visuelle, i18n, impression, WCAG, liens historiques, rapport d'écarts | **Oui, sans redirection** | Preview/exécution navigateur et validation éditoriale |
| **E — Agents et dette technique** | **BB-10** : réception réelle GPT-4.1/Codex/Claude, budget LiteLLM et refactoring React/CSS ciblé | **Tests offline : oui** | Runner Workstation/LLM réellement accessibles |
| **D — Registre et documents** | **BB-01 + BB-06 + BB-07** : inventaire, cohérence probatoire et étude d'accès privé | **Audit seulement** | Revue des documents, privacy et décisions juridiques |
| **C — Coûts et décision WAF** | **BB-08 + BB-02** : 30 jours Usage Vercel, seuils et étude rate limit/forfait | **Lecture seule : oui** | Export Vercel et droit de modification du forfait |

**Non éligible sans GO : BB-04**, la bascule du site public. Une PR fusionnée ne vaut pas acceptation de la confidentialité, des contenus, du coût ni du rollback.

## Exécution sans duplication

La [roadmap technique](engineering-roadmap.md) porte les critères exacts et commandes. Les tâches closes ou remplacées restent dans les archives, **pas** dans un nouveau tableau d'actions. L'arbitrage du 5 décembre 2026 modifie l'ordre des axes et le contrat des 11 IDs ; toute modification ultérieure exigera un nouvel arbitrage explicite.

[Exploitation](operations.md) · [Scripts canoniques](script-ownership.md) · [ZAP/WAF](security-zap-waf-remediation.md) · [FinOps](vercel-finops.md) · [Parité React](homepage-migration-parity.md) · [Bascule / rollback](homepage-react-cutover.md) · [NRE](nre-visit-ledger.md) · [Publication sûre](publication-redaction.md) · [Archives](archive/roadmap-loop-through-2026-12-02.md).

**Aucun retrait de document, achat de forfait, application Terraform WAF, fusion de PR ou modification de `/` n'est autorisé par cette consolidation.**

## CRYPTO-01 / H13 — TLS edge
- Inventorier protocoles/suites/certificats et PQ KEX via le profil TLS public [Compose](https://github.com/AlbanAndrieu/nabla-compose/pull/542) ; preuve par hostname, pas de scan SSH ni d'origine interne depuis CI. Smoke production avec HTTPS canonique et TLS >=1.2 ; vérifier CA/SAN, aucun flag insecure.
- Vercel gère l'edge ; auditer et signaler les écarts, sans modifier WAF, forfait ou publication. Tests négatifs TLS1.0/1.1 et preuve hybride distincte de signature. Runtime NOT_RUN.

## BB-02 / SAST-01 — scan de code uniquement (08/12)

P1 dans l'axe A existant : réutiliser le [contrat commun SARIF / pilote Compose #559](https://github.com/AlbanAndrieu/nabla-compose/pull/559), sans nouveau scanner CI ni collecteur et sans changer A → B → E → D → C. Avant le pilote, construire un clone/corpus **source-only** excluant archives, pièces, documents familiaux, données personnelles et fichiers sensibles à la source; vérification confidentialité indépendante obligatoire. Aucun rapport SARIF brut, code ou prompt privé transmis à un modèle externe; patch limité au code et Draft vérifiée. Maintenir les gates actuels. Aucun changement de contenu, redirection ou publication. Recette synthétique et test négatif confidentialité ; scanner réel, import, L2/L3 et runtime NOT_RUN.

Cible « Renovate du code source » : [OASIS SARIF 2.1.0 Errata 01](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) et [schéma officiel épinglé](https://github.com/oasis-tcs/sarif-spec/blob/1742a253eb654bf8a4ed7c60eaef7412b2c23553/sarif-2.1/schema/sarif-schema-2.1.0.json) privilégiés pour rapports SAST, baselines et fixes. P1 : exploiter le CLI central `validate`/`baseline` uniquement sur corpus de code préqualifié, hors documents et archives; les quatre états SARIF ne constituent pas une autorisation de clôture. Fixes déterministes puis IA locale, patch borné au code, SHA, tests et rescan après revue. Aucun flux SARIF/code/prompts vers un fournisseur externe, aucun rapport en ligne. Runtime NOT_RUN.
