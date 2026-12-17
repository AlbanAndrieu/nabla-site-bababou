# Roadmap générale — Site Bababou

**État factuel réconcilié le 13 décembre 2026 (`master@07bcbdf9`, GitHub ; PR #316 fusionnée).** L'ordre du propriétaire approuvé le 5 décembre reste A → B → E → D → C, sans nouvel arbitrage implicite. Ce fichier est la **seule source de priorités BB-xx** ; la [roadmap d’ingénierie](engineering-roadmap.md) fixe les preuves de réception, sans backlog concurrent. La livraison des passes précédentes reste documentée dans les [archives de novembre–décembre](archive/roadmap-loop-through-2026-12-02.md) et [archives antérieures](archive/roadmap-through-2026-11-13.md).

## Règles d’interprétation des statuts

**CODED** = code présent dans un commit ; **TESTED** = contrôle exécuté sur une cible et un SHA identifiés ; **DEPLOYED** = version effectivement servie et vérifiée ; **ACCEPTED** = recette/GO explicite. **MERGED**, `skipped`, `IN_PROGRESS`, `NOT_RUN`, `BLOCKED` et une CI verte sur un ancien SHA **ne prouvent aucune réception actuelle**. Les statuts ne s'infèrent pas les uns des autres.

Les pages historiques et les pièces approuvées restent accessibles : ni suppression/caviardage, ni redirection, ni changement de `/`, ni changement WAF/forfait sans décision indépendante. `/home-preview` reste la surface de recette non indexable.

## Situation réconciliée — derniers contrôles au 13/12

| Domaine | Faits observés | Limite / action |
| --- | --- | --- |
| **P0 · CI `master`** | **CLOS le 13/12 — 2 Quality SUCCESS sur SHA distincts** : la régression [#49124694297](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49124694297) sur `a7977abb` (`QG_AUTOFIX_REQUIRED`) a été réparée par la PR #316. [Quality #49130485953](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49130485953) **SUCCESS** sur `d4b976ff`, puis [Quality #49142269683](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49142269683) **SUCCESS** sur `7dd20ee5` ; deux derniers runs `master` réussis. | Critère `AGENTS.md` satisfait ; le [Post-merge follow-up #49124736258](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49124736258) ne constitue pas un run Quality. Contrôle Workstation précédent `just p0` 298/298 (SHA antérieur), sans réception Preview ou WAF implicite. |
| **DAST Production** | [12/12 #48972288265](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/48972288265) **SUCCESS** sur `e2b25704` : le journal du job indique « Production ZAP passed **H0 M5 L3 I6** » (M5 inchangé depuis le 05/12 ; L4 → L3). [05/12 #47548153408](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47548153408) : **H0 M5 L4 I6** (historique). | **Qualifié le 14/12 (Workstation, lecture seule)** : les trois artefacts assainis [#48972288265](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/48972288265) (12/12), [#49392993788](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49392993788) et [#49402370462](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49402370462) (14/12, `62b0887e`) ont un SARIF **identique** (SHA-256 `290435f8…`) : **H0 M5** = CSP `10055×3`, `10099×1`, SRI `90003×1`. Les cinq MEDIUM **persistent**, aucun n'est corrigé. Cause code connue : seule une CSP de base est appliquée (`base-uri`, `object-src`, `frame-ancestors`, `form-action`) ; la CSP complète est en `Report-Only` (`next.config.mjs`). Passer `script-src`/`style-src` en mode appliqué change le comportement de production : **non fait**, recette Preview exact-SHA requise. Preview DAST distinct et non reçu. |
| **Nuclei / SCA / Trivy** | PR [#307](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/307) **MERGED** le 11/12 : précontrôle fail-closed, bornes et marqueurs de scan. Le [timeout du 30/11](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46449516294) est historique. | **Scan Nuclei complet sous restriction (`-rl 2 -c 1`, #289) : prouvé le 07/12** par [Security deep #47851370657](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47851370657) **SUCCESS** sur `c4519238` (job Nuclei de 30 min pour 60 autorisées, résumé émis seulement après scan complet assaini ; Trivy, CodeQL et Semgrep SUCCESS). **14/12** : le [run planifié #49389030836](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49389030836) a échoué au préflight (`WAF_BLOCKED`, Bot Protection en `challenge`), sans scan. **16/12** : [Security deep #49901074846](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49901074846) **SUCCESS** sur `b81eb583` (préflight 2xx par le secret d'automatisation Vercel, #330 ; Nuclei, Semgrep, Trivy, CodeQL SUCCESS en 30 min). SARIF assaini : **0 résultat** medium/high/critical sur les templates bornés (borne de couverture, pas preuve d'absence de vulnérabilité). |
| **React / Preview** | PR [#270](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/270), [#291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291), [#294](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/294) fusionnées ; [Playwright #48972288337](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/48972288337) **SUCCESS** le 12/12 sur `e2b25704`. [ZAP Preview #48972288266](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/48972288266) **SKIPPED**. | Réception Preview **exact-SHA** des 7 cartes Home + 7 Abduction, quatre langues, WCAG, liens, footer, impression/PDF et anciennes URL ; aucun GO éditorial ou bascule de `/` déduit des merges. |
| **WAF Vercel** | Dernière lecture `active` des **04–05/12** : bots `challenge`, groupes SQLi/XSS/RCE `log`, aucune règle de débit. Code Terraform [nabla-compose #450](https://github.com/AlbanAndrieu/nabla-compose/pull/450) fusionné. | **BLOCKED `payment_required`** : code ≠ règle appliquée. Part code vérifiée le 14/12 : audit de snapshot en lecture seule `scripts/security/vercel-waf-snapshot-audit.mjs`, 7/7 tests unitaires PASS hors ligne ; relecture runtime NOT_RUN (proxy devbox), parqué dans le runbook (DÉCISION propriétaire). Pas d'activation, de montée de forfait ou de `deny` sans arbitrage. |
| **FinOps** | **MESURÉ le 13/12** (lecture seule, `vercel usage`, équipe `albanandrieus-projects`, plan **Hobby**, 30 jours glissants du 13/11 au 12/12, fuseau Los Angeles) : Active CPU **3,33 h / 4 h = 83,3 %** (alban 1,92 h, **bababou 1,30 h**, checklist 0,11 h, apache 0) ; requêtes CDN 404 701 / 1 M (40,5 %) ; invocations 92 020 / 1 M (9,2 %) ; Fast Origin Transfer 1,87 / 10 Go ; Fast Data Transfer 6,35 / 100 Go ; mémoire provisionnée 12,4 / 360 Go·h. Dépassement **bloqué** (pas de surcoût en $). Le `404 costs_not_found` du 04/12 concernait les coûts, pas l'usage. | Seuil 75 % franchi (INVESTIGATE) ; CPU moyen 0,113 h/j, **0,054 h le 12/12** après #312 : tendance, **pas preuve** (déploiement non vérifié), remesurer à J+3. Alertes 50/75/90 % non prouvées. **Décision du propriétaire le 13/12 : rester en Hobby, aucun achat.** WAF : `payment_required` inchangé (non relu), aucune décision. |
| **Agents / dette** | PR [#300](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/300) **MERGED** : 38 tests hermétiques réussis sur l'ancien SHA `44712254`, Quality générale SKIPPED en Draft. | Benchmarks GPT-4.1 / GPT-5.3-Codex / Claude, budgets et activation LiteLLM **NOT_RUN**. Réutiliser les contrats d'agents, ne pas multiplier les moteurs de triage. |

| **Contrats transverses** | [Compose #582](https://github.com/AlbanAndrieu/nabla-compose/pull/582) **MERGED** : E/S privées et identité de scans CTEM communes ; [FastAPI #532](https://github.com/AlbanAndrieu/fastapi-sample/pull/532) **MERGED** le 13/12 : relais signé `inactive` opt-in et CI de PR réussie. | **H17 → H05 → H13** dans le portefeuille Compose : réception sur SHAs *déployés* non démontrée ; Cloud compatible **avant** activation TrueNAS du relais. Pas de nouveau chantier BB. |

## Backlog unique — nouvel ordre du propriétaire : A → B → E → D → C

**Nouvel ordre approuvé le 5 décembre 2026 : A (BB-02) → B (BB-03/09/05/11) → E (BB-10) → D (BB-01/06/07) → C (BB-08), puis BB-04 (décision de bascule, NO-GO).** Les 11 identifiants restent inchangés. L'ordre est contrôlé par `just docs-audit` et `roadmap-id-contract.mjs`. BB-04 est à sa place **décisionnelle**, **pas** exécutable avant BB-01/02/03/08/09 et GO distinct. Les autres prérequis peuvent progresser en parallèle.

| ID | Périmètre canonique | État au 13/12 (dernière preuve) | Prochaine preuve de sortie |
| --- | --- | --- | --- |
| **BB-02** | CI, ZAP, Nuclei, WAF, SAST/SCA/Trivy | **PARTIEL · Quality `master` VERTE 2/2 (13/12) · #307 MERGED · WAF BLOCKED** | P0 Quality clos : runs #49130485953 et #49142269683 SUCCESS sur SHA distincts. MEDIUM ZAP **qualifiés le 14/12** : persistants (M5, SARIF identique sur trois runs), la correction passe par la CSP appliquée (Report-Only aujourd'hui), à recetter sur Preview exact-SHA ; Nuclei complet **postérieur à #307/#310** : job SUCCESS le 16/12 (#49901074846), SARIF assaini à 0 résultat ; conserver SAST/SCA/Trivy. WAF Vercel : dernier constat `payment_required` (04–05/12), pas de règle de débit prouvée appliquée ; la CI ne vaut pas recette WAF. |
| **BB-03** | Accueil React et parité des contenus | **MERGED · CONTRATS CARTES/A11Y CODED · RECETTE PARTIELLE** | Contrat hors ligne `unit-tests/homeCardsRecette.test.mjs` (7+7 cartes, 4 langues, ancres/images/textes/liens, noms accessibles et focus clavier) ; recette sur Preview exact-SHA : 7 cartes Home et 7 Abduction, liens, images, footer, 4 langues, impression, anciennes URL et non-indexation. |
| **BB-09** | WCAG 2.2 AA, responsive, i18n, SEO, PDF | **PARTIEL** | Quatre langues, 320 px/200 % de zoom, clavier/focus, axe, trois moteurs, impression et SEO sur SHA ciblé. |
| **BB-05** | Contacts et personnes contactées React | **MERGED · REDIRECTION NON AUTORISÉE** | Parité `public/arf.json`, clavier, contacts, liens historiques ; accepter les redirections séparément. |
| **BB-11** | Archives autorités et documents externes | **MERGED · RECETTE PARTIELLE** | Parité des 13 messages, liens, impression et footer ; pas de « Request a copy » si page approuvée publique ; GO distinct des redirections. |
| **BB-10** | Dette React/CSS, scripts et agents | **CONTRATS CODED/TESTED · VALIDATION RUNTIME PARTIELLE** | Garder le contrat anti-CSS legacy ; PR #300 fusionnée (38 tests stdlib PASS sur l'ancien SHA, Quality SKIPPED dans la PR Draft). Mesurer 3 modèles, coûts/jetons, fiabilité (plafond dur **20 USD au total** autorisé le 13/12, à faire appliquer par LiteLLM avant tout appel ; aucun appel lancé), corriger les hotspots après parité. **PT-01 — NOT_RUN** : intégrer pass-triage ([moteur principal](https://github.com/AlbanAndrieu/nabla-openclaw/blob/master/scripts/coder/devbox-pass-triage.py) ; [contrat d'extensions et déploiement](https://github.com/AlbanAndrieu/nabla-openclaw/pull/57)) ; extraire les contrôles propres à Bababou (P0, confidentialité, Quality master, publication) de `scripts/agent/pass_triage.py` en extension. Parité hermétique et gates existantes au SHA exact avant wrapper/retrait, sans modifier l'ordre A → B → E → D → C. [décision factory SF-04/SF-05](https://github.com/AlbanAndrieu/nabla-openclaw/pull/58) : OpenHands Community privé sur Talos, workers isolés Workstation ; clones temporaires sans documents familiaux/archives, secrets ni production Vercel ; parité PT-01 et garde de publication avant toute bascule. |
| **BB-01** | Classification des documents publics/privés | **INVENTAIRE CODED · APPROBATION REQUISE** | `just public-documents-inventory` et manifeste local `0600` si choisi, puis maintien/caviardage/retrait **pièce par pièce**. Aucune édition automatique. |
| **BB-06** | NRE et registre probatoire | **PARTIEL** | Vérifier `data/nre-evidence.public.json`, week-ends, exceptions attestées, estimations d'heures et quatre traductions ; aucun fait inventé. |
| **BB-07** | Accès documentaire privé Docling/OpenRAG | **NON ACTIVÉ** | Cloudflare Access/MFA et ACL par pièce, vérification JWT, 401/403, révocation, non-cache public et décision d'ouverture. |
| **BB-08** | FinOps, budget Vercel et garde-fous | **MESURÉ 30 j (équipe, Hobby) : CPU 83,3 % · DÉCISION 13/12 : rester Hobby, aucun achat** | Remesurer à J+3 l'effet de #312 (`vercel usage --breakdown daily`), prouver les alertes 50/75/90 % ; WAF non décidé (`payment_required` non relu). |
| **BB-04** | Bascule de `/` vers React | **NO-GO** | BB-01/02/03/08/09, SEO/canonical/hreflang, rollback testé et **GO explicite** avant bascule. |

## Ordre de réalisation retenu — A → B → E → D → C (sans second backlog)

**Précontrôle P0 clôturé le 13/12 :** les deux derniers runs Quality `master` sont réussis sur des SHA distincts (`d4b976ff` et `7dd20ee5`). Le formatage ayant échoué dans #49124694297 est réparé par #316 ; les scans H13, l'accessibilité Preview et la réception WAF restent des étapes séparées. Les axes ci-dessous conservent **A → B → E → D → C** sans nouvel arbitrage.

| Choix | Chantier directeur et objectif tangible | Exécutable sans GO de publication ? | Principal bloqueur |
| --- | --- | --- | --- |
| **A — Sécurité (proposition par défaut)** | **BB-02** : corriger/qualifier CSP–code–SRI, finaliser la preuve Nuclei et stabiliser ZAP/Trivy | **Oui, en partie** | WAF tarifé et couverture Nuclei non attestée |
| **B — React et accessibilité** | **BB-03 + BB-09 + BB-05/11** : parité visuelle, i18n, impression, WCAG, liens historiques, rapport d'écarts | **Oui, sans redirection** | Preview/exécution navigateur et validation éditoriale |
| **E — Agents et dette technique** | **BB-10** : réception réelle GPT-4.1/Codex/Claude, budget LiteLLM et refactoring React/CSS ciblé | **Tests offline : oui** | Runner Workstation/LLM réellement accessibles |
| **D — Registre et documents** | **BB-01 + BB-06 + BB-07** : inventaire, cohérence probatoire et étude d'accès privé | **Audit seulement** | Revue des documents, privacy et décisions juridiques |
| **C — Coûts et décision WAF** | **BB-08 + BB-02** : 30 jours Usage Vercel, seuils et étude rate limit/forfait | **Lecture seule : oui** | Export Vercel et droit de modification du forfait |

**Non éligible sans GO : BB-04**, la bascule du site public. Une PR fusionnée ne vaut pas acceptation de la confidentialité, des contenus, du coût ni du rollback.

## Exécution sans duplication

La [roadmap technique](engineering-roadmap.md) porte les critères exacts et commandes. **Dépendance externe distincte** : Compose [H17 → H05 → H13](https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/roadmap-portfolio.md), avec #582 et FastAPI #532 fusionnées ; aucun déploiement ou contrat runtime accepté par inférence. L'ordre BB A → B → E → D → C n'est pas remplacé par le portefeuille homelab. Les tâches closes ou remplacées restent dans les archives, **pas** dans un nouveau tableau d'actions. L'arbitrage du 5 décembre 2026 modifie l'ordre des axes et le contrat des 11 IDs ; toute modification ultérieure exigera un nouvel arbitrage explicite.

[Exploitation](operations.md) · [Scripts canoniques](script-ownership.md) · [ZAP/WAF](security-zap-waf-remediation.md) · [FinOps](vercel-finops.md) · [Parité React](homepage-migration-parity.md) · [Bascule / rollback](homepage-react-cutover.md) · [NRE](nre-visit-ledger.md) · [Publication sûre](publication-redaction.md) · [Archives](archive/roadmap-loop-through-2026-12-02.md).

**Aucun retrait de document, achat de forfait, application Terraform WAF, fusion de PR ou modification de `/` n'est autorisé par cette consolidation.**

## CRYPTO-01 / H13 — TLS edge
- Inventorier protocoles/suites/certificats et PQ KEX via le profil TLS public [Compose](https://github.com/AlbanAndrieu/nabla-compose/pull/542) ; preuve par hostname, pas de scan SSH ni d'origine interne depuis CI. Smoke production avec HTTPS canonique et TLS >=1.2 ; vérifier CA/SAN, aucun flag insecure.
- Vercel gère l'edge ; auditer et signaler les écarts, sans modifier WAF, forfait ou publication. Tests négatifs TLS1.0/1.1 et preuve hybride distincte de signature. Runtime NOT_RUN.

## BB-02 — convergence de l'accès Nuclei Vercel (15/12)

CODED : Nuclei reprend le secret GitHub `VERCEL_AUTOMATION_BYPASS_SECRET`
du projet, comme ZAP. Préflight HTTPS sur www, échec si secret absent,
authentification Nuclei 3.11.1 par fichier privé `-sf` limité au domaine
exact, redirections désactivées et en-tête expurgé. Pas de fallback vers
`X-Nabla-Scan-Token`, pas de nouvelle règle WAF, ni de secret dans Garage.
Le jeton natif reste révocable et couvre tous les déploiements du projet :
ne jamais le partager avec Alban ou FastAPI.

TESTED le 16/12 (déclenchement manuel autorisé par le propriétaire) :
[Security deep #49901074846](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49901074846)
**SUCCESS** sur `b81eb583`. Le secret GitHub existe (nom vérifié, valeur non
lue), le préflight a répondu 2xx, puis Nuclei, Semgrep, Trivy et CodeQL sont
SUCCESS en 30 min. Les gardes du job (marqueurs WAF/429/402, templates
chargés > 0) ont passé. Le SARIF assaini (artefact `nuclei-master-49901074846`,
lu après téléchargement) contient **0 résultat** : borne de couverture
(templates `cve,misconfig,exposure` medium et plus, sans `intrusive`), pas
preuve d'absence de vulnérabilité. **Non démontré** : la non-divulgation du
jeton au-delà des contrôles du workflow.

La règle WAF `bypass` de [Compose #632](https://github.com/AlbanAndrieu/nabla-compose/pull/632)
(fusionné) et sa variable `nuclei_waf_bypass_token` sont abandonnées : ne pas
les appliquer, les retirer dans une PR Compose dédiée. Le WAF reste
`payment_required`, inchangé.
Tests ciblés : `node --test unit-tests/nucleiPreflight.test.mjs unit-tests/nucleiZapPipelineParity.test.mjs unit-tests/nucleiVercelAuth.test.mjs`.

## BB-02 / SAST-01 — scan de code uniquement (08/12)

P1 dans l'axe A existant : réutiliser la [spécification OASIS SARIF](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) pour les résultats SAST et les [marqueurs d'attribution Compose #559](https://github.com/AlbanAndrieu/nabla-compose/pull/559) pour le CTEM, sans nouveau scanner CI ni collecteur et sans changer A → B → E → D → C. Avant le pilote, construire un clone/corpus **source-only** excluant archives, pièces, documents familiaux, données personnelles et fichiers sensibles à la source; vérification confidentialité indépendante obligatoire. Aucun rapport SARIF brut, code ou prompt privé transmis à un modèle externe; patch limité au code et Draft vérifiée. Maintenir les gates actuels. Aucun changement de contenu, redirection ou publication. Recette synthétique et test négatif confidentialité ; scanner réel, import, L2/L3 et runtime NOT_RUN.

Cible « Renovate du code source » : [OASIS SARIF 2.1.0 Errata 01](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) et [schéma officiel épinglé](https://github.com/oasis-tcs/sarif-spec/blob/1742a253eb654bf8a4ed7c60eaef7412b2c23553/sarif-2.1/schema/sarif-schema-2.1.0.json) privilégiés pour rapports SAST, baselines et fixes. P1 : exploiter le CLI central `validate`/`baseline` uniquement sur corpus de code préqualifié, hors documents et archives; les quatre états SARIF ne constituent pas une autorisation de clôture. Fixes déterministes puis IA locale, patch borné au code, SHA, tests et rescan après revue. Aucun flux SARIF/code/prompts vers un fournisseur externe, aucun rapport en ligne. Runtime NOT_RUN.
