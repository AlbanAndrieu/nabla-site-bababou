---
name: quality-follow-up
description: >-
  Réparer le premier échec de qualité et documenter les preuves sur la PR Draft
  active.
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
- **tout corriger dans la même PR** (règle commune dans nabla-openclaw,
  `docs/agent-pr-workflow.md`) ; séquence locale de ce dépôt avant de pousser :
  `just quality-fix` (formatage + Biome, qui font partie des gates
  obligatoires), puis `npm run check:prebuild` (ESLint, Stylelint, typecheck,
  tests unitaires, confidentialité), puis `just p0`. Le job CI s'arrête au
  premier échec : une cause peut en masquer une autre, donc un pre-commit vert
  ne prouve pas un Quality vert. Une PR Draft ignore `quality` ;
- patch de formateur lu dans un journal CI : il est **tronqué** (36 lignes par
  défaut, « diff lines omitted »). Ne pas l'appliquer à moitié : relancer
  `just quality-fix` ou `QUALITY_DIFF_LINES=0 bash scripts/quality-gate.sh`,
  puis comparer `git hash-object <fichier>` à la ligne `index …..xxxxxxx` du
  patch ;
- une suppression `biome-ignore` ne couvre pas ESLint (et inversement) :
  corriger le code (par exemple un balayage de codes au lieu d'une regex de
  contrôle) plutôt que supprimer une règle ;
- sans runtime Node/npm, aucun succès implicite : `NOT_RUN` ; appliquer le
  repli par capacités d’`AGENTS.md`, sans solliciter le propriétaire ;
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
Sans clone et sans preuve distante, déclarer `NOT_RUN` et conserver
le déclencheur de réception dans la roadmap, sans intervention demandée.
