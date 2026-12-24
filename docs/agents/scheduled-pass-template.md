# Message de job planifié — Bababou (gabarit, non installé)

Contexte à fournir **par le planificateur** : `REPO_ROOT` est le chemin
absolu d'un clone Bababou réellement disponible, avec branche de travail
et PR Draft existante. **Sans clone :** les outils locaux sont `NOT_RUN`,
ne pas simuler une connexion Workstation ni un test CI.

1. Appeler l'outil de terminal avec `cwd=REPO_ROOT` et exécuter
   `git rev-parse --show-toplevel` pour vérifier la racine. Il s'agit
   d'un appel **effectif** ; jamais un commentaire annonçant une commande.
2. Appeler immédiatement l'outil de terminal avec `cwd=REPO_ROOT` pour
   `python3 scripts/agent/pass_triage.py start --root "$REPO_ROOT"`.
   Si `gh` est inaccessible, suivre le repli par capacités d’`AGENTS.md` :
   une lecture GitHub ciblée, les gates locales disponibles, aucune sollicitation
   du propriétaire ni recette homelab inventée.
3. Exécuter uniquement l'ITEM affiché, via
   `python3 scripts/agent/pass_triage.py check --root "$REPO_ROOT"`.
   Une sortie `EN_COURS` signifie réexécuter **la même commande check** ;
   ni poll, ni kill, ni décompte manuel. Corriger l'échec constaté et
   committer avant de recommencer sur un nouveau HEAD.
4. Appeler `python3 scripts/agent/pass_triage.py report --root "$REPO_ROOT"`
   puis recopier les cinq états, l'icône et la décision de silence
   du script, ainsi que les états Node 24 séparés. N'inventer aucun succès
   si le rapport est indisponible.

**Règle pour les trois modèles :** jusqu'au rapport final, chaque message
contient un appel d'outil. Ne jamais déposer une réponse d'intention
avant un outil. Conserver la PR Draft ; aucun merge ni contournement CI.

Ce texte est un **gabarit d'installation** : aucun job autonome Bababou
l'exécutant n'a été vérifié dans ce dépôt. Les jobs GitHub planifiés
`security-deep.yml` et `master-dast.yml` sont des scans, pas des agents LLM.
