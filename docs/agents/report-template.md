# Compte rendu standard — uniquement après une sortie du script

Le modèle ne choisit pas les icônes et ne décide pas du silence. La source
des cinq états et de l'icône est la sortie du **dernier appel d'outil** :

```bash
cd "$REPO_ROOT"
python3 scripts/agent/pass_triage.py report --root "$REPO_ROOT"
```

Le compte rendu utilisateur reprend exactement : HEAD, ITEM, ICONE,
SILENCE, CODED, TESTED, DEPLOYED, ACCEPTED, CI, NODE24_MASTER et NODE24_PR. Il décrit brièvement le
correctif concret et les contrôles réellement observés sur ce SHA. Une
panne CI ne peut pas être remplacée par une « proposition de correction » ;
la PR reste Draft et la roadmap porte le résiduel. Une exécution impossible
est `NOT_RUN`, pas une réussite implicite. Si le script refuse faute de `gh`
authentifié, ne pas inventer son icône ni son verdict : appliquer le repli
d’`AGENTS.md` et séparer les preuves locales des faits du connecteur. Les
recettes privées restent parquées sans demander d’action au propriétaire.
Ne pas recopier des journaux bruts
ni des pièces privées.

Durée et coût par modèle ne figurent **que** lorsqu'ils sont mesurés par
le runner (et non déduits du temps de réflexion ou du budget prévisionnel).
