# Repository agent policy — Bababou

**Autorité :** `docs/roadmap.md` porte les décisions BB-xx ;
`docs/engineering-roadmap.md` porte les critères de réception.
`scripts/agent/pass_triage.py` possède les priorités, les sources, les
contrôles calculables et le verdict du compte rendu. Ne les recopier ni dans
un prompt ni dans une skill.

## Sécurité et propriété du travail

- Examiner les PR ouvertes **avant toute modification** ; reprendre la PR
  compatible en priorité. Travailler sur une branche dédiée, synchronisée avec
  `master`, et conserver la **PR Draft**. **Jamais de push direct sur
  `master`, jamais de merge ni de publication Vercel/Cloudflare automatique.**
- Aucun `[skip ci]`, `[ci skip]`, `skip-checks: true`, `--no-verify` ;
  conserver BetterLeaks, privacy, pre-commit, SAST/SCA/DAST, Playwright/axe,
  les protections de branches et les preuves au SHA exact.
- Les documents familiaux, identités, pièces et sources privées nécessitent
  `.agents/skills/protect-family-privacy/SKILL.md` avant toute édition.
  Les originaux, `public/index.html`, `public/404.html` et les archives
  conservent leurs exceptions approuvées et leur capacité de rollback.
  Ne transmettre aucun secret ni fichier `.private-publication-source/**` ou
  `.redaction-work/**` à un service externe.
- Ne pas modifier des issues comportant une intervention humaine.
  Ne pas clôturer une panne `master` sans deux derniers runs Quality
  `master` effectivement réussis. Une fusion, un job `skipped`, un
  artefact absent ou une lecture de code ne sont pas un test exécuté.

## Protocole commun aux trois familles de modèles

1. **Workspace explicite :** partir de la racine du clone Git, obtenue par
   `git rev-parse --show-toplevel` ; passer `--root /chemin/absolu/du/clone`
   à `python3 scripts/agent/pass_triage.py`. Un outil API sans clone ne
   prétend jamais avoir exécuté ces commandes.
2. **Lancer l'outil dès l'action suivante :**
   `python3 scripts/agent/pass_triage.py start --root "$PWD"`.
   Traiter **un seul ITEM imposé**, puis
   `python3 scripts/agent/pass_triage.py check --root "$PWD"`.
   Si la sortie demande une relance identique, appeler à nouveau `check` ;
   le script attend et conserve la même exécution.
3. **Jugement du modèle :** réparer le premier défaut constaté, faire la
   revue de sécurité/confidentialité pertinente et committer un lot cohérent.
   Le script ne corrige jamais le code métier. Pour un correctif déterministe,
   `just quality-fix` puis revue du diff ; ne pas neutraliser les gates.
   **Une PR, tous les échecs** (règle commune :
   [`docs/agent-pr-workflow.md`](https://github.com/AlbanAndrieu/nabla-openclaw/blob/master/docs/agent-pr-workflow.md)
   de nabla-openclaw, [PR #86](https://github.com/AlbanAndrieu/nabla-openclaw/pull/86)) :
   avant tout push, exécuter localement l'équivalent du job Quality de ce
   dépôt, pas seulement le pre-commit : `just quality-fix`, puis
   `npm run check:prebuild` et `just p0`. Une PR Draft ignore le job
   `quality` : ce passage local le remplace. Commandes et pièges propres à
   Bababou dans `quality-follow-up`.
4. **Jusqu'au compte rendu final, chaque message de l'agent contient un
   appel d'outil effectif.** Les messages de simple intention ne constituent
   pas un progrès. Le dernier appel est
   `python3 scripts/agent/pass_triage.py report --root "$PWD"` ;
   reprendre strictement son icône, son droit au silence et les états
   `CODED`, `TESTED`, `DEPLOYED`, `ACCEPTED`, `NOT_RUN`.
5. **Autonomie sans homelab :** distinguer clone cloud complet et accès réseau
   privé. Si `gh` est indisponible, basculer une seule fois vers le connecteur
   GitHub pour l'inventaire et les faits CI ; ne pas inventer le rapport du
   triage. Exécuter les gates du clone cloud (`just agent-plan`, puis
   `just agent-verify p0` et les contrôles de publication requis) avec les
   outils réellement disponibles. Sans clone, rester en lecture ciblée et
   `NOT_RUN`. Dans une session sans accès homelab, ne jamais demander au propriétaire
   d’exécuter une commande ni tenter SSH/LAN : parquer les recettes inaccessibles avec leur déclencheur
   factuel dans la roadmap et poursuivre le prochain lot autonome éligible.
   Ce repli ne permet ni fusion ni publication sans les preuves exigées.

**Skills de jugement à charger uniquement selon le sujet :**
`roadmap-local-first`, `quality-follow-up`, `protect-family-privacy`,
`next-migrate-locale-pages`, `next-dev-loop`, `agent-browser`.
L'exécuteur doit suivre les chemins réels et les budgets du clone, sans
supposer que le LAN, Docker, les navigateurs ou les secrets sont accessibles.
Un seul lot révisable, jamais de micro-PR ou de merge.

**Next.js 16 :** consulter, si présents, les guides locaux correspondants
dans `node_modules/next/dist/docs/` avant de modifier une API Next.
Ne jamais lancer un téléchargement ou codemod implicite pour reconstruire
les consignes. `next.config.mjs` conserve `agentRules: false`.

**Usage CI :** mesures GitHub Actions en lecture seule via
`python3 scripts/github-actions-usage.py --days 30` si `gh` est authentifié.
Les minutes de jobs ne sont pas des minutes facturées ; le budget reste
distinct du verdict sécurité.

## Migration vers pass-triage commun

Le [moteur principal](https://github.com/AlbanAndrieu/nabla-openclaw/blob/master/scripts/coder/devbox-pass-triage.py) et le [contrat d'extensions](https://github.com/AlbanAndrieu/nabla-openclaw/pull/57) sont maintenus par nabla-openclaw. Jusqu'à parité, continuer le protocole local ci-dessus. Cible BB-10 : convertir les faits P0, Quality et confidentialité propres à Bababou en extension contrôlée du moteur, sans rapport/triage autonome ni affaiblissement des protections. Pas d'installation automatique ; migration et recette `NOT_RUN` jusqu'aux preuves au SHA exact.

## Parité technique Site Alban ↔ Site Bababou

Pour tout lot technique commun, comparer les SHA des deux dépôts et les écarts
utiles (stack, normes, UI/UX, fonctions génériques, CI, scripts et skills).
Appliquer le [contrat OpenSpec de parité](openspec/changes/complete-agent-parity/design.md)
et la source OpenClaw `policies/sites/common.json` / `just site-parity`.
Porter les améliorations compatibles avec leurs tests dans la PR Draft existante,
ou consigner l'exception justifiée et le déclencheur de réception. Ne jamais copier
le contenu éditorial, les pièces, les clés ou les exceptions de publication d'un site
vers l'autre ; conserver les protections privacy et NDA les plus strictes.

## CI sur les branches de PR

Le Pre-commit canonique s'exécute en Draft et Ready, sans filtre de chemins, sur le HEAD exact. Les workflows de build, Preview et DAST conservent leurs conditions et leurs contrôles existants. Interdiction de toute directive globale de skip CI dans les commits de PR, y compris les messages de synchronisation hérités de Semantic Release. Utiliser un message de merge explicite et neutre. Ne pas modifier les rulesets ou utiliser `pull_request_target` pour exécuter le code de la PR ; vérifier les contrôles requis du HEAD exact avant fusion. Les commits du bot release sur master restent une exception distincte. La gate Pre-commit indépendante est ajoutée sans retirer la gate existante Ready ; leur recouvrement reste temporaire jusqu'à preuve de parité.

## OpenSpec — chantiers actifs

La roadmap BB-xx conserve priorités, statuts, décisions et preuves ; les tâches détaillées résident dans le changement OpenSpec lié ([index](openspec/README.md)). Lire proposition/conception/spec/tâches du lot retenu par le triage. Ne cocher qu'avec preuve propre au SHA et conserver les gates natives ; valider via le CLI local épinglé puis les contrôles Quality et privacy existants. Un lot conditionnel ne vaut jamais GO. Aucun accès aux pièces privées, installation automatique de skills, activation ou fusion implicite.
