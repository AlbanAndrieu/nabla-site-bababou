# Passe roadmap du 23 décembre 2026

## Diagnostic BB-02 — CI_ROUGE

Le run imposé `51343100455` est CANCELLED pendant ZAP sur `6f118065`.
Les commandes `gh run view 51343100455 --log-failed` et `--log` rendent
une sortie vide. Le run suivant `51343753274` est SUCCESS sur `6d4ac71b` :
précontrôle, ZAP et conservation privée réussis, projection/import SKIPPED.
Remplacement par concurrence probable, non prouvé. Aucun défaut applicatif
reproduit ; aucun changement de workflow ou contrôle de sécurité justifié.

Quality `51342909483` SUCCESS sur `6f118065` ; le précédent `51342750028`
est FAILURE sur `6d000d72`. Pas deux derniers Quality SUCCESS ; aucune
clôture de panne ni réception de la branche déduite.

## Consolidation

- Statuts/preuves : BB-02 référence le dernier run et distingue annulation,
  scan réussi et rapport non lu.
- Doublons/obsolètes : les agrégats du 22/12 restent historiques ; la fiche
  existante est actualisée, sans nouveau backlog ni duplication de recette.
- Priorité : recevoir le rapport courant et les reçus indépendants avant
  toute conclusion sur les cinq MEDIUM ou l’import.
- Refactoring/performance non effectué : aucun défaut ou chemin coûteux
  reproduit ; coder reprend sur preuve ciblée, aucun gain inventé.

## Dépendances restantes

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-02 — rapport DAST | RUNTIME | Rapport privé courant NOT_RUN sur devbox ; projection/import SKIPPED | `docs/recettes/bb02-dast-production.md`, mainteneur Workstation à la prochaine réception privée |

| BB-03 | RUNTIME | Correctif de fallback vérifié hors navigateur ; Preview du correctif et impression NOT_RUN, accès Preview indisponible ici | docs/recettes/bb03-react-preview.md ; mainteneur Workstation à la prochaine Preview autorisée |

## Correctif BB-03

`GalleryCardMedia` conservait un booléen d’échec après changement de source.
Le test exécute le composant transpilé avec un état React simulé : source initiale,
erreur, nouvelle source, absence de source. Rouge avant (`span` au lieu
d’image), vert après : l’erreur est associée uniquement à la source fautive.
Aucune dépendance ajoutée ni pièce familiale modifiée. Pas de benchmark :
correctif de justesse sans gain de performance revendiqué.

| BB-09 | RUNTIME | Contrats accessibilité, traductions et SEO PASS ; zoom natif et PDF manuels NOT_RUN, absence de recette Workstation | docs/recettes/bb09-accessibilite.md ; mainteneur Workstation à la prochaine Preview autorisée |

| BB-05 | RUNTIME | Contrats de migration et ressources PASS ; parité visuelle et Preview NOT_RUN depuis la devbox | docs/recettes/bb05-contacts.md ; mainteneur Workstation à la prochaine Preview autorisée |

| BB-11 | RUNTIME | Contrats des migrations publiques PASS ; impression/PDF, Preview et revue éditoriale NOT_RUN depuis la devbox | docs/recettes/bb05-contacts.md ; mainteneur Workstation à la prochaine Preview autorisée |

## Vérifications du lot

Contrats locaux exécutés ; aucune recette navigateur ni déploiement.
Les sources publiques et privées, archives et anciennes URL sont inchangées.
La réception existante du 22/12 reste historique, non renouvelée.


## BB-10 — consolidation du 30 décembre

- Statuts/preuves : triage natif corrigé, 53 contrats Python PASS ; la
  parité déployée de PT-01 reste NOT_RUN, sans retrait du CLI natif.
- Doublons/obsolètes : mise à jour de la fiche BB-10 existante ; les reçus
  du 20–24/12 restent historiques, aucun nouveau backlog.
- Priorité : poursuivre les fixtures PT-01/R2 et la convergence autorisée
  côté dépôt ; réception de l'extension réservée au mainteneur nabla-openclaw.
- Pas d'optimisation : correction de justesse, aucun hotspot mesuré ; coder
  reprend la mesure seulement sur preuve de coût, aucun gain revendiqué.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-10 | RUNTIME | Extension commune épinglée et parité réelle NOT_RUN : aucun accès au moteur installé depuis la devbox | docs/recettes/bb10-parite-agents.md ; mainteneur nabla-openclaw à livraison des preuves PT-01 |
| BB-12 | DÉCISION (publication) | Pause propriétaire du 23/12 ; aucune relance ni activation publique sans nouvelle demande | docs/recettes/bb12-webmcp.md ; propriétaire uniquement, code Preview conservé |
| BB-01 | RUNTIME | Contrats synthétiques PASS (30/12), contrôles PDF avec qpdf SKIP ; sources privées, instantané et OpenRAG NOT_RUN depuis la devbox | docs/recettes/bb01-documents.md ; mainteneur nabla-compose pour importeur puis Workstation avec preuves privées |
| BB-06 | DÉCISION (publication) | OpenSpec 1.2 impose de ne pas réactiver les faits NRE sans approbation pièce par pièce ; sources et GO absents | openspec/changes/prepare-private-access-gates/tasks.md:12 ; propriétaire, sur nouvelle décision explicite |
| BB-07 | RUNTIME | 11 contrats client PASS (30/12) ; passerelle JWT/ACL et réception privée NOT_RUN, environnement absent de la devbox | docs/recettes/bb07-acces-prive.md ; mainteneur nabla-compose puis Workstation après revue de la passerelle |


## BB-08 — consolidation du 30 décembre

- Statuts/preuves : trois régressions synthétiques rouges puis vertes ; les
  débordements de conversion, somme et pourcentage sont refusés sans alerte
  exploitable. Les seuils 50/75/90 % existants restent inchangés.
- Doublons/obsolètes : fiche BB-08 et index existants actualisés ; les mesures
  des 13/17 décembre restent historiques, aucun nouveau scheduler.
- Priorité : recevoir un export daté et la livraison réelle des alertes via
  la tâche hebdomadaire existante. Aucun achat ni changement WAF.
- Pas de benchmark : correctif de justesse, aucun hotspot mesuré ; coder
  reprend une optimisation seulement sur preuve de coût.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-08 | RUNTIME | Export Vercel actuel et livraison des alertes NOT_RUN : accès de facturation et jeton absents de la devbox | docs/recettes/bb08-finops.md ; propriétaire Workstation lors de la tâche hebdomadaire existante |

| BB-04 | DÉCISION (publication) | NO-GO : réceptions BB-01/02/03/08/09 et GO exact-SHA absents ; contrats de verrou hors ligne PASS, aucune activation autorisée | docs/homepage-react-cutover.md ; propriétaire après réceptions indépendantes, OpenSpec prepare-private-access-gates tâche 1.2 |


## BB-13 — périmètre de spécification conservé

Contrat 1.1 précisé : PDF dérivé, filigrane neutre, identifiant opaque,
conservation sans suppression, liens BB-01/BB-07. Aucun outil ajouté ni
clé/pièce réelle utilisée ; aucune preuve de crypto ou de rendu revendiquée.
Le mandat explicite reste « spécification seulement » ; choix par défaut
réversibles consignés dans la conception, sans activation du chantier.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| BB-13 | DÉCISION (publication) | Réalisation et distribution non autorisées par le périmètre « spécification seulement » ; clés et pièces privées hors cloud | openspec/changes/protect-legal-document-deliveries/tasks.md:3 ; propriétaire sur demande distincte, sans condition supplémentaire pour BB-04 |


## Amélioration cohérente BB-08 — dates civiles

`--as-of` refusait les formats incorrects mais JavaScript normalisait le
30 février en mars. Le test négatif du CLI échoue avant et passe après
comparaison avec la date UTC normalisée ; aucun calendrier implicite, aucun
changement du seuil de fraîcheur. Contrats FinOps : 18 PASS hors ligne.


## Amélioration cohérente BB-08 — nom de métrique

La sous-chaîne « active cpu » acceptait « Inactive CPU » et produisait un
verdict OK sans consommation Active CPU. Régression rouge puis verte :
frontières alphanumériques explicites, formats Fluid/Active CPU et
séparateurs existants conservés. Contrats FinOps : 19 PASS hors ligne.
