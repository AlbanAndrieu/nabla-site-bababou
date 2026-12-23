# Passe roadmap du 21 décembre 2026

## Diagnostic de l’item imposé

`CI_ROUGE`, BB-02, axe A : `gh run view 50688548310 --log-failed` ne produit aucune ligne. La lecture des métadonnées établit CANCELLED sur `83c10fbb`, pendant ZAP. Le run suivant `50688883961` est SUCCESS sur `48838e4d`. La concurrence annule les scans précédents ; cause probable, non prouvée par les logs inaccessibles. Aucun défaut de code reproduit : aucun correctif artificiel, changement de workflow ou relâchement de contrôle.

Les deux derniers runs CI (Quality and Security) de master lus le 21/12 sont SUCCESS : `50688466012` (`83c10fbb`) et `50664028417` (`a963a5d9`). Ce constat ne transforme pas la CI de la future branche en PASS et aucune issue n’est clôturée.

## Consolidation

- Statuts/preuves : DAST courant et annulation distingués dans BB-02 ; MEDIUM historiques conservés sans décompte inventé.
- Doublons/obsolètes : ancien constat DAST remplacé dans la synthèse ; correction de la couverture Nuclei déjà prouvée le 16/12 dans le tableau d’ordre, sans réalisation attribuée à cette passe.
- Recommandation prioritaire : recevoir le rapport courant puis l’import séparément ; ne pas relancer ZAP pour remplacer un scan déjà réussi.
- Refactoring/performance non effectué : aucun défaut applicatif ni chemin coûteux reproduit dans cet item documentaire. Coder reprend uniquement si une preuve ciblée apparaît.

## Dépendances restantes

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-02 — rapport DAST et import | RUNTIME | Journaux détaillés refusés par le proxy ; rapport courant non lu, projection/import SKIPPED. Aucun échec du site déduit. | `docs/recettes/bb02-dast-production.md` ([fiche Workstation](../recettes/bb02-dast-production.md)), mainteneur à la prochaine réception privée |
| BB-02 — publication du lot | CODE | `just quality-fix` échoue à préparer les hooks : dépendances Go redirigées vers `storage.googleapis.com`, refus Forbidden du proxy. Aucun contrôle désactivé. | Mainteneur de la devbox : rendre les dépendances verrouillées disponibles par le chemin réseau approuvé, puis coder relance les portes et reprend cette branche |

| BB-03 | RUNTIME | Contrats existants PASS ; aucun navigateur sur Preview exécuté depuis la devbox, rendu réel non reçu. | `docs/recettes/bb03-react-preview.md`, mainteneur lors de la prochaine Preview autorisée |

| BB-09 | RUNTIME | Contrats source exécutés ; navigateurs, zoom natif et PDF non reçus depuis la devbox. | `docs/recettes/bb09-accessibilite.md`, mainteneur à la prochaine Preview autorisée |

| BB-05 | RUNTIME | Contrats contacts PASS ; parité visuelle et clavier non reçus depuis la devbox. | `docs/recettes/bb05-contacts.md`, mainteneur à la prochaine Preview autorisée |

## Vérifications locales du lot documentaire

- `npm run check:prebuild` : PASS, dont 862/862 tests unitaires et les deux contrôles de confidentialité.
- `just p0` : PASS, 299/299 contrats hors ligne et documentation roadmap.
- `git diff --check` : PASS.
- `just quality-fix` : FAIL, préparation des hooks bloquée par le proxy (voir ci-dessus), pas un défaut applicatif reproduit.
- Build, navigateurs, rapport DAST courant et import : NOT_RUN ; aucun changement applicatif, pas de réception Workstation dans cette passe.

## Limite de publication et reprise

Le moteur refuse une nouvelle Draft pour un lot exclusivement documentaire : aucun défaut applicatif reproduit, aucun code artificiel ajouté. BB-11 n’a pas été traité par cette passe de l’après-midi ; ses contrats ont été exécutés par la passe du matin (ci-dessous). Les recettes restent ouvertes auprès du mainteneur Workstation ; la reprise de publication dépend des portes obligatoires et d’un lot de code pertinent, pas d’un contournement du refus.

## Passe du matin (09:44–09:53, reprise le 22/12)

Une passe antérieure du même jour, coupée avant publication, avait traité BB-03, BB-05/BB-11 et BB-10 en plus du même diagnostic DAST. Son travail utile est repris ici sans doublon de fiche : BB-11 rejoint la [fiche BB-05](../recettes/bb05-contacts.md) et BB-10 reçoit sa [fiche PT-01](../recettes/bb10-parite-agents.md).

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-11 | RUNTIME | Parité statique des 13 messages PASS (11 contrats) ; impression/PDF, Preview et revue éditoriale non reçues | `docs/recettes/bb05-contacts.md`, mainteneur à la prochaine Preview autorisée |
| BB-10 | RUNTIME | 38 tests Python, 4 contrats coordination/CSS et auto-test synthétique PASS ; révision installée et parité PT-01 non reçues, responsabilité externe au dépôt | `docs/recettes/bb10-parite-agents.md`, mainteneur nabla-openclaw puis Workstation |

Vérifications de cette passe : contrats BB-03 (cartes, audiences, contrôles) 23/23 PASS, `npm run check:prebuild` PASS (862/862), `just p0` PASS (299/299), `just quality-fix` FAIL d’environnement (même 403 proxy). Aucun hotspot mesuré justifiant un refactoring BB-10 ; aucune modification ni activation du moteur externe.

## Passe BB-12 du 23/12

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-12 | RUNTIME | Preview exacte et navigateur WebMCP non reçus depuis la devbox ; aucune production activée | docs/recettes/bb12-webmcp.md |

Consolidation : BB-12 passe de proposition à implémentation minimale Preview ;
aucune réalisation historique réattribuée. Les contacts détaillés et ressources
Abduction restent des candidats, pas des outils annoncés comme livrés.
Priorité : recevoir la Preview et la navigation avant tout GO production.
Pas d’optimisation mesurée : aucun chemin coûteux reproduit ; coder reprend
uniquement sur une mesure pertinente, sans gain de performance inventé.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-01 | DÉCISION (publication) | Décision du 19/12 : classification pièce par pièce suspendue ; inventaire existant vérifié sur fixtures synthétiques, aucune pièce relue/modifiée | Propriétaire : choix explicite par pièce avant reprise, `openspec/changes/prepare-private-access-gates/tasks.md:6` |

BB-01, 23/12 : contrats `unit-tests/publicDocumentsInventory.test.mjs` PASS.
Aucune reprise de classement, suppression ou publication de pièce autorisée.
La part code d’inventaire est historique ; aucun succès nouveau attribué.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-06 | DÉCISION (publication) | Décision du 19/12 maintenue : reprise des faits NRE suspendue, aucune édition ni fait nouveau | Propriétaire : décision éditoriale explicite, `openspec/changes/prepare-private-access-gates/tasks.md:6` |

BB-06, 23/12 : contrats existants `unit-tests/nreVisitLedger.test.mjs` PASS ;
aucun fait NRE ou donnée familiale modifié, aucune recette éditoriale déduite.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-07 | DÉCISION (WAN) | Compte Cloudflare et exposition non autorisés ; passerelle JWT/ACL relève de nabla-compose, pas du site client | docs/recettes/bb07-acces-prive.md ; propriétaire et mainteneur nabla-compose |

BB-07, 23/12 : 11 contrats existants du parcours documentaire public PASS.
Aucune passerelle ni règle d'accès modifiée ; tests 401/403/JWT runtime NOT_RUN.
La matrice de réception synthétique est écrite, pas présentée comme exécutée.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-08 | RUNTIME | Export Vercel actuel et réception des alertes non accessibles depuis la devbox, aucun jeton Vercel disponible | docs/recettes/bb08-finops.md |

BB-08, 23/12 : contrats du parseur `unit-tests/vercelUsageBudget.test.mjs` PASS.
Mesures historiques conservées, aucun gain ou budget actuel inféré des tests.
