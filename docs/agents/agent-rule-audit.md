# Audit de consignes multi-modèles — Bababou, 5 décembre 2026

**Base vérifiée :** `master`, avant la PR #300. Les lignes ci-dessous
sont des **références d'audit au snapshot initial** (SHA blob de
`AGENTS.md` : `20f6c68d`, `CLAUDE.md` : `d29395a4`,
`quality-follow-up` : `f024b966`, `roadmap-local-first` :
`a8e7c3f7`). Les nouvelles lignes peuvent différer.

Ce document est un **inventaire**, non un prompt supplémentaire. Un seul
`ITEM`, une seule source exécutable pour les tables de priorité, les
sources, le temps d'attente et le verdict :
`scripts/agent/pass_triage.py`. Une permission d'éditer, fusionner ou
déployer n'est jamais dérivée d'une classe.

## Inventaire — textes et exécuteurs possibles

Tailles **en octets de blobs Git** au snapshot initial ; `conditionnel`
signifie que le texte n'est pas injecté automatiquement dans tous les tours.
Les correspondances entre fournisseurs et modèles sont des **destinations
prévues**, et non la preuve qu'un job les utilise actuellement.

| Texte ou famille | Taille avant (o) | Chargeur / modèle | Périmètre |
| --- | ---: | --- | --- |
| `AGENTS.md` | 16 259 | Codex, Claude, OpenCode (GPT-4.1 via runner possible) | Source canonique, toujours |
| `CLAUDE.md` | 2 212 | Claude Code | Automatique sous Claude |
| `.codex/config.toml` | 127 | Codex (raisonnement medium) | Paramétrage client, modèle de session |
| `.opencode/agents/bababou.md` | 1 606 | OpenCode : GPT-4.1/Codex/Claude selon route | Agent principal |
| `.opencode/agents/bababou-reviewer.md` | 1 403 | OpenCode, modèle de revue inconnu | Sous-agent lecture seule |
| `.github/copilot-instructions.md` | 1 759 | Copilot/GPT-4.1 potentiel | Auto selon contexte Copilot |
| `.github/copilot-instructions-{api,cicd,nextjs,python,static-site}.md` | 1 065 / 3 644 / 1 742 / 888 / 1 173 | Copilot, modèle non prouvé | Selon fichiers |
| `.vscode/copilot-instructions.md` | 1 193 | Copilot dans VS Code | Selon client |
| `.agents/skills/roadmap-local-first/SKILL.md` | 3 144 | 3 familles, conditionnel | Roadmap/PR |
| `.agents/skills/quality-follow-up/SKILL.md` | 7 365 | 3 familles, conditionnel | Échec CI/completion |
| `.agents/skills/local-first-quality/SKILL.md` | 2 258 | 3 familles, conditionnel | Qualité locale |
| `.agents/skills/protect-family-privacy/SKILL.md` | 23 539 | 3 familles, conditionnel | **Politique privacy canonique, non allégée** |
| `.agents/protect-family-privacy/SKILL.md` | 439 | Adapteur OpenAI, conditionnel | Pointeur privacy |
| `.agents/skills/roadmap-local-first/references/opencode-playbook.md` | 3 091 | OpenCode, conditionnel | Guide secondaire, non chargé par défaut |
| `.agents/skills/next-migrate-locale-pages/SKILL.md` | 5 829 | 3 familles, conditionnel | HTML→React |
| `.agents/skills/next-dev-loop/SKILL.md` | 8 174 | 3 familles, conditionnel | Runtime Next |
| `.agents/skills/agent-browser/SKILL.md` | 3 263 | 3 familles, conditionnel | Navigateur vérifié |
| `.agents/skills/next-cache-components-adoption/SKILL.md` | 30 934 | 3 familles, conditionnel | Migration cache Next, hors triage |
| `.agents/skills/vercel-react-best-practices/AGENTS.md` | 108 124 | 3 familles, conditionnel | Référence vendor, hors boucle par défaut |
| `.github/PULL_REQUEST_TEMPLATE.md` | 547 | Agents créant une PR | Formulaire de description |
| `.github/workflows/post-merge-quality-follow-up.yml` | 24 091 | GitHub Actions, **pas un LLM** | Contrôle post-merge |
| `.github/workflows/security-deep.yml` | 14 429 | GitHub Actions, **pas un LLM** | Scanner hebdomadaire, cron ligne 6 |
| `.github/workflows/master-dast.yml` | 18 598 | GitHub Actions, **pas un LLM** | DAST récurrent, cron ligne 9 |
| `public/ca/abduction/gpt/prompt-0.txt` | 6 352 | Outil juridique distinct, **hors scope** | Prompt publié, non injecté dans agent CI |
| `public/ca/abduction/gpt/volume/prompt-master.txt` | 5 242 | Outil juridique distinct, **hors scope** | Prompt publié, non injecté dans agent CI |
| Message planifié IA Bababou | **ABSENT / NON VÉRIFIÉ** | Runner externe non identifié | Aucun job GitHub LLM trouvé |
| `docs/agents/scheduled-pass-template.md` | Nouveau | 3 familles si installé dans le runner | Deuxième action = `start` |
| `docs/agents/report-template.md` | Nouveau | 3 familles | Verbatim du `report` |

Les quatre automatisations de compte ChatGPT examinées sont désactivées et
ne ciblent pas Bababou ; aucune n'a été modifiée. Les jobs OpenClaw mentionnés
dans le retour d'expérience sont **externes** à ce dépôt : taille initiale
45 Ko, version 31→18 Ko et mesures annoncées sont des données de référence,
pas une validation locale de Bababou.

## Taille avant/après des consignes allégées (octets Git)

| Texte | Avant | Après | Réduction |
| --- | ---: | ---: | ---: |
| `AGENTS.md` | 16 259 | 4 108 | 74.7 % |
| `CLAUDE.md` | 2 212 | 1 286 | 41.9 % |
| `.agents/skills/roadmap-local-first/SKILL.md` | 3 144 | 1 255 | 60.1 % |
| `.agents/skills/quality-follow-up/SKILL.md` | 7 365 | 1 800 | 75.6 % |
| `.agents/skills/local-first-quality/SKILL.md` | 2 258 | 1 026 | 54.6 % |
| `.opencode/agents/bababou.md` | 1 606 | 959 | 40.3 % |
| `.github/copilot-instructions.md` | 1 759 | 1 397 | 20.6 % |

Les trois skills d'exécution ainsi allégées restent chacune sous **20 KiB**.
La skill de confidentialité (>20 KiB) n'a **pas** été tronquée : elle contient
des obligations de publication et un dictionnaire de détection sensibles,
hors contexte par défaut. Les autres skills vendor >20 KiB sont optionnelles.

**Inventaire exhaustif horodaté :**
[184 textes et gabarits identifiés](agent-text-inventory-20261205.tsv),
issus des tailles Git de `master`. Cette annexe distingue les règles Cursor
conditionnelles, les prompts juridiques publics non injectés et les workflows
non-LLM. L'exécution effective d'un modèle n'est pas déduite d'un chemin.

## Classement des règles d'origine

Chaque ligne est un **ensemble normatif atomique** du snapshot indiqué ;
les sous-règles identiques sont regroupées. Lignes jumelles désignent la
contradiction et la décision retenue.

| Fichier:ligne (snapshot initial) | Règle | Classe | Destin |
| --- | --- | --- | --- |
| `AGENTS.md:3` | Roadmap canonique et sources | DÉTERMINISTE | Table des sources dans `pass_triage.py` |
| `AGENTS.md:7` | Branche dédiée, PR Draft, pas de merge | GARDE-FOU | Refus `master`, PR Draft vérifiée, test |
| `AGENTS.md:8` | Ne pas bypass CI/BetterLeaks/privacy | GARDE-FOU | Hooks existants conservés, test de marqueurs |
| `AGENTS.md:9` | Skill privacy avant pièce familiale | GARDE-FOU | Politique privacy conservée, marqueur |
| `AGENTS.md:10` | Aucun secret/corpus privé vers tiers | GARDE-FOU | Privacy gates + prose de sécurité |
| `AGENTS.md:11` | Ne jamais déclarer une gate PASS sans SHA | DÉTERMINISTE | Cache SHA + `report` |
| `AGENTS.md:12` | Deux derniers Quality `master` réussis | DÉTERMINISTE | Décision de silence et preuve CI |
| `AGENTS.md:16` | Workstation : outils locaux seulement | DÉTERMINISTE | Détection clone et outils, refus sinon |
| `AGENTS.md:17` | Codex réel : capacités observées | DÉTERMINISTE | Même exécutable, aucun accès implicite |
| `AGENTS.md:18` | API sans clone : ne pas inventer L3 | GARDE-FOU | Refus checkout ; `NOT_RUN` |
| `AGENTS.md:19` | Poursuivre sans contournement | JUGEMENT | Réparer le lot réalisable |
| `AGENTS.md:23–26` | PR compatible avant nouvelle PR | DÉTERMINISTE | API REST `pulls`, `PR_CREATE` |
| `AGENTS.md:27–30` | Base fraîche, pas de force push | GARDE-FOU | `BASE_STALE`, pas de rebase automatique |
| `AGENTS.md:31–35` | Un lot cohérent, urgence documentée | JUGEMENT | Skill courte |
| `AGENTS.md:36–38` | Gates sans bypass, statut distinct | GARDE-FOU | Hooks + états `report` |
| `AGENTS.md:42` | Dépôt et HEAD avant item | DÉTERMINISTE | `checkout`, `choose` |
| `AGENTS.md:43` | Préflight Workstation | DÉTERMINISTE | Garde de commande locale, une par ITEM |
| `AGENTS.md:44` | Charger le skill adapté | JUGEMENT | Sélection spécifique seulement |
| `AGENTS.md:45` | Correction/test/fix/publish et ordre | DÉTERMINISTE | `start/check`, gates existantes |
| `AGENTS.md:46` | QG_* = prochain diagnostic | DÉTERMINISTE | Priorité d'échec ; cause à réparer |
| `AGENTS.md:47` | Rapport final exact-SHA | DÉTERMINISTE | `report` |
| `AGENTS.md:49` | Reviewer en lecture seule, Context7 optionnel | GARDE-FOU | Keep reviewer, aucun réseau requis |
| `AGENTS.md:51` | Index Next et codemod auto si absent | CONTRADICTION | Voir collision avec ligne 16 |
| `AGENTS.md:55` | Guides Next locaux | GARDE-FOU | Maintenu, aucun codemod automatique |
| `AGENTS.md:59` | Mesurer coût CI avant nouvelles gates | DÉTERMINISTE | Audit CLI existant, pas de budget inventé |
| `CLAUDE.md:3` | Français et autorité AGENTS | JUGEMENT | Maintenu court |
| `CLAUDE.md:7–8` | Vérification locale et plan | DÉTERMINISTE | `start` |
| `CLAUDE.md:9` | Fix, commit, publish, preuve | DÉTERMINISTE | `check`, puis gates existantes |
| `CLAUDE.md:10` | Budget de workers navigateur | DÉTERMINISTE | Plan capacité existant, pas de duplication |
| `CLAUDE.md:11` | Draft + privacy | GARDE-FOU | Vérification et politique |
| `CLAUDE.md:13` | Mode API = pas de faux build | GARDE-FOU | `NOT_RUN` |
| `CLAUDE.md:15` | Architecture i18n/legacy | JUGEMENT | Maintenu par lien spécialisé |
| `CLAUDE.md:17–20` | Reuse PR, rebase, lot unique | DÉTERMINISTE | Priorités et vérifications script |
| `roadmap-local-first/SKILL.md:9` | Sélection BB-xx | DÉTERMINISTE | ITEM script |
| `roadmap-local-first/SKILL.md:13` | PR fusionnée : reprendre branche fraîche | DÉTERMINISTE | PR/base/HEAD |
| `roadmap-local-first/SKILL.md:14` | Cas bloqué : avancer indépendamment | JUGEMENT | Skill épurée |
| `roadmap-local-first/SKILL.md:16–18` | Choix commandes/workstation | DÉTERMINISTE | Script + refus |
| `roadmap-local-first/SKILL.md:22` | Skills conditionnels | JUGEMENT | Réduit à confidentialité et sujet |
| `roadmap-local-first/SKILL.md:26` | Plus petit test puis correction | JUGEMENT | Prose |
| `roadmap-local-first/SKILL.md:27–29` | État QG, attendre, Draft | DÉTERMINISTE | `check` et garde PR |
| `quality-follow-up/SKILL.md:17–25` | Merge != PASS | DÉTERMINISTE | État exact-SHA |
| `quality-follow-up/SKILL.md:31–39` | Classifier premier échec | DÉTERMINISTE | `MASTER_RED` / `PR_RED` |
| `quality-follow-up/SKILL.md:41–59` | Corriger formatter/lint et code | JUGEMENT | Correction courte et test |
| `quality-follow-up/SKILL.md:62–68` | Retenter sur SHA correct | DÉTERMINISTE | Cache par SHA |
| `quality-follow-up/SKILL.md:72–84` | API-only n'est pas L3 | GARDE-FOU | `NOT_RUN` |
| `quality-follow-up/SKILL.md:86–103` | Issue bot deux green et pas intervention | GARDE-FOU | Vérification stricte + revue humaine |
| `quality-follow-up/SKILL.md:105–125` | Résiduel dans roadmap | JUGEMENT | Une ligne de suivi, sans doublon |
| `quality-follow-up/SKILL.md:129–143` | Terminé selon preuves et 2 green | DÉTERMINISTE | `report`, pas de PASS implicite |
| `copilot-instructions.md:15–27` | Protocole alternatif de publication | CONTRADICTION | Même source exécutable obligatoire |

### Contradictions arbitrées

| Deux sources originales | Collision | Décision |
| --- | --- | --- |
| `AGENTS.md:51` vs `AGENTS.md:16` | Générer les règles Next par `npx` si docs absentes vs aucun téléchargement implicite | Supprimer index auto-généré ; lire uniquement guides locaux existants |
| `CLAUDE.md:9` vs `AGENTS.md:45` | Deux chemins de publication présentés comme une boucle autonome | Une décision `ITEM` par script ; conserver une seule gate projet existante |
| `copilot-instructions.md:25` vs `AGENTS.md:7` | `ready_for_review` suggéré alors que PR Draft imposée | **Draft par défaut** ; promotion uniquement après décision explicite |
| `roadmap-local-first/SKILL.md:18` vs `AGENTS.md:36–38` | Maintenance peut éviter des contrôles lourds, sans jamais exonérer de sécurité | `NOT_RUN` pour ce qui n'a pas été exécuté ; gate canonique toujours applicable au scope |

## Régressions isolées du prompt

- Le refus après une attente unique, la CI `master` rouge ignorée, le test rouge
  déclassé en proposition et l'icône de succès inventée sont désormais des
  scénarios nommés dans `unit-tests/test_agent_pass_triage.py` et
  `unit-tests/test_agent_instruction_contract.py`, pas quatre rappels
  accumulés dans chaque skill.
- **SILENCE=INTERDIT** lorsque la dernière CI est rouge, absente, bloquée,
  ou que le modèle n'a pas de preuve locale ; le script écrit ce verdict.
- La commande `gateway-example` ne déploie pas LiteLLM ; les modèles et
  tarifs de la passerelle exigent une recette réelle distincte.

## Validation trois modèles sur le même lot

SHA candidat : **à renseigner au HEAD exact de la PR #300 lors de la recette**.

| Modèle | Raisonnement | Durée | Coût mesuré | Travail réel | Verdict |
| --- | --- | --- | --- | --- | --- |
| `gpt-4.1` | non | NOT_RUN | NOT_RUN | NOT_RUN | NOT_RUN |
| `gpt-5.3-codex` | oui, medium | NOT_RUN | NOT_RUN | NOT_RUN | NOT_RUN |
| `Claude` | oui | NOT_RUN | NOT_RUN | NOT_RUN | NOT_RUN |

**Réception Workstation** : depuis un clone synchronisé sur la PR,
exécuter `python3 scripts/agent/pass_triage.py start --root "$PWD"`,
`check`, puis `report` **dans trois sessions indépendantes** du runner,
avec le **même SHA**, même ITEM et environnement équivalent. Collecter le
modèle réellement servi (y compris les fallbacks), la durée wall-clock et
les coûts de la passerelle (LiteLLM/Langfuse). Une réponse narrative d'un
modèle sans commande réellement exécutée est `NOT_RUN`.
