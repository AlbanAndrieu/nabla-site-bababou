# Roadmap d’ingénierie — Site Bababou

**Gates techniques réconciliées le 24 décembre 2026 (`master@001f2355`).** Ce document complète l'unique [roadmap des priorités](roadmap.md) : **critères de réception, commandes et preuves**, sans deuxième backlog. Les tâches exécutables des lots migrés sont dans [OpenSpec](../openspec/README.md#correspondance-des-chantiers-restants). Les décisions et preuves anciennes sont dans l'[archive](archive/roadmap-loop-through-2026-12-02.md).

## Chaîne de preuves (ne pas confondre les états)

| Niveau | Ce qu'il démontre | Ce qu'il **ne** démontre **pas** |
| --- | --- | --- |
| **L0 · CODED** | Branch/HEAD, diff, fichiers, scripts et contrôles définis | Exécution locale, déploiement, conformité |
| **L1 · TESTED ciblé** | Tests hermétiques/ciblés réellement exécutés sur SHA et environnement nommés | Qualité globale, couverture DAST, fonctionnement en Production |
| **L2 · Quality** | `just p0`, `just quality` et publication `just publish`, BetterLeaks/privacy/pre-commit/SAST/SCA selon scope | Un job `skipped`, la CI d'un autre SHA ou une exception de qualité |
| **L3 · DEPLOYED/ACCEPTED** | CI `success` exacte, Preview Vercel sur SHA, Playwright/axe, ZAP et smoke/DAST selon cible ; GO utilisateur distinct | Un `MERGED` isolé, une HTML 200 ou un ancien Preview |

Les scénarios locaux à outils manquants conservent **NOT_RUN**, jamais PASS.
Un contrôle CI lancé mais non terminé conserve **IN_PROGRESS**. La politique
`AGENTS.md` interdit tout contournement des vérifications et tout merge
d'agent sans décision.

## Incident P0 préalable — Quality `master` (clos le 13/12, 2/2 SHA distincts)

[Quality #47548076552](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47548076552)
avait échoué le **05/12** sur `master@b960e769` : hook
`check-shebang-scripts-are-executable` sur `scripts/ci/release-tag-bridge.mjs`.

**Réparation livrée :** le fichier est suivi en mode `100755` (hook conservé).
**Preuve (deux derniers runs Quality `master` réussis, SHA distincts) :**
[#47888349031](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47888349031)
sur `2cb12f5d` et
[#47889225704](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47889225704)
sur `e0f7cd37`. Le run intermédiaire #47888240755 (échec, 29 s) précède ce
correctif. Cette réparation du 07/12 reste historique.

**Régression effective le 13/12** : [Quality #49124694297](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49124694297), `master@a7977abb`, **FAIL** après #314 (`QG_AUTOFIX_REQUIRED` sur `unit-tests/workflowDraftBudget.test.mjs`). Réparé par #316 : [Quality #49130485953](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49130485953) **SUCCESS** sur `d4b976ff`, puis [Quality #49142269683](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49142269683) **SUCCESS** sur `7dd20ee5`. Les **deux derniers runs Quality `master` réussis sur SHA distincts** clôturent le P0 selon `AGENTS.md`. Le [Post-merge follow-up #49124736258](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49124736258) ne prouve pas Quality ; la Preview ZAP `skipped` ne vaut pas PASS.

## Incident P0 — compatibilité Node 24 (clos le 25/12)

Quality est verte sur `dab5d1ac` (#51635453373) et `2ecc46f0` (#51617968452), mais [Node 24 #51635453616](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/51635453616) échoue : le hook de chargement CSS de `publicDocumentRender.test.ts` reçoit une source `null` sous 24.11.0, et npm 12.2.1 ne supporte plus ce plancher. Le nouveau contrat est `>=24.15.0 <25 || >=26.0.0 <27`, aligné avec npm (Node 25 exclu) et les portes locales. La PR #363 isole le chargeur CSS asynchrone ; la correction complète conserve le test réel, sans le désactiver. Le triage observe séparément le workflow à filtres de chemins ; son absence sur une PR de maintenance ne vaut pas PASS. Réception exacte : #363 fusionnée sur `6b6d21aa` ; [minimum-runtime #51780658607](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/51780658607) SUCCESS, [Quality #51780658674](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/51780658674) SUCCESS et Quality précédente #51635453373 SUCCESS sur `dab5d1ac`. Les jobs Preview sont SKIPPED ; aucun PASS extrapolé aux trois commits suivants. Aucune action SSH ou demande manuelle au propriétaire.

## Critères par BB-xx — ordre propriétaire A → B → E → D → C

| ID | Critère de sortie factuel |
| --- | --- |
| BB-02 | Quality `master` restaurée sur nouveau SHA + deux derniers runs réussis ; dernier run Node 24 pertinent réussi ; qualification des cinq MEDIUM ZAP, Nuclei complet après restriction, SAST/SCA/Trivy maintenus, WAF mesuré ou blocage forfait explicitement signalé. |
| BB-03 | Recette sur Preview exact-SHA des 7 cartes Home et 7 Abduction, contenu approuvé, liens, images, footer, 4 langues et styles sans réintroduction du CSS legacy. |
| BB-09 | WCAG 2.2 AA, 320 px/200 %, axe, trois moteurs, 4 locales, clavier/focus, impression/PDF et métadonnées SEO sur déploiement nommé. |
| BB-05 | Parité contacts, `public/arf.json`, navigation clavier, liens historiques et approbation indépendante des redirections. |
| BB-11 | Parité des 13 messages et documents externes, liens/ancres, PDF, impression, footer ; décision de redirection explicite. |
| BB-10 | Contrat `reactLegacyStyleOwnership.test.mjs`, refactorings soumis à parité ; PR #300 : tests hermétiques agents, exécution réelle sur GPT-4.1/Codex/Claude au même SHA avec coûts/durées, budget LiteLLM appliqué et reçu séparément. |
| BB-12 | WebMCP chargé seulement si `window.toolManager` existe, lecture même origine `credentials: "omit"`, liste blanche testée en négatif, sources publiques approuvées uniquement ; recette Preview exact-SHA avec et sans WebMCP, GO distinct. |
| BB-01 | Recette synthétique Docling/OpenRAG, puis ingestion privée, étiquette, correspondance avec la source et décision **approuvée pièce par pièce** ; critères dans [classify-source-documents](../openspec/changes/classify-source-documents/specs/document-classification/spec.md). |
| BB-06 | `data/nre-evidence.public.json` cohérent avec week-ends, exceptions attestées, sources et i18n ; estimations distinguées des faits. |
| BB-07 | Cloudflare Access/MFA et ACL, validation `iss/aud/exp`, tests 401/403 et révocation, interdiction de cache public, GO d'ouverture. |
| BB-08 | Export Vercel Usage 30 jours daté, périmètre d'équipe, unités réelles CPU/mémoire/invocations/coûts, seuils 50/75/90 %, budget et droits WAF documentés. |
| BB-04 | BB-01/02/03/08/09 reçus, conformité des URLs/canonical/hreflang, rollback testé et **GO distinct** avant bascule de `/`. |
| BB-13 | Priorité très basse, spécification seule : original inchangé, filigrane lisible et confidentialité, signature OpenPGP du propriétaire vérifiée, chiffrement pour destinataires autorisés, récupération et refus synthétiques ; preuves privées au SHA exact, GO distinct, hors préconditions BB-04. [OpenSpec](../openspec/changes/protect-legal-document-deliveries/tasks.md). |

## Procédures ciblées de réception — sans relancer les scans inutiles

**27/12 :** [Security deep #52093447009](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/52093447009) et #51931234834 sur `aada99f4` : Semgrep, CodeQL et Trivy réellement SUCCESS. Aucun job Nuclei dans ces runs ; détails de findings et import NOT_RUN.

**BB-02 — sécurité :** [DAST du 05/12](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47548153408)
**PASS H0 M5 L4 I6** sur `master@b960e769`. Les MEDIUM restent
`10055×3` (CSP), `10099×1` et `90003×1`. Une différence de décompte,
notamment M6 → M5 depuis le 29/11, ne prouve pas une remédiation. Les
SARIF bruts doivent rester privés ; comparer seulement les fichiers
**préalablement minimisés**. Le Nuclei du [30/11](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46449516294)
a **TIMEOUT** ; un scan *complet sous restriction* (`-rl 2 -c 1`) est prouvé par
[#47851370657](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47851370657)
(07/12, `c4519238`, 30 min, antérieur à #307) ; un scan complet **avec le
préflight** est attesté le 16/12 ([#49901074846](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/49901074846), `b81eb583`) ; réception du lot ZAP 2.17.1 NOT_RUN. Conserver les limites de trafic. [WAF](security-zap-waf-remediation.md)
: lecture du 19/12 : bots `challenge`, règle de débit 300 req/60 s/IP déployée ; `payment_required` concerne OWASP managé sur Hobby. Réception 429 et compatibilité DAST toujours ouverte.

```bash
# Exécuter depuis la racine d'un vrai clone — aucune donnée ZAP brute en CI :
just docs-audit
just nuclei-zap-parity-test
just zap-report-privacy-test
node --test unit-tests/zapSafeComparison.test.mjs
node scripts/security/compare-zap-safe-sarif.mjs "$OLD_MINIMIZED_SARIF" "$NEW_MINIMIZED_SARIF" --strict
just waf-snapshot-test
just p0
just quality
```

**BB-03/05/09/11 — UI et conformité :** la [recette React](homepage-migration-parity.md)
et le [runbook de bascule](homepage-react-cutover.md) exigent les captures
et traces d'un Preview au SHA exact, les quatre locales, les 13 messages
publiés, les contrôles clavier/axe/zoom/impression et les URL historiques.
Le [Playwright du 05/12](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47548153349)
a réussi le smoke **Production** ; l'étape **Preview était `skipped`**.
Ce résultat n'est pas une recette de migration React. **BB-04 demeure NO-GO.**

**BB-08 — FinOps :** suivre [l'audit Vercel](vercel-finops.md) et
rapprocher les mesures officielles des projets de l'équipe avant un nouveau
budget, forfait ou `apply`. La réponse `404 costs_not_found` du 04/12 n'est
**pas** un montant nul. **Mesure du 13/12** (`vercel usage`, plan Hobby,
30 jours glissants) : Active CPU 3,33 h / 4 h (83,3 %), dont bababou 1,30 h ;
`node scripts/finops/vercel-usage-budget.mjs` lit désormais ce schéma
(`allowances`) et rend `INVESTIGATE`. Remesure du 17/12 : 74,4 % ; restent export actuel et preuves des alertes 50/75/90 %. Conserver Hobby, aucun achat.

**BB-01/06/07 — documents :** utiliser uniquement l'inventaire local,
sans lire/publier les pièces brutes. Vérifier les sources, dates et
exceptions du ledger NRE sans déductions inventées. Conserver Docling/OpenRAG
privé jusqu'aux tests MFA/ACL/révocation et au GO.

```bash
node --test unit-tests/publicDocumentsInventory.test.mjs
just public-documents-inventory
# Seulement sur poste privé avec décision explicite :
just public-documents-review-manifest
node --test unit-tests/reactLegacyStyleOwnership.test.mjs
```

**BB-10 — agents :** [PR Draft #300](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/300)
contrôlée par [38 tests Python stdlib PASS sur `44712254`](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/47550813963).
La Quality générale de cette PR était `skipped`. Benchmarks historiques du 20/12 et plafond 20 USD appliqué : voir BB-10 dans la roadmap canonique. Les hooks communs sont reçus (24/12, #361/#362), mais PT-01 et la recette de l’extension déployée restent **NOT_RUN**.

```bash
# Workstation ; root explicite, HEAD propre, PR Draft existante :
just agent-triage-test
python3 scripts/agent/pass_triage.py start --root "$PWD"
python3 scripts/agent/pass_triage.py check --root "$PWD"
python3 scripts/agent/pass_triage.py report --root "$PWD"
```

## Montée de version web — lot intégré à BB-02 / BB-10

**Candidat en PR Draft #300** : Next.js `16.4.6 → 16.5.0`,
`eslint-config-next` aligné, React / React DOM `19.2.x → 19.3.1`,
`next-intl` `4.9.x → 4.16.3`, Node GitHub CI `26.12.1 → 26.13.1 LTS`
et contrat Node 24 `24.22.1 → 24.23.0`. La CI
`stack-upgrade-lock.yml` effectue `npm ci` et `npm run check`
(lint, typecheck, unitaires, privacy source/build et build Next)
sur la **PR Draft en lecture seule**. Le résultat de chaque gate
reste lié au SHA exact, sans réduire les vérifications.

La nouvelle version transitive `@swc/core` est `1.16.30` :
`allowScripts["@swc/core"]=false` reste obligatoire, et le contrat de
version a été révisé explicitement. Les politiques Renovate (âge minimal
des releases de routine, absence d'automerge) restent intactes.

**Mise verrouillé** : `mise.toml` garde Node 24 par choix de compatibilité ;
`mise.lock` référence désormais `24.23.0` avec **7 empreintes SHA-256** de plateformes obtenues et vérifiées par la CLI Mise, sans installation d'un outil additionnel. La version Node du déploiement Vercel exige toujours une observation réelle. Aucune mise en production autorisée.

## Enregistrement de la preuve et dépendances externes

Pour chaque sortie : **SHA complet**, branch/PR, cible réelle
(`master` / Preview / Production / Workstation), outil et commande,
`success/failure/skipped/NOT_RUN`, date et mesure. Un test local n'atteste
ni la Production ni l'approbation éditoriale ; **le GO propriétaire reste
séparé**. Le collecteur DefectDojo inter-dépôts doit connaître le renommage
`production-dast.yml` → `master-dast.yml` ([ingestion](security-defectdojo-ingestion.md)).
Aucun DAST actif n'est autorisé sur Production par ce document.

[Exploitation](operations.md) · [Scripts canoniques](script-ownership.md) · [FinOps](vercel-finops.md) · [NRE](nre-visit-ledger.md) · [Publication sûre](publication-redaction.md) · [Archive](archive/roadmap-loop-through-2026-12-02.md).

**Aucun achat, suppression de pièce, redirection, merge ni changement de Production n'est implicite dans ces gates.**

## Critère supplémentaire BB-02 / SAST-01 (08/12)

Voir le [contrat commun SARIF / pilote Compose #559](https://github.com/AlbanAndrieu/nabla-compose/pull/559). Recette du code isolé : identité stable malgré déplacement de ligne, correctif, régression et scan interrompu; contrôle de l'absence de documents personnels dans le périmètre et les rapports, pas d'upload brut. Aucun import/clôture automatique, aucune modification de pièce, aucun changement de production. NOT_RUN.

Cible « Renovate du code source » : [OASIS SARIF 2.1.0 Errata 01](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) et [schéma officiel épinglé](https://github.com/oasis-tcs/sarif-spec/blob/1742a253eb654bf8a4ed7c60eaef7412b2c23553/sarif-2.1/schema/sarif-schema-2.1.0.json) privilégiés pour rapports SAST, baselines et fixes. Tests d'acceptation : schéma officiel et provenance SHA, absence non résolue, fix candidat vs vérifié, refus d'un patch hors corpus de code et absence stricte de documents/PII à l'entrée et à la sortie; pas de fermeture avant scan post-merge. Code synthétique uniquement pour fixtures; runtime NOT_RUN.

## BB-02 — précontrôle Nuclei (08/12, PR #307)

**CODED et MERGED via [#307](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/307) (11/12) ; scan Nuclei complet avec préflight = TESTED le 16/12 (#49901074846).** Avant le scan hebdomadaire
Nuclei, le workflow `nuclei-public.yml` (ex-`security-deep.yml`, 20/12/2026) effectue une requête HTTPS sur
l'unique origine publique autorisée, sans suivre les redirections et sans
écrire les en-têtes dans les logs. Le module
`scripts/security/nuclei-preflight.mjs` refuse les réponses hors 2xx,
les incohérences de statut et les signaux `x-vercel-mitigated`,
`retry-after` ou `www-authenticate`. Les en-têtes temporaires sont
supprimés dans tous les cas et l'échec apparaît comme **INCOMPLETE / NOT_RUN**
dans le résumé, jamais comme un scan propre.

Réception locale ciblée : `node --test unit-tests/nucleiPreflight.test.mjs
unit-tests/nucleiZapPipelineParity.test.mjs`. Puis `just p0` et
`just quality` sur un clone authentifié. En CI, confirmer le SHA exact,
l'exécution positive du précontrôle et la fin réelle du scan Nuclei
avant de déclarer `TESTED`. Le précontrôle ne corrige pas les cinq MEDIUM
ZAP, ne modifie pas le WAF et ne remplace ni SAST, ni SCA, ni Trivy.

## BB-02 — marqueurs de scan dans les journaux (08/12, PR #307)

Les sondes HTTP du précontrôle et de Nuclei utilisent le même
`X-Nabla-Scan: nabla-site-bababou/nuclei/<github_run_id>` et
`User-Agent: Nabla-Security-Scan/1.0 (nabla-site-bababou; nuclei)`.
Les scans ZAP Preview et Production utilisent le Replacer du hook existant
(dont la limite à 1 req/s est préservée) pour transmettre
`X-Nabla-Scan: nabla-site-bababou/zap/<github_run_id>` et son User-Agent.
Un ID absent ou non numérique bloque le démarrage du scanner ; les en-têtes
ne contiennent aucun jeton ni donnée familiale.

Contrats offline : `node --test unit-tests/nucleiZapPipelineParity.test.mjs`
et `python3 -m unittest unit-tests/test_zap_rate_limit_hook.py` (depuis
la racine du clone). Les workflows DAST restent réservés aux contextes
existants : aucun scan ni déploiement n'est déclenché par cette modification.
Le marquage est **falsifiable** : jamais de bypass WAF, de suppression
d'alerte, de changement de rate-limit ou d'acceptation sans provenance
run/SHA/heure/IP egress corrélée. La réception dans les logs Vercel est
`NOT_RUN` tant qu'un événement observé n'atteste pas l'en-tête.
Contrat inter-dépôts : `nabla-compose/scripts/security/scan_attribution.py`.

## BB-02 — reçu d'attribution DAST pour le collecteur CTEM (09/12/2026)

**CODED — réception runtime NOT_RUN.** Les workflows existants de Nuclei
et ZAP (production et Preview) ajoutent un reçu compact au résumé GitHub
Actions. `scripts/security/scan-run-receipt.mjs` valide le dépôt, le run
numérique, le numéro de tentative, le SHA du workflow et, pour ZAP, le SHA
exact du déploiement. Il produit le marqueur déjà envoyé dans HTTP,
l'horodatage **du résumé** et le résultat de l'étape scanner.

Ce reçu ne contient ni URL, ni cible, ni réponse HTTP, ni token, ni donnée
familiale. Il ne prouve **ni** l'origine authentique d'un en-tête
`X-Nabla-Scan`, **ni** l'heure de début du scan, **ni** son exhaustivité.
Les vieux SHA Preview sans module conservent leur logique existante et
leur nouveau reçu reste `NOT_RUN` (pas d'échec artificiel de DAST).
Un `skipped` reste `skipped`, jamais PASS.

Tests : `node --test unit-tests/scanRunReceipt.test.mjs` puis `npm run test:unit`
sur un clone complet et la CI du SHA exact. La chaîne de rapprochement
des journaux et la projection privée sont préparées dans `nabla-compose`
[#562](https://github.com/AlbanAndrieu/nabla-compose/pull/562) et [#582](https://github.com/AlbanAndrieu/nabla-compose/pull/582), **MERGED** ; collecte/corrélation réelle toujours `NOT_RUN`. Prochaines preuves : extraction des runs réels, heure UTC et IP
egress indépendantes, disponibilité des champs dans les logs Vercel,
comparaison sur un échantillon contrôlé ; avant cela `DEPLOYED: NOT_RUN`,
`ACCEPTED: NOT_RUN`. Aucune modification du WAF/rate limit.

## BB-02 / H13 — CLI commune et convergence approuvées le 13/12

H13 : adopter la [CLI offline Compose #603](https://github.com/AlbanAndrieu/nabla-compose/pull/603) comme autorité HTTP, SARIF et validation d'import, PR #603 **MERGED** le 13/12 ; révision épinglée et auditée, réception du consommateur Bababou requise avant fusion. Nuclei : premier consommateur du préflight partagé, mode 2xx inchangé, sans nouveau scan ni changement de cible. Étendre ensuite ZAP avec OIDC intact, Trivy et les rapports SARIF 2.1.0 expurgés ; garder CodeQL/Semgrep et BetterLeaks, OpenGrep pilote sans double scan, CycloneDX et formats natifs utiles. Aligner l'artefact ZAP d'import HIGH avec le profil JSON minimal d'Alban, sans inventer d'URL depuis SARIF et en conservant MEDIUM/HIGH dans la vue locale ; puis Nuclei. Seul Compose collecte, valide et importe dans DefectDojo (un Test par scanner/profil), FastAPI expose les agrégats autorisés. Aucune donnée familiale ou SARIF brut publié. Retirer les anciens helpers après tests de parité et recette d'import ; L2/L3 et runtime NOT_RUN. Aucun changement de priorité BB.

**Projection ZAP H13 (13/12) :** adoption de la CLI Compose 1.1 au SHA `60862754a5ffa5050e20cabc88151a323df199f6` (squash de nabla-compose#603, durable) pour le JSON HIGH-only natif déjà attendu par le collecteur. Le même scan conserve MEDIUM/HIGH dans SARIF/HTML, sans second import. Artefact `zap-production-report/report_json.json` uniquement master schedule/dispatch au SHA associé exact et scanner réussi ; projection et upload bloquants sur ce périmètre, brut éphémère. Compose #603 **MERGED** le 13/12 (SHA source épinglé), mais recette H13 du consommateur Bababou, tests CI au HEAD exact et exécution réelle **NOT_RUN**. Aucune fusion ou publication automatique.
