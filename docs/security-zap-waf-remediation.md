# ZAP, CSP, SRI et WAF — Bababou

Révision du 17 novembre 2026 ; état WAF Vercel relu le 21 novembre 2026. Cette page documente **les alertes encore visibles**, les corrections progressives et les risques de blocage WAF. Elle ne contient ni requête HTTP brute, ni cookie, ni URL de pièces familiales.

## Mise à jour des preuves — 4 décembre 2026

- [DAST Production du 2 décembre, run #46957163033](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46957163033) : job **success** sur la branche `master`, synthèse de production expurgée **H0 / M5 / L4 / I6** (ligne `Production ZAP passed` du journal GitHub). Le relevé du 29 novembre était **H0 / M6 / L4 / I6**. Une diminution du nombre d'alertes ne démontre ni suppression d'une vulnérabilité ni couverture complète : comparer les identifiants des **SARIF minimisés** avant de clore un finding. Aucune URL d'instance ni contenu brut ne doit être publié.
- [DAST Production du 4 décembre, run #47347374873](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47347374873) : job **success** sur `master@83c8ee26`. Les SARIF minimisés des 2 et 4 décembre ont été lus après validation du schéma : chacun contient **H0 / M5**, répartis en `10055 × 3`, `10099 × 1` et `90003 × 1`. GitHub ne liste plus l'artefact du 29 novembre. La cause de la baisse de M6 à M5 reste à établir. Traiter le CORS `10098` comme une piste historique à vérifier si une preuve exploitable en revue interne est disponible.
- [DAST Production du 14 décembre, runs #49392993788 et #49402370462](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49402370462) : artefacts assainis lus depuis la Workstation (3 fichiers par run, rien de brut), SARIF **identique** à celui du 12/12 [#48972288265](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/48972288265) (SHA-256 `290435f8…`) : **H0 / M5**, `10055 × 3`, `10099 × 1`, `90003 × 1`. Les cinq MEDIUM **persistent** ; aucun n'est corrigé. Cause code connue : `next.config.mjs` n'applique qu'une CSP de base (`base-uri`, `object-src`, `frame-ancestors`, `form-action`) et garde la CSP complète en `Report-Only`. Appliquer `script-src`/`style-src` modifie la production : recette Preview exact-SHA et décision du propriétaire requises, rien n'est modifié ici. Aucun scan actif n'a été lancé.
- Lecture API Vercel `active` du **4 décembre** : `firewallEnabled=true`, `bot_protection=challenge`, `gen/sqli/xss/rce=log`, `rules=[]`, `ips=[]`. La configuration déployée n'applique donc **aucun blocage OWASP ni limite personnalisée**. La [PR Compose #450](https://github.com/AlbanAndrieu/nabla-compose/pull/450), déjà fusionnée, contient la séparation entre rate limiting et OWASP avec contrôles statiques/plan ; elle n'atteste aucun déploiement. Le précédent refus `payment_required` reste bloquant sans validation du forfait.
- Le diagnostic détaillé ci-dessous comporte des **observations historiques** du 17 au 29 novembre. Ne pas traiter les exemples historiques de `NOT_RUN` comme des relevés en temps réel ni relancer un scan pour obtenir une simple confirmation documentaire.

## BB-02 — Comparaison reproductible des SARIF expurgés

L'outil `scripts/security/compare-zap-safe-sarif.mjs` accepte **uniquement**
les rapports minimisés déjà validés par le schéma strict du producteur
`render-zap-safe-report.mjs`. Il ne lit jamais un rapport ZAP brut, ne publie
aucun chemin, cookie, URL, contenu HTTP ou message libre et ne modifie aucun
finding de la base de suivi.

```bash
node --test unit-tests/zapSafeComparison.test.mjs

# Exécuter uniquement sur deux artefacts déjà expurgés et décompressés
# dans un espace privé (les paramètres sont des chemins locaux).
node scripts/security/compare-zap-safe-sarif.mjs \
  "$OLD_MINIMIZED_SARIF" "$NEW_MINIMIZED_SARIF" --strict
```

La sortie indique seulement les règles numériques HIGH/MEDIUM, le décompte
précédent/courant et le delta. Un nouveau finding rend `--strict` non nul ;
une baisse devient `LOWER_COUNT_UNVERIFIED`, **jamais** « vulnérabilité
corrigée ». Une identité des comptes `UNCHANGED` ne prouve pas la couverture
des mêmes URLs, ni une meilleure détection. Les rapports du 02/12 et 04/12
sont concordants (H0/M5), mais celui du 29/11 n'est plus accessible via les
artefacts GitHub relevés ; **la différence M6 → M5 ne peut pas être attribuée**.

## Preuves exact-SHA

- [Production DAST #44163310324](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/44163310324), SHA `d2367a7d0a88d32bbab5947028adbb31c02fc134` : ZAP **exit 0**, JSON valide, SARIF minimisé présent, **H0 / M4 / L4 / I5**. Un job vert sous la politique `WARN` n'est pas une remédiation.
- SARIF ne contient que les identifiants de règles **10038, 10098, 10099, 90003** : pas de réponses, de chemins, de cookies ni d'instances exploitables. Chaque suppression de finding exige une nouvelle preuve locale; ne jamais inventer de diagnostic HTTP.
- [Production DAST #44080102456](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/44080102456) retrouve les mêmes quatre catégories. ZAP Preview était `SKIPPED` le 17/11 ; aucun scan actif n'a été lancé par ces corrections.

## Matrice de remédiation

| Alerte | Mesure appliquée dans le code | Limite / preuve de clôture |
| --- | --- | --- |
| **10038 CSP absente** | `next.config.mjs` émet une CSP **enforced** minimale : `base-uri 'self'`, `object-src 'none'`, `frame-ancestors 'none'`. Politique complète distincte `Content-Security-Policy-Report-Only` pour revue legacy. | L'interdiction des scripts inline n'est **pas** appliquée. Établir la liste des dépendances, vérifier les retours, préférer nonce/hash et tester Next SSG. Un en-tête présent n'est pas une CSP XSS complète. |
| **10098 CORS** | Aucun `Access-Control-Allow-Origin: *` ajouté; contrat source vérifie Next, API de démonstration et fallback 404. | Le signal peut venir du CDN, d'un asset ou d'une réponse de passerelle. Reproduire **localement** avec origine non autorisée, requête préflight et credentials, puis corriger la couche exacte. Aucun bypass CORS global. |
| **10099 divulgation de code** | Les tests Preview `tests/source-disclosure.spec.ts` refusent `.git`, `.env`, workflows, scripts et code Python. La phrase de l'accueil historique reste inchangée. | Ancien faux positif éditorial plausible ; non acquitté sans l'instance brute revue en environnement de confiance. Si une vraie réponse source en 200 est reproduite : **P0**. |
| **90003 SRI** | `scripts/security/audit-external-sri.mjs` impose SRI aux fournisseurs immuables déjà présents dans les deux pages HTML approuvées. | Cloudflare Turnstile et l'annonce Better Stack sont **dynamiques sans SRI** : exceptions explicites, pas un PASS. Google Translate et outils analytics chargés dynamiquement : inventorier avant durcissement et envisager hébergement local lorsque le fournisseur le permet. |

Les règles `10038/10098/10099/90003` restent `WARN` jusqu'à vérification des occurrences exactes; **aucune** n'est mise à `IGNORE`. ZAP signale en plus les bibliothèques vulnérables (`10003`), cookies SameSite (`10054`) et faiblesses CSP (`10055`) si les add-ons disponibles produisent ces alertes. Leur absence n'est pas la preuve qu'un contrôle a eu lieu.

### Convergence du producteur SARIF depuis Site Alban — 22/11/2026

Reprise ciblée de la minimisation fail-closed de [Site Alban #236](https://github.com/AlbanAndrieu/nabla-site-alban/pull/236) dans `scripts/security/zap-safe-report.mjs`, **sans copier le producteur HIGH-only** : Bababou conserve les identifiants de règles **HIGH et MEDIUM** (les quatre `WARN` encore ouverts doivent rester visibles).

- JSON source borné à **8 Mo**, **1 à 20 sites**, **2 000 alertes par site** ; sortie SARIF bornée à **1 Mo**, créée exclusivement en `0600` sans écraser un artefact préexistant.
- Chaque site doit correspondre à une origine HTTPS publique approuvée (`www.bababou.com`, `bababou.com` ou `bababou.albandrieu.com`), sans chemin, requête, identifiant ou port non HTTPS ; tout écart échoue **avant la création de l'artefact**.
- Les identifiants de règles MEDIUM/HIGH sont exclusivement numériques. L'export conserve leurs identifiants et niveaux, mais jamais les URLs d'instances, corps/headers HTTP, messages libres ou pièces familiales. **Pas d'upload brut**.
- `node --test unit-tests/zapSafeReportProducer.test.mjs unit-tests/productionDastHttp402.test.mjs` couvre filtrage, schéma, confidentialité, permission des fichiers, HTTP 402 et blocage WAF. Un échec de validation est une **erreur de producteur**, pas « 0 vulnérabilité ».

Le producteur ne traite que le DAST de **production** : une Preview Vercel dispose d'alias dynamiques et son contrôle exact-SHA demeure dans `.github/workflows/zap-preview.yml`. Aucun assouplissement du host-check Preview, de la politique `.zap/rules.tsv` ni des protections Vercel.

**Hardening preflight du 22 novembre 2026 :** les workflows `master-dast.yml`, `zap-preview.yml` et `playwright.yml` reconnaissent désormais **toute mitigation explicite** `x-vercel-mitigated` (y compris `deny`) et HTTP 429 comme `COVERAGE_BLOCKED`, avant la branche « authentification échouée ». Les précontrôles Preview arrêtent les tentatives d'authentification si Vercel retourne HTTP 402 ; Playwright refuse également HTTP 4xx/5xx inattendus. Les en-têtes de mitigation ne sont jamais recopiés bruts dans les outputs GitHub ou les logs. Contrat source : `unit-tests/vercelMitigationGates.test.mjs` (suite Node 24 non exécutée). `scripts/security/vercel-waf-snapshot-audit.mjs` refuse un `ENFORCED` si d'autres CRS/managed rules sont actifs ou si des IP overrides sont présents.

**Validation locale ciblée :** 18 tests Node 22.16.0 réussis sur une copie strictement identique aux blobs GitHub (scripts WAF/ZAP/smoke et tests unitaires). Ni `just quality`, ni le DAST réel, ni le déploiement, ni la réception navigateur n'ont été exécutés. Les quatre alertes ZAP moyennes restent ouvertes.

## Protection de la pipeline ZAP contre le WAF

Le hook `scripts/security/zap-rate-limit-hook.py` impose **1 requête/seconde** au niveau du réseau ZAP, uniquement sur `www.bababou.com` ou un hôte exact `*.vercel.app`. Le crawl passif est porté à **2 minutes** mais les scans restent limités à 5 minutes de démarrage/attente (`-T 5`) et 15/20 minutes par job. En cas de Rate Limit add-on manquant, la pipeline **échoue sans scanner**.

Un précontrôle détecte HTTP `429` et `x-vercel-mitigated: challenge`, et le scan repère les signaux de checkpoint dans la sortie **privée du runner**. Le statut est **FAIL/coverage blocked**, jamais `PASS` ni finding logiciel. Le bypass Vercel OIDC/protection ne désactive pas les protections DDoS ou les rate limits déclenchés durant une attaque.

**Important :** le scan actif peut générer des requêtes dangereuses. Il reste séparé, uniquement sur une Preview explicitement autorisée, jamais en Production. Aucune augmentation du nombre d'appels actifs dans les workflows automatiques.

### État réellement actif du WAF — lecture API du 21/11/2026

Lecture de configuration `active` du projet `nabla-site-bababou` (`prj_9eUAYmWQtHFIRKIOBYsumhU3QLU0`) : `firewallEnabled=true`, `managedRules.bot_protection={active:true,action:challenge}`, CRS `gen`, `sqli`, `xss`, `rce` actifs avec action **`log` uniquement** ; `rules=[]`, `ips=[]`. Les autres catégories CRS retournées sont inactives. Le `updatedAt` rapporté est le **4 août 2026** : lecture actuelle de la configuration active, et non preuve d'événements WAF récents. **Aucune règle SQLi/XSS/RCE n'est attestée en `deny`, et aucune règle personnalisée de rate limiting n'est présente.** Ne pas confondre détection et blocage.

Avant activation : récupérer les événements Firewall Observability (période, actions, catégories, 429/challenge), exclure les faux positifs, vérifier les impacts sur scanners/robots/utilisateurs légitimes, utiliser le module Terraform **déjà fusionné** dans `nabla-compose` via la [PR #433](https://github.com/AlbanAndrieu/nabla-compose/pull/433) ; son `import` Garage, son `plan` et son `apply` restent **NOT_RUN** d'après la roadmap Compose. Ne jamais créer un second WAF ni remplacer des règles existantes. Conserver un snapshot exploitable pour rollback et un journal de décision ; revue des capacités et coûts du plan courant. Le HCL existant demande `deny` pour SQLi/XSS/RCE et une règle de débit `deny` 300/60 s/IP : **c'est l'état cible du code et non une configuration appliquée**. Toute expérimentation préalable en journalisation ou activation partielle exige un `plan` HCL explicite et une revue des différences. Le mode `log` n'est pas un contrôle bloquant. Aucune règle de production n'a été changée par cette revue.

### IaC et validation sans duplication — BB-02 / Compose H04

**Autorité unique :** [`nabla-compose/terraform/vercel-waf/main.tf`](https://github.com/AlbanAndrieu/nabla-compose/blob/master/terraform/vercel-waf/main.tf) et [runbook d'import/apply](https://github.com/AlbanAndrieu/nabla-compose/blob/master/terraform/vercel-waf/README.md). La [PR Compose #433](https://github.com/AlbanAndrieu/nabla-compose/pull/433) a été fusionnée : **CODED, NOT_APPLIED**. Le module vise SQLi/XSS/RCE en `deny`, `gen` en `log`, anti-bot en `challenge` et **une seule règle de rate limit** sur `www.bababou.com`, `bababou.com` et `bababou.albandrieu.com`, jamais `*.vercel.app`.

**Licence mise à jour (21/11) :** la [documentation historique des managed rulesets](https://vercel.com/docs/vercel-firewall/vercel-waf/managed-rulesets) mentionne **Enterprise** ; le [changelog du 19 novembre 2026](https://vercel.com/changelog/priority-projects-now-in-public-beta) ouvre également OWASP sur **Pro + Priority Projects (bêta)**, option annoncée à **200 USD/projet/mois**, avec inspection OWASP facturée séparément. Le [rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) reste disponible sur tous les plans dans les limites du forfait. La réponse `get_team` du 21/11 ne divulgue pas le forfait ni l'éligibilité à OWASP : **ENTITLEMENT_UNVERIFIED**. Ne pas provoquer d'upgrade payant ni promettre que les actions `deny` seront acceptées. Sur Hobby, l'accès à OWASP géré n'est pas démontré ; si l'offre ne le permet pas, décider d'une protection alternative après étude, sans pseudo-règles regex non vérifiées. Ne pas activer Priority sans accord financier explicite.

**Recette applicative locale (sans API, sans CI supplémentaire) :**

```bash
umask 077
# Capturer le JSON WAF active uniquement sur une workstation autorisée,
# dans un fichier temporaire privé hors dépôt : aucun log HTTP brut dans Git.
just waf-snapshot-test
just waf-snapshot-inventory /chemin/prive/waf-active.json
just waf-snapshot-verify /chemin/prive/waf-active.json
```

`inventory` retourne 0 pour un JSON valide mais déclare `NOT_A_SECURITY_GATE`. `verify` retourne **2** tant que le blocage SQLi/XSS/RCE, le bot challenge, `gen=log` et le rate limit exact ne sont pas attestés ; **1** si le snapshot est absent ou mal formé. Les sorties sont réduites à des indicateurs : ni domaine individuel, ni expression de règle, ni données personnelles. Une structure API inconnue est **UNVERIFIED**, jamais convertie en PASS. Ces vérifications ne remplacent ni les tests navigateur ni la preuve d'événements WAF réels. L'appel `get_active_attack_status` du 21/11 a renvoyé `anomalies=[]` : ce n'est **pas** une preuve d'absence de faux positifs.

**Séquence d'activation :** (1) droits et forfait, événements + faux positifs et budget ; (2) import de l'existant dans le Garage de Compose et `plan` sans destruction ; (3) approbation spécifique du diff ; (4) activation contrôlée, smoke FR/EN/DE/NO et vérification 403/429, ZAP ≤1 req/s et coûts ; (5) rollback IaC et relecture de la configuration active. Aucun bypass global des IP GitHub Actions, et aucun scan actif ZAP en production.

### Nuclei — accès Bot Protection par le secret d'automatisation Vercel (remplace la décision du 15/12/2026)

**CODED, NOT_RUN, WAF de production inchangé.** Le run planifié du 14/12 s'est arrêté au préflight (`WAF_BLOCKED` : Bot Protection en `challenge`). Le contournement par en-tête `X-Nabla-Scan-Token` et règle WAF personnalisée (secret `NUCLEI_WAF_BYPASS_TOKEN`, [Compose #632](https://github.com/AlbanAndrieu/nabla-compose/pull/632)) a été **abandonné** : #330 l'a remplacé par l'identité d'automatisation native du projet Vercel, déjà utilisée par ZAP.

- **Workflow** ([`nuclei-public.yml`](../.github/workflows/nuclei-public.yml), anciennement `security-deep.yml`) : le préflight et le scan Nuclei lisent le secret GitHub `VERCEL_AUTOMATION_BYPASS_SECRET` et envoient `x-vercel-protection-bypass` à `www.bababou.com` seulement (fichier d'authentification privé `-sf` limité au domaine, en-tête expurgé). Secret absent : échec explicite `NUCLEI_AUTOMATION_SECRET_MISSING`, scan `NOT_RUN`. Aucun fallback vers l'ancien en-tête.
- **Aucune règle WAF à créer** : la règle `bypass` et la variable `nuclei_waf_bypass_token` de #632 ne servent plus. **Ne pas faire d'`apply` de ce plan** ; retirer la règle et la variable de Compose dans une PR dédiée (propriétaire).
- **Risque résiduel** : le secret natif couvre tous les déploiements du projet et reste révocable ; ne jamais le partager hors de ce dépôt. Rotation en cas de doute.
- **Recette `NOT_RUN`** : vérifier que le secret GitHub existe (sans afficher sa valeur), lancer `nuclei-public.yml` au SHA exact : le préflight doit répondre en 2xx. Tant que ce run n'a pas eu lieu, aucune absence de finding Nuclei ne doit être déduite.

## Critères de GO

- Exécuter `node --test unit-tests/legacy-sri-contract.test.mjs`, `node --import tsx --test unit-tests/securityHeaders.test.ts unit-tests/zap-preview-workflow-contract.test.ts unit-tests/security-pipeline-contract.test.ts`, l'analyse YAML, `npm run build` et les contrôles de confidentialité au SHA exact.
- Vérifier sur la Preview puis en production : CSP en-tête réel, absence de violation bloquante, CORS sur l'origine suspecte, absence d'exposition source, SRI des assets immuables. Pour la migration CSP : contrôler les 4 langues, les archives HTML et le checkout sans altérer le contenu juridique.
- Exécuter le DAST passif et contrôler le rapport minimisé, les nouvelles règles `10003/10054/10055`, les réponses WAF et les compteurs, puis classer individuellement les quatre alertes historiques. Les raw logs restent runner-local et sont détruits.
- Pas de bascule homepage, de suppression d'archive, de changement WAF production ni de fermeture de BB-02 en l'absence de preuves.

Références : [Vercel Rate Limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting), [Vercel Automation Bypass](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation), [ZAP Rate Limit](https://www.zaproxy.org/docs/desktop/addons/network/options/ratelimit/), [ZAP baseline](https://www.zaproxy.org/docs/docker/baseline-scan/).

## Parité Site Alban #338 — Nuclei et ZAP (23/11/2026)


- **Nuclei :** le job hebdomadaire `nuclei-public` (sur `master`) vit depuis le 20/12/2026 dans son propre workflow `.github/workflows/nuclei-public.yml` (décision du propriétaire) et a été retiré de `security-deep.yml` : un seul cron, aucun appel doublé. Reprise de [Site Alban #338](https://github.com/AlbanAndrieu/nabla-site-alban/pull/338) : binaire v3.11.1 contrôlé SHA-256, jeton éphémère GitHub pour mise à jour des templates, exigence d'un vrai fichier `.yaml/.yml` et `-t "$NUCLEI_TEMPLATE_DIR"` explicite. `NUCLEI_TEMPLATES_UNAVAILABLE`, erreur de scan et réponse WAF/402/429 sont **INCOMPLETE**, jamais des findings négatifs.
- **Périmètre Bababou :** cible canonique `https://www.bababou.com`, seulement templates HTTP `misconfig,exposure` et CVE limitées à la pile servie (Next.js, Node.js, Vercel, React : `-tc`, environ 1 200 modèles et 1 800 requêtes ; la liste complète des CVE, environ 8 600 requêtes, dépassait la borne de 55 min à 2 req/s le 30/11), exclusion `dos,fuzz,bruteforce,intrusive`, 2 req/s, une concurrence, zéro retry, jamais de scan actif ZAP en production. Le parcours Nuclei ne s'authentifie pas, n'envoie aucun secret applicatif ni formulaire d'accès familial ; les autres domaines ne sont pas scannés automatiquement.
- **Confidentialité :** le producteur `scripts/security/nuclei-safe-report.mjs` valide `www.bababou.com`, `bababou.com` et `bababou.albandrieu.com`, mais ne publie **que l'ID de template et la sévérité** ; HIGH/CRITICAL et MEDIUM restent visibles contrairement au collecteur HIGH-only Alban. Les titres, les URLs, les corps et les logs HTTP restent sur le runner puis sont effacés. Artefact `nuclei-master-<run_id>` au format SARIF uniquement, rétention 3 jours ; pas de données brutes et pas de nouveau collecteur DefectDojo.
- **ZAP :** l'export `zap-production-safe-<run_id>` conserve le SARIF Bababou avec ses règles MEDIUM/HIGH et propose également `zap-production-safe.html` et `zap-production-summary.md`. Ce HTML est calculé **uniquement depuis le SARIF minimisé** par `render-zap-safe-report.mjs`, avec schéma strict, IDs numériques, CSP locale et sortie en `0600`. Les rapports ZAP bruts et la collecte demeurent hors artefact ; scanner, exact-SHA, throttling 1 req/s, WAF et statuts de couverture inchangés.
- **Validation demandée :** `just nuclei-zap-parity-test`, `just zap-report-privacy-test`, `just workflow-audit`, `just quality`, puis contrôle des artefacts du prochain run master/DAST exact-SHA. **Code écrit, exécution CI/DAST et artefacts futurs NOT_RUN** : aucun scan forcé, aucun changement WAF, aucun budget GitHub Actions supplémentaire dans cette session. Priorité suivante : triage des quatre MEDIUM historiques ZAP et mesure des métriques Vercel.

Exclusions : le fichier `.nuclei/ignore-templates.txt` (format repris d'Alban #338) est initialement vide. Toute exception future doit avoir une justification humaine, une règle précise et une échéance ; la syntaxe est validée avant toute invocation Nuclei et une exclusion mal formée provoque `NUCLEI_EXCLUSION_INVALID`. Des listes globales de sévérités/tags exclues sont interdites.


### Incident ZAP des 23–24 novembre 2026 : suppression des fichiers privés

Les runs Production DAST [45274527831](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/45274527831) et [45408977261](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/45408977261) ont franchi le préflight, exécuté ZAP et publié un SARIF expurgé, **mais ont échoué pendant le nettoyage** : Python créait sous le volume privé un `__pycache__` dont l'UID du runner ne pouvait effacer le `.pyc`. Le statut Git `Production DAST` ne tenait pas compte de cet échec, et a pu indiquer `success` alors que le job était rouge. Ce n'est pas une vulnérabilité applicative.

Correctif porté dans la PR #288, après réconciliation avec #287 : `PYTHONDONTWRITEBYTECODE=1` transmis **aux deux exécutions Docker** (préflight et scan) de **Production et Preview** ; `cleanup` identifié comme étape de sécurité obligatoire ; statut GitHub `error` et blocage de la quality gate si les traces privées ne sont pas supprimées. Les rapports HTML/SARIF et le rate limit restent inchangés. **Validation post-correctif** : [Production DAST #46088592058](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46088592058), du 28/11/2026, statut `success`, étape de nettoyage et publication du statut toutes deux réussies. Les 7 alertes MEDIUM restent ouvertes et doivent être qualifiées séparément.

### Limite distincte : ZAP Full Scan actif sur Preview

Le workflow manuel `.github/workflows/zap-active-preview.yml` utilise toujours `zaproxy/action-full-scan` avec un `artifact_name`. À la différence du ZAP **passif** de Production/Preview, l'action tierce peut publier ses rapports complets dans les artefacts GitHub Actions. Le scan est déjà soumis à une approbation manuelle explicite et un SHA Preview vérifié ; **ne pas l'exécuter sur un environnement partageant des données de production**. Avant toute recette de ce scan actif : vérifier les champs HTTP conservés, les droits et la rétention des artefacts, remplacer l'upload automatique par un chemin de preuves approuvé et confirmer une limitation effective du débit. Le présent correctif de nettoyage ne vaut pas homologation du scan actif.

### Intervention BB-02 du 28 novembre 2026 — remédiation ciblée et Nuclei

**Preuve avant correctif** : [ZAP Production #46088592058](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46088592058), SHA `976576756a19299fa65991a5a137f14b6991d6cd` : scanner et rapports PASS, **H0 M7 L4 I6**. L'artefact SARIF minimisé conserve les IDs : `10055×4`, `10098×1`, `10099×1`, `90003×1`. Il **n'inclut ni les URLs ni les en-têtes HTTP**, donc la cause précise de 10098/10099/90003 ne peut pas être certifiée par cet artefact. **Aucune alerte n'est désactivée ni marquée close**.

- **10055 / CSP** : `next.config.mjs` remplace la candidate **Report-Only** permissive (`script-src/style-src 'unsafe-inline'`, schémas `https:` ouverts pour `img-src` et `connect-src`) par des origines explicitement autorisées et sans `unsafe-*`. Cette politique **n'est pas encore enforced** : elle peut volontairement détecter des violations sur les scripts/styles inline de pages historiques. La CSP minimale en vigueur conserve les restrictions compatibles et ajoute **`form-action 'self'` en mode enforced**, après vérification de l'absence de formulaires externes dans les pages analysées. Une CSP réellement bloquante nécessite un audit et une recette navigateur FR/EN/DE/NO et des hashes/nonces approuvés.
- **90003 / SRI** : retrait du chargement **Turnstile inutile sur `public/index.html`**, qui ne contient aucun formulaire Turnstile ; mise à jour de l'inventaire React/legacy et des tests de SRI. Les CDN statiques jQuery, Bootstrap, Popper restent épinglés avec SRI. **Better Stack `announcement.js` reste volontairement dynamique et non épinglable** : la suppression du widget ou le remplacement par un composant local fait l'objet d'une décision fonctionnelle séparée. Ne pas inventer de hash pour un script changeant.
- **10098 / CORS** : aucune directive `Access-Control-Allow-Origin: *` dans le code Next ou l'API ; le test Playwright Preview envoie une origine tierce non approuvée et rejette wildcard/réflexion/credentials sur `/`, `/en` et `/api/hello`. Les réponses CDN/Vercel doivent être diagnostiquées sur l'instance d'origine avant de qualifier la correction. Ne pas ajouter de politique CORS globale.
- **10099 / PHP source** : le site est Next.js, sans source PHP publié par le code examiné. Le test Preview étend la liste des chemins protégés à `/index.php`, `/info.php`, `/wp-config.php`, `/composer.json`, `/vendor/composer/installed.json`. Un retour HTTP 200 serait une **anomalie à investiguer**, pas une exception ZAP. Il n'y a pas de preuve que le warning historique soit un véritable fichier PHP.
- **Nuclei** : [Security Deep #45195552723](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/45195552723), 23 novembre, avait chargé **4 885 templates**, puis avait été annulé sur le timeout de 15 minutes. Le job hebdomadaire existant passe à **60 minutes**, avec `timeout(1)` bornant la commande à **55 minutes**, `-rl 2 -c 1 -timeout 5 -retries 0` inchangé, statistiques internes toutes les 60 secondes et vérification positive du nombre de templates chargés. Tout exit `124/137`, erreurs de scan, mitigation WAF ou absence de preuve = **INCOMPLETE**, jamais zéro finding. Les données brutes restent locales au runner et sont nettoyées.
- **Recette requise avant fusion** : `just nuclei-zap-parity-test`, `node --import tsx --test unit-tests/securityHeaders.test.ts`, `node --test unit-tests/homepageRuntimeParity.test.mjs unit-tests/legacy-sri-contract.test.mjs`, `just workflow-audit`, puis Playwright Preview (incluant `tests/source-disclosure.spec.ts`) et nouveau ZAP en production **après** déploiement. Aucun scan supplémentaire n'est déclenché par cette branche ; prochaine planification Nuclei à recevoir.

**Résultat de cette intervention : CODED / NOT_DEPLOYED / RUNTIME_NOT_VERIFIED**. Ne pas prétendre avoir supprimé toutes les 7 alertes MEDIUM avant un vrai rerun. Le dépôt GitHub étant **public**, les rapports HTTP bruts ne doivent pas être publiés dans ses artefacts.

### Diagnostic numérique des variantes ZAP — PR #289

ZAP regroupe plusieurs variantes distinctes sous l'identifiant `10055` ([table de référence ZAP](https://www.zaproxy.org/docs/alerts/10055/)). Les quatre occurrences MEDIUM `10055` du 28/11 ne prouvent **pas** qu'il s'agit d'une directive wildcard ou d'une directive sans fallback ; ces variantes ne figuraient pas dans le SARIF minimisé. Le nouveau `scripts/security/zap-rule-triage.mjs` effectue dans la même exécution Production DAST, **avant nettoyage**, une agrégation stricte par `pluginid / alertRef` numérique (ex. `10055-4`, `10055-13`). Les titres, chemins, données HTTP, réponses, cookies et détails privés ne sont jamais émis, et l'export SARIF/HTML destiné à DefectDojo reste inchangé. En cas d'input inattendu, le résumé échoue en mode fail-closed sans journaliser les preuves. Test : `node --test unit-tests/zapRuleTriage.test.mjs` ; intégration dans `test:unit` et `test:agent-local`.

**Ventilation locale du 02/12/2026 (passe 3)** : ZAP 2.17.0 baseline passif (règles `.zap/rules.tsv`) contre `next start` local au SHA `16f6c60` ; rapport brut supprimé après lecture. 10098 ne se reproduit pas en local : il vient de la couche CDN/Vercel, pas du code.

| alertRef | Occurrences locales | Cause établie | Décision |
| --- | --- | --- | --- |
| `10055-4` / `10055-5` / `10055-6` | 3 chacune (`/`, `/for-fathers.html`, `/people-contacted.html`) | La CSP **appliquée** n'a ni `default-src`, ni `script-src`, ni `style-src` ; ZAP traite l'absence comme wildcard et `unsafe-inline`. | Corriger en appliquant la CSP candidate après recette navigateur FR/EN/DE/NO et nonces/hashes Next : **NOT_RUN**. |
| `10099` | 2 (`/`, `/index.html`) | Faux positif : le texte éditorial « for parents in difficulty: » ressemble à une boucle Python. | Garder `WARN` ; pas d'`IGNORE` sans décision du propriétaire. |
| `90003` | 5 | Better Stack `announcement.js` (exception dynamique connue) **et** `<link rel="preload" as="image">` de l'avatar GitHub de `ContactHero` (préchargement React 19 dû à `loading="eager"`). L'hôte `avatars1.githubusercontent.com` n'est pas non plus dans le `img-src` de la CSP candidate. | Arbitrage propriétaire : héberger l'image (une signature manuscrite) dans `public/assets/`, ou accepter. |

**29/12 — durcissement des preuves :** `zap-raw-evidence.mjs` mutualise la validation
du producteur SARIF et du triage. Une sévérité absente, inconnue ou mal typée,
un identifiant MEDIUM/HIGH invalide ou un tableau d'instances malformé font
échouer la production de preuve. Le triage groupe par sévérité/règle/variante,
distingue zéro mesuré et `NOT_MEASURED`, et conserve les agrégats uniquement
dans le Step Summary et le résumé Markdown assaini déjà retenu sept jours.
Un rapport invalide ou absent produit `NOT_MEASURED`, jamais quatre zéros ;
le statut de commit exige une preuve disponible. Les scans planifiés
conservent la gate d'import requise sans publier de statut de commit.
Aucune donnée HTTP brute, URL d'instance ou dépendance supplémentaire.
Validation synthétique locale ; prochain DAST réel et qualification des règles
encore NOT_RUN.

**31/12 — audit SRI (90003) :** le contrôle des deux documents HTML
approuvés utilise maintenant un parseur HTML5 (`parse5` épinglé, dev seulement),
la résolution d'URL du navigateur et une liste de cinq URL/version/empreinte
revues. Le contrôle refuse les nouveaux chemins du même CDN, les empreintes
modifiées ou malformées, CORS non anonyme, bases externes, URL non HTTPS et
scripts SVG externes. Il couvre scripts, feuilles de style et préchargements
script/style, indépendamment de la casse, du quoting ou des entités HTML.
Résultat local : deux sources, sept occurrences épinglées, une exception
dynamique Better Stack toujours ouverte. Les tests vérifient également les
origines explicites de la CSP candidate et de la CSP appliquée aux archives
HTML, sans modifier la politique ni les documents historiques. Contrôle
statique uniquement : aucun téléchargement de contenu tiers, vérification
cryptographique des octets distants, audit du JavaScript dynamique, du CSS
ou recette navigateur/DAST ; le constat 90003 n'est pas clôturé.

**Recette après fusion :** consulter la ventilation numérique lors du prochain run Production DAST, puis confirmer les mesures de remédiation sur les sous-règles exactes. `10098`, `10099` et `90003` demeurent à reproduire sur les réponses de l'environnement cible ; ne pas assimiler l'absence d'URL dans l'artefact expurgé à un acquittement.
