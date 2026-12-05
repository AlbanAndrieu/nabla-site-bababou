---
name: quality-follow-up
description: Réparer le premier échec de qualité et documenter les preuves sur la PR Draft active.
---
# Quality follow-up — décisions humaines ou d'agent

Le script `scripts/agent/pass_triage.py` est l'unique arbitre des items,
des états CI, de l'attente, du statut exact-SHA et du rapport. Depuis la
**racine du clone**, appeler `start`, puis `check`, enfin `report` avec
`--root "$PWD"`. Jusqu'au rapport final, **chaque message contient un
appel d'outil**.

Le jugement du modèle se limite à :
- corriger la **cause** du premier échec constaté, pas simplement formuler une
  proposition ; écrire le plus petit test qui pourrait la réfuter ;
- appliquer le diff exact d'un formateur lorsqu'il est attesté et revoir
  les mutations avant commit ; ne jamais désactiver BetterLeaks, SAST,
  SCA, DAST, privacy, Playwright, pre-commit ou les protections de branches ;
- distinguer incident applicatif, régression de déploiement et absence
  d'observateur. Une PR fusionnée ne prouve pas une CI passée ; ne pas
  modifier une issue où une personne est intervenue ;
- conserver le seul backlog BB-xx : consigner tout résiduel, bloqueur,
  décision éditoriale ou recette non exécutée dans `docs/roadmap.md`.

Si une panne post-merge existe, lier dans la PR de correction le SHA, le
premier job rouge, le commit réparateur et les deux derniers contrôles
Quality réussis sur `master` avant toute proposition de clôture d'issue.
`CODED`, `TESTED`, `DEPLOYED`, `ACCEPTED` et `NOT_RUN` ne sont pas
interchangeables. Le script calcule l'icône et le droit au silence.

PR existante d'abord, branche dédiée, PR **Draft**, jamais de merge.
Sans clone et sans preuve distante, déclarer `NOT_RUN` et fournir la
commande exacte de réception Workstation.
