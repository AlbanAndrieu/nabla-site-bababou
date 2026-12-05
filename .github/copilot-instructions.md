# Copilot — Bababou

`AGENTS.md` est canonique. Pour CI/roadmap, charger
`.agents/skills/roadmap-local-first/SKILL.md` et, en cas d'échec,
`.agents/skills/quality-follow-up/SKILL.md`. Pour une surface de
publication, charger le skill de confidentialité applicable.

Depuis la **racine du clone** vérifiée par un appel d'outil :
`python3 scripts/agent/pass_triage.py start --root "$PWD"` puis
`check`, enfin `report`. Jusqu'au rapport final, **chaque message
contient un appel d'outil effectif**. Le modèle n'interprète pas seul
une CI rouge en succès, ne choisit pas l'icône ni le silence et ne
déduit pas des tests non exécutés.

Jugement : corriger la cause prouvée du premier échec, ajouter un test,
faire la revue privacy/legacy pertinente, puis committer un lot cohérent.
Le formatage suit `just quality-fix` sans désactivation de hook.

Une PR existante compatible est prioritaire. Travailler en PR Draft,
sans merge, push master ni déploiement. Les modes API sans checkout
rapportent `NOT_RUN` pour les contrôles Workstation.

Documentation technique ciblée : `copilot-instructions-nextjs.md` et
`copilot-instructions-cicd.md` uniquement si ces surfaces sont modifiées.
La gate canonique reste `just publish` après commit et preuve valide ;
`QG_AUTOFIX_REQUIRED` exige `just quality-fix` puis revue du diff.
L'ITEM à traiter est toujours choisi par `pass_triage.py`.
