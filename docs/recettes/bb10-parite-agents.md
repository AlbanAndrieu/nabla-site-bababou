# BB-10 / PT-01 — Parité du moteur et contrats d'agents

## Item

Conserver les protections natives jusqu'à preuve de parité avec l'extension
commune. Ne pas confondre fusion du moteur, déploiement et acceptation.

## Préconditions

- Checkout complet Bababou au SHA identifié, sans corpus privé supplémentaire.
- Dépendances épinglées et hooks disponibles ; aucun secret ni appel de modèle
  requis pour les commandes ci-dessous.
- Le moteur/extension déployé relève du mainteneur nabla-openclaw, hors périmètre
  de modification de cette passe. Ne pas installer, remplacer ou retirer le CLI.

## Commandes

Contrôles locaux reproductibles, sans appel fournisseur :

```bash
python3 -m unittest discover -s unit-tests -p 'test_agent_*.py' -v
python3 scripts/agent/model_bench.py --self-check
node --test unit-tests/agentPrCoordination.test.mjs \
  unit-tests/reactLegacyStyleOwnership.test.mjs
just p0
npm run check:prebuild
npm run quality:agent:publish
```

Pour PT-01, le mainteneur du moteur consigne séparément la révision réellement
installée, l'empreinte de l'extension et les reçus de comparaison sur le même
SHA Bababou : P0/Quality, refus confidentialité, cache exact-SHA et publication.
Ne jamais déduire ces reçus de la fusion d'une PR ni d'un test local du CLI natif.

## Critères d'acceptation

- Contrats natifs et extension commune : mêmes refus, preuves exact-SHA,
  priorités et absence de publication sans gate complète.
- Préserver le CLI natif, privacy, BetterLeaks, protections et ordre roadmap.
- `--self-check` valide seulement les références synthétiques, pas un modèle.
- Mesures fournisseurs du 20/12 conservées comme historiques ; aucune nouvelle
  dépense, activation, rotation ou mesure distante pendant cette recette.
- Modularisation/performance seulement après mesure d'un hotspot ; aucun gain
  présumé ni nouveau benchmark automatique.

## Reçu

20/12/2026, historique préexistant (déplacé de la roadmap pour limiter le contexte) :
`model_bench.py` a évalué 8 tâches à cas limites, 147 assertions cachées par modèle,
3 passages avec nonce anti-cache. GPT-4.1 : 99,3 % (0,066 USD) ; GPT-6 Astra via
`coder` : 94,6 % (0,46 USD) ; GPT-4.1-mini `coder-small` : 88,4 % (0,014 USD) ;
Bonsai : 42,9 % (0 USD, 2 à 4 fois plus lent). Tâche discriminante : `pick_locale`.
Clé LiteLLM dédiée sur TrueNAS : plafond total 20 USD, sans réinitialisation,
30 rpm ; dépense cumulée alors relue 1,12 USD. Code d’après spécification :
GPT-4.1 ; tests tueurs de mutants : Astra (fastapi-sample 5/6 contre 2/6).
Aucun agent ne consommait la clé hors banc. Contrat factory SF-04/SF-05 :
[nabla-openclaw#58](https://github.com/AlbanAndrieu/nabla-openclaw/pull/58), clones
isolés sans documents privés ni secrets, aucune production Vercel ; preuves de
parité PT-01 et de garde de publication requises avant bascule. Ces mesures ne
constituent pas de nouveaux appels ni une activation.

21/12/2026, devbox, base `48838e4d` + documentation : **38/38** tests Python,
**4/4** contrats coordination et propriété CSS, **SELF_CHECK_OK** (8 tâches) en
local. Aucun appel de modèle. PT-01 : révision installée et parité réelle
**NOT_RUN**, mainteneur nabla-openclaw ; reprendre lors de la livraison de
l'extension épinglée et de ses preuves. La PR externe
[nabla-openclaw#97](https://github.com/AlbanAndrieu/nabla-openclaw/pull/97),
fusionnée le 19/12, concerne la sélection de l'item, pas une preuve de réception
de l'extension. Hooks devbox bloqués par 403 proxy : gate de publication non
reçue ; aucune suppression de protection.

22/12/2026, Workstation, même base : mêmes commandes, **38/38**, **4/4** et
**SELF_CHECK_OK** ; gates de la branche de reprise consignées dans sa PR Draft.
Parité PT-01 déployée toujours **NOT_RUN**.

23/12/2026, session cloud : `pass_triage.py` s’arrêtait sur `COMMANDE_ECHOUEE`,
`gh pr list` et `gh pr create` passant par GraphQL, refusé dans ces sessions.
Inventaire, recouvrement de fichiers et création de PR Draft utilisent
désormais l’API REST paginée ; un inventaire incomplet reste un refus et
l’erreur nomme la commande sans ses arguments. **45/45** tests Python.
`gh pr ready --undo` (GraphQL uniquement) reste réservé à la Workstation.
Diagnostic d’oscillation corrigé sous `mawk`. Parité PT-01 toujours **NOT_RUN**.

23/12/2026, session cloud, tâche 1b.2 : un seul comportement retenu pour
`quality-log-excerpt.awk`, début **et** fin de la sortie du **premier** hook en
échec. Les dernières lignes seules (Bababou) montraient des hooks réussis ; les
premières seules (Alban) coupaient l’erreur finale. `--fix` utilise le même
extrait. Masquage désormais insensible à la casse : `authorization:`,
`set-cookie:`, `GITHUB_TOKEN=` et `Password:` sortaient en clair. Le fichier
d’Alban garde ce défaut jusqu’au report : 1b.2 reste ouverte.

24/12/2026, Workstation, tâche 1b.2 **close** : `quality-log-excerpt.awk` est
identique sur les deux `master` (SHA-256 `a4d9d07d…` ; Bababou `6f9f9ae6`, Alban
`685b8ece`, après nabla-site-alban#442).

24/12/2026, Workstation, tâche 1b.3, Betterleaks : le hook scannait l'index Git.
Dans la porte, lancée sur un arbre commité, il lisait **0 octet** et passait
toujours ; seul le scan du diff en CI couvrait les commits. Il scanne maintenant les
fichiers reçus. Avec 1.9.0 et 1.10.1 : politique valide, deux secrets fictifs
refusés, clés publiques de `site-analytics.js` acceptées. L'arbre entier garde six
alertes anciennes : une dans `.cursor/mcp.json`, à vérifier par le propriétaire, et
cinq exemples dans `.cursor/rules/129_pydantic_settings.mdc` et `.gitlab-ci.yml`.
Elles ne bloquent que si ces fichiers sont modifiés.

24/12/2026, Workstation, tâche 1b.3, suite : `just agent-loop` lance les hooks sur
les seuls fichiers modifiés, noms avec espaces compris ; un hook en échec ou une base
absente ne donne jamais PASS (tests sur un dépôt temporaire). Commitizen 4.21.1
accepte `fix(ci): …` et les fusions, et refuse un message libre. Hadolint 2.17.0
accepte le `Dockerfile`. Le contrôle des messages ne s'active sur un poste qu'après
`mise run hooks`, **NOT_RUN** ; attendu ensuite : `test -x .git/hooks/commit-msg` rend 0.

24/12/2026, Workstation, tâche 1b.3, report dans Alban : sa politique Betterleaks
avait des points non échappés ; un secret fictif dans `infra-terraform/` n'y était
pas signalé, il l'est désormais. Mêmes versions de hooks sur les deux sites : ruff
0.17.8, biome 2.6.12, shfmt 3.15.0, check-jsonschema 0.40.0. Sur l'arbre entier, elles
modifient le même nombre de fichiers que les anciennes (Bababou : Biome 189, Ruff 7) :
aucun écart de format n'est ajouté. Betterleaks reste en 1.9.0, la 2.0 changeant le
format de la politique.

24/12/2026, Workstation, tâche 1b.3, source unique : `policies/sites/common.json` de
nabla-openclaw décrit 53 hooks, la liste Betterleaks et `quality-log-excerpt.awk`.
Aucun écart sur les branches Alban et Bababou, contre 13 et 7 sur les `master` du jour.
Réception après fusion, depuis nabla-openclaw, attendue à 0 écart et sortie 0 :

```bash
just site-parity ../nabla-site-alban ../nabla-site-bababou
```

24/12/2026, Workstation, tâche 1b.4, premier lot : dans `vercel-preview.yml`, une
continuation de ligne manquante lançait la publication sans branche ni SHA, donc le
Preview à la demande échouait. Corrigé, avec un test qui échouait avant. Chaque job des
deux sites a maintenant un délai, vérifié par un test. Exécution réelle `NOT_RUN` :
le workflow exige une PR prête, avec Quality verte sur son SHA. Réception après fusion :

```bash
gh workflow run vercel-preview.yml -f pr_number=<PR>
```

Attendu : étape « Publish exact-SHA Vercel Preview checkpoint » verte et branche
`vercel-preview-pr-<PR>` sur le SHA de la PR. Preuve : lien du run.

24/12/2026, Workstation, tâches 1b.3 à 1b.5 et 1b.7 : après fusion d'Alban #451, de
Bababou #361 et d'openclaw #145, `just site-parity` rend 0 écart sur les deux
`master`. Lot suivant : 13 fichiers communs contrôlés par empreinte (scripts, scans et
skills), contre 1 avant. Le hook ZAP refuse maintenant le domaine de l'autre site et un
dépôt inconnu ; des tests hors ligne le vérifient. Scan ZAP réel avec la 2.17.1 :
`NOT_RUN`. Réception après fusion : `gh workflow run master-dast.yml`, attendu
`ZAP_SCAN_EXIT_CODE` à 0 et un reçu `nabla-site-bababou/zap/<run>`.

24/12/2026, Workstation, tâche 1b.4, troisième lot, dans Alban #455 : quatre tests en
échec avant, réussis après, sur le classement du Markdown public et sur le jeton du
Preview. Publication réelle d'un Preview Alban : `NOT_RUN`. Réception : passer #455 en
prête ; attendu, étape « Push automatic Vercel Preview checkpoint » verte.

30/12/2026, devbox, BB-10/1b.7 : le triage natif perdait le chevauchement
avec une PR existante quand Git citait un chemin UTF-8 ou contenant un retour
à la ligne, ou ne listait que la destination d'un renommage local. Quatre cas
rouges avant correction, verts après : sortie Git délimitée par NUL et
renommages représentés par leurs deux chemins. `python3 -m unittest discover
-s unit-tests -p 'test_agent_*.py' -v` : **53/53 PASS**. Un premier passage a
observé un worker de fixture terminé sans reçu ; rejeu isolé puis suite complète
PASS. Aucun appel GitHub réel ni modèle dans ces tests. Pas de gain de performance
revendiqué ; extension commune et trois passes réelles **NOT_RUN**.
