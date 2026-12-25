---
name: roadmap-local-first
description: >-
  Reprendre un seul chantier Bababou BB-xx sur une PR Draft avec preuves
  exact-SHA.
---
# Roadmap Bababou — jugement limité au lot actif

L'autorité de sécurité est `AGENTS.md`. Depuis **la racine du clone**,
l'action suivante appelle `python3 scripts/agent/pass_triage.py start --root "$PWD"`.
Puis `check` exécute/attend l'ITEM imposé ; le dernier appel est `report`.
Comportement commun des passes : skill canonique
`workspaces/coder/skills/nabla-roadmap-pass/SKILL.md` de nabla-openclaw, comme
pour nabla-site-alban ; ce fichier ne garde que ce qui est propre à Bababou.
La cadence, l'état GitHub, les priorités, le délai de 110 secondes, les
icônes et les preuves ne se décident pas dans la skill.

**Jugement utile :** identifier la cause du premier échec, corriger le code
concerné, écrire un test de régression et relire le diff. Charger uniquement
la section BB-xx de `docs/roadmap.md` et son critère dans
`docs/engineering-roadmap.md`. Préserver l'accueil historique, les
pages 404, les contenus juridiques et les quatre langues. Pour ces derniers,
charger `protect-family-privacy` avant toute édition.

Aucun rebase destructif, merge, bypass CI ni activation de production.
Une PR Draft regroupe un lot cohérent. Le repli par capacités et le parcage
des recettes hors accès suivent `AGENTS.md`, sans solliciter le propriétaire.
Jusqu'au rapport final, **chaque message contient un appel d'outil**.
