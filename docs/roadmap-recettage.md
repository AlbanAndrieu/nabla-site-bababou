# Roadmap de recettage

La [roadmap principale](roadmap.md) conserve les priorités BB-xx ; cet index ne crée aucun backlog concurrent.

| Item | Fiche | État | Responsable et déclencheur |
| --- | --- | --- | --- |
| BB-02 — DAST Production | `docs/recettes/bb02-dast-production.md` ([recette](recettes/bb02-dast-production.md)) | DAST du 23/12 SUCCESS ; rapport courant NOT_RUN, projection/import SKIPPED. Réception du 22/12 historique (0 HIGH, 5 MEDIUM), non renouvelée | Mainteneur, qualification des 5 MEDIUM puis recette Preview exact-SHA |
| BB-03 — parité React | `docs/recettes/bb03-react-preview.md` ([recette](recettes/bb03-react-preview.md)) | Correction hors navigateur (23/12), Chromium Preview `8f759f74` SUCCESS ; autres moteurs/zoom/PDF NOT_RUN ; build local 180/180 PASS historique (22/12) | Mainteneur, prochaine Preview autorisée au SHA exact |
| BB-09 — accessibilité | `docs/recettes/bb09-accessibilite.md` ([recette](recettes/bb09-accessibilite.md)) | Axe/clavier/320 px/SEO PASS sur build local (22/12) ; zoom natif 200 % et PDF NOT_RUN | Mainteneur, prochaine Preview autorisée au SHA exact |
| BB-05 — contacts | `docs/recettes/bb05-contacts.md` ([recette](recettes/bb05-contacts.md)) | E2E 11 PASS, 1 SKIP sur build local (22/12) ; parité visuelle et Preview NOT_RUN | Mainteneur, prochaine Preview autorisée au SHA exact |
| BB-11 — archives | `docs/recettes/bb05-contacts.md` ([recette](recettes/bb05-contacts.md)) | E2E 27/27 PASS sur build local (22/12) ; impression/PDF, Preview et revue éditoriale NOT_RUN | Mainteneur, prochaine Preview autorisée au SHA exact |
| BB-10 / PT-01 — parité agents | `docs/recettes/bb10-parite-agents.md` ([recette](recettes/bb10-parite-agents.md)) | Triage des chemins corrigé et contrats natifs PASS (30/12) ; hooks communs reçus (24/12), 13 fichiers contrôlés ; PT-01/R2 spécifié #365, parité extension NOT_RUN | Mainteneur nabla-openclaw pour l'extension et ses preuves, puis Workstation |
| BB-12 — WebMCP | `docs/recettes/bb12-webmcp.md` ([recette](recettes/bb12-webmcp.md)) | Outil minimal Preview codé, tests locaux ; PAUSE décidée le 23/12, production inactive | Aucune relance sans décision indépendante |
| BB-01 — documents | `docs/recettes/bb01-documents.md` ([recette](recettes/bb01-documents.md)) | Docling synthétique PASS le 24/12 ; OpenRAG, instantané et qualification réelle NOT_RUN | Parcage jusqu’à preuve privée disponible ; importeur synthétique autonome côté Compose |
| BB-07 — accès privé | `docs/recettes/bb07-acces-prive.md` ([recette](recettes/bb07-acces-prive.md)) | Contrats client PASS ; passerelle et réception JWT/ACL NOT_RUN, aucune activation | Mainteneur nabla-compose pour passerelle ; propriétaire pour WAN/compte puis Workstation |
| BB-08 — FinOps | `docs/recettes/bb08-finops.md` ([recette](recettes/bb08-finops.md)) | Parseur et refus des débordements hors ligne PASS (30/12) ; export Vercel actuel et livraison des alertes NOT_RUN | Propriétaire Workstation à la prochaine tâche hebdomadaire existante |
| BB-13 — copies protégées | [OpenSpec](../openspec/changes/protect-legal-document-deliveries/tasks.md) | Priorité très basse, spécifié, NOT_RUN | Après chantiers existants et preuves BB-01/07 ; clés et pièces privées hors cloud, GO distinct |
