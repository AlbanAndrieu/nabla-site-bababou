# Passe roadmap du 21 décembre 2026

## Pourquoi — BB-02, axe A prioritaire

Le moteur impose `CI_ROUGE` pour Production DAST #50688548310. Avant toute
réparation, les métadonnées révèlent un run **annulé**, pas une vulnérabilité
reproduite. Le run suivant #50688883961 est **SUCCESS** sur `48838e4d`.
La concurrence `production-dast` avec `cancel-in-progress: true` et le départ
du second run avant la fin du premier sont compatibles avec une substitution ;
la cause exacte reste non prouvée, faute de journal accessible (403 proxy).
Aucun changement de workflow, de contrôle de sécurité ou de code applicatif
n'est justifié par ces seuls faits. Aucun commit artificiel de correctif.

## Preuves et portée

- `gh run view 50688548310 --log-failed` : sortie vide ; la lecture alternative
  des métadonnées montre `cancelled`, scan annulé et enforcement en échec.
- `gh run view 50688883961 --json conclusion,headSha,jobs,url` : `success`,
  préflight/scan/conservation du rapport réussis ; projection/import H13
  `skipped`. Aucun résultat chiffré du SARIF récent n'est inventé.
- Artefact `zap-production-safe-50688883961` présent, non expiré ; son contenu
  n'a pas été téléchargé. Lecture directe du journal : 403 proxy, sans contournement.
- Les deux derniers jobs Quality master #50688466012 (`83c10fbb`) et
  #50664028417 (`a963a5d9`) sont `success`. Preview `skipped` reste non reçu.

## Consolidation

Statuts BB-02 et preuves DAST/Quality réconciliés dans la roadmap ; anciens
constats conservés comme historiques, archive du 05/12 explicitement datée.
Priorité inchangée A → B → E → D → C. Réception recentrée sur le SARIF exact-SHA
et l'import, pas sur une nouvelle correction ou un nouveau scan non autorisé.
Optimisation/refactoring omis : aucune anomalie de code reproduite dans cet
item ; mainteneur Workstation reprend d'abord la preuve ci-dessous.

## Dépendances restantes

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-02 / DAST Production | RUNTIME | Contenu SARIF récent NOT_RUN : proxy devbox refuse le blob GitHub (403) ; projection/import H13 SKIPPED, réception non démontrée | Fiche `docs/recettes/bb02-dast-production.md` ([Recette Workstation](../recettes/bb02-dast-production.md)), mainteneur ; prochain artefact disponible |
| Publication de la passe | OUTILLAGE | `just quality-fix` FAIL : installation pre-commit interrompue par 403 du proxy sur des dépendances Go servies par `storage.googleapis.com` ; aucun contrôle désactivé | Mainteneur devbox : rendre disponibles les dépendances épinglées via le provisionnement autorisé, puis relancer les gates et la publication Draft |

## BB-03 — Item suivant imposé

Implémentation déjà présente sur master ; les contrats cartes, audiences et
contrôles natifs sont **PASS 23/23**. Aucune régression de code reproduite,
pas de modification artificielle des composants. La réception en navigateur
est isolée dans une fiche exécutable ; pas de nouvelle dépendance ni de déploiement.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-03 | RUNTIME | Recette Preview exacte NOT_RUN : navigateur et Preview autorisée non disponibles sur devbox | `docs/recettes/bb03-react-preview.md`, mainteneur Workstation |
| BB-09 | RUNTIME | WCAG, trois moteurs et rendu impression sur Preview NOT_RUN pour la même limite | `docs/recettes/bb03-react-preview.md`, mainteneur Workstation |

## BB-05 — Item suivant imposé

Contrats existants de contacts, confidentialité et migrations React :
**PASS 11/11**, incluant la parité statique des 13 messages BB-11. Aucun contenu
familial, contact ni archive modifié. La recette commune ne clôture aucun item.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-05 | RUNTIME | Contacts/clavier sur Preview NOT_RUN : Preview autorisée et navigateur indisponibles sur devbox | `docs/recettes/bb05-contacts-react.md`, mainteneur Workstation |
| BB-11 | RUNTIME | Archives/impression sur Preview NOT_RUN : même limite ; revue éditoriale distincte | `docs/recettes/bb05-contacts-react.md`, mainteneur Workstation |

## BB-10 — Item suivant imposé

Contrats natifs **38/38 Python**, **4/4 coordination/CSS**, auto-test synthétique
**8 tâches PASS**, sans fournisseur ni nouvelle dépendance. Pas de hotspot
mesuré justifiant un refactoring. Extension et déploiement du moteur externes
au dépôt : aucune modification ni activation tentée.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-10 | RUNTIME | PT-01 : révision installée/extension épinglée et reçus de parité NOT_RUN, responsabilité externe au dépôt | `docs/recettes/bb10-parite-agents.md`, mainteneur nabla-openclaw puis Workstation |

## Vérifications locales de cette passe

- Contrats navigation documentaire et identifiants roadmap : **PASS 10/10**.
- `npm run check:prebuild` : **PASS**, dont **862/862** tests unitaires,
  ESLint, Stylelint, types et deux contrôles de confidentialité.
- `just p0` : **PASS 299/299** contrats hors ligne et préflight.
- `just quality-fix` : **FAIL d'environnement** (installation pre-commit,
  403 proxy sur dépendances Go), pas un défaut de documentation démontré.
- Publication stricte, CI du nouveau lot, déploiement et acceptation :
  **NOT_RUN**, tant que la gate pre-commit ne peut pas aboutir.
