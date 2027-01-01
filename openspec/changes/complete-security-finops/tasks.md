# Tâches — Recette sécurité et FinOps Bababou

## 1. Résidus à réceptionner

- [ ] 1.1 [BB-02] Conserver les deux runs Quality master reçus le 25/12 (#51780658674, #51635453373) et Node 24 minimum-runtime SUCCESS #51780658607 après #363 (P0 clos), Nuclei complet du 16/12 et CSP fusionnée ; confirmer sur Preview exact-SHA les cinq MEDIUM ZAP, SARIF nettoyé, ACK/réimport DefectDojo et contrôles SAST/SCA/Trivy ; réutiliser le précontrôle et les 38 scénarios communs quand applicables.
- [ ] 1.1a [BB-02] Réception de la validation ZAP commune : rejet des sévérités malformées, ventilation HIGH/MEDIUM par règle et variante, instances manquantes NOT_MEASURED, conservation du seul résumé expurgé dans l’artefact existant ; fixtures locales puis preuve du DAST sur SHA exact.
- [ ] 1.1b [BB-02] Audit SRI des deux HTML approuvés : parseur HTML5, URL/version/empreinte exactes, exceptions dynamiques explicites, préchargements script/style et cohérence CSP ; fixtures et inventaire locaux TESTED, octets distants, navigateur et DAST exact-SHA NOT_RUN. Aucun changement de politique appliquée ni de contenu.
- [ ] 1.1c [BB-02] Audit SCA npm : recevoir js-yaml 4.3.3, semver 6.3.2 et zod 4.6.7 avec garde hors ligne ; 5 → 3 alertes (3 HIGH développement). Conserver le suivi du bundle OpenCommit/Axios et de Zod 3, qualifier la compatibilité des fournisseurs avant substitution ; pas de surcharge masquant le bundle, pas de downgrade forcé, pas de dérogation au scanner.
- [ ] 1.1d [BB-02] Recevoir la garde de disponibilité des identifiants App de Dependabot (#375, #52917262968) : absence de clé ou client ⇒ auto-merge non armé, avertissement explicite et aucun jeton de repli ; métadonnées en lecture seule, erreurs réelles de création du jeton toujours bloquantes, règles et SHA exact inchangés. Tests de contrat et quatre combinaisons locales TESTED ; événement Dependabot NOT_RUN.
- [x] 1.1e [BB-02] Aligner le précontrôle HTTP offline sur Alban et la référence Compose : 38 vecteurs immuables, refus des réponses ambiguës, challenges CDN et fichiers non sûrs ; CLI Nuclei conservée ; tests ciblés TESTED. Contrat Compose de la CI inchangé, DAST sur SHA exact NOT_RUN (reste 1.1).
- [x] 1.1f [BB-02] Mutualiser la lecture bornée des entrées HTTP, JSON, JSONL/SARIF entre six consommateurs et conserver le checkout sparse ZAP ; refuser sévérités Nuclei absentes/inconnues/non scalaires, IDs et cibles non littéraux, fichiers liés symboliquement, non réguliers, trop volumineux et UTF-8 invalide. Fixtures synthétiques TESTED ; scans réels et réimport au nouveau SHA restent NOT_RUN (1.1).
- [ ] 1.2 [BB-02] Conserver le débit 300 req/60 s par IP déployé le 19/12 et reçu `rate-only-hobby` ; recevoir refus 429 et compatibilité DAST sur périmètre autorisé, constater OWASP managé indisponible sur Hobby, préserver le plan et la règle des autres projets.
- [ ] 1.3 [BB-08] Conserver mesures 30 j et lecture seule déjà rapportées ; obtenir export daté CPU, mémoire, invocations et coûts avec unités et périmètre équipe/projet, vérifier transitions 50/75/90 %, frais de livraison et tâche hebdomadaire existante, aucun nouveau scheduler.

- [x] 1.3a [BB-08] Refuser les débordements de quantité, total et pourcentage : `unit-tests/vercelUsageBudget.test.mjs`, trois régressions rouges puis vertes le 30/12 ; reçu Vercel et alertes réelles toujours NOT_RUN.

## 2. Validation et clôture

- [ ] 2.1 Valider le changement `openspec validate complete-security-finops --strict` avec CLI local épinglé, puis portes natives au SHA exact.
- [ ] 2.2 Conserver les reçus privés et mettre à jour le statut/owner dans la roadmap ; archiver seulement après recette indépendante et revue.
