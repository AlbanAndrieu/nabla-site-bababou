# Conception — Recette sécurité et FinOps Bababou

## Contexte et décisions

BB-02, BB-08 : maintenir l'ordre validé A → B → E → D → C, puis BB-04 NO-GO. Les critères et procédures existants dans la roadmap d'ingénierie sont les références de réception. Ne pas traiter la CI hors SHA comme une preuve.

## Responsabilités et dépendances

- **BB-02** — Conserver les deux runs Quality master historiques, Nuclei complet du 16/12 et CSP fusionnée ; confirmer sur Preview exact-SHA les cinq MEDIUM ZAP, SARIF nettoyé, ACK/réimport DefectDojo et contrôles SAST/SCA/Trivy ; réutiliser le précontrôle et les 38 scénarios communs quand applicables.
- **BB-02** — Conserver le débit 300 req/60 s par IP déployé le 19/12 et reçu `rate-only-hobby` ; recevoir refus 429 et compatibilité DAST sur périmètre autorisé, constater OWASP managé indisponible sur Hobby, préserver le plan et la règle des autres projets.
- **BB-08** — Conserver mesures 30 j et lecture seule déjà rapportées ; obtenir export daté CPU, mémoire, invocations et coûts avec unités et périmètre équipe/projet, vérifier transitions 50/75/90 %, frais de livraison et tâche hebdomadaire existante, aucun nouveau scheduler.

## Risques et rollback

Conserver les protections privacy/BetterLeaks/Quality et les exceptions de publication validées. Préserver originaux et anciennes URL ; utiliser uniquement fixtures synthétiques ou sources publiques autorisées, preuves privées hors Git. Pour toute modification runtime, décision propriétaire, sauvegarde et rollback indépendant. Déploiement et activation restent NOT_RUN tant qu'aucune recette réelle n'est fournie.
