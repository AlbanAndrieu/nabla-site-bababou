---
name: local-first-quality
description: Distinguer preuves locales, CI et environnement isolé sans inventer des succès.
---
# Contrôles de qualité — jugement

`AGENTS.md` reste canonique. La source des items, de l'attente de CI,
des icônes et de la preuve SHA est `scripts/agent/pass_triage.py`.
Depuis la racine du clone, appeler `start`, `check`, puis `report`
avec `--root "$PWD"`. **Chaque message avant le rapport final
contient un appel d'outil.**

L0 signifie lecture de code ; L1 test ciblé exécuté ; L2 contrôles
concernés convergés ; L3 publication validée sur SHA/base/toolchain.
La lecture d'un statut API ne remplace jamais l'exécution locale d'un
build, d'une privacy gate, de BetterLeaks ni d'un navigateur.
Corriger le premier défaut constaté, conserver les protections, puis
examiner le diff avant commit.

Sans checkout : `NOT_RUN` pour les commandes Workstation. Aucun
secrets, corpus familial, 404 ou HTML historique n'est exporté ou
modifié automatiquement. PR Draft, aucune fusion.
