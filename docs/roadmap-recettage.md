# File de recettes Workstation

La [roadmap BB-xx](roadmap.md) conserve seule les priorités et décisions.
Une recette n'autorise aucun déploiement, scan actif ou changement de protection.

| Item | Recette | État | Responsable et déclencheur |
| --- | --- | --- | --- |
| BB-02 | [DAST Production](recettes/bb02-dast-production.md) — `docs/recettes/bb02-dast-production.md` | Métadonnées lues ; contenu SARIF récent et import H13 NOT_RUN | Mainteneur Workstation, lecture du dernier artefact disponible ; proxy devbox limité |
| BB-03 / BB-09 | [React Preview](recettes/bb03-react-preview.md) — `docs/recettes/bb03-react-preview.md` | Contrats hors ligne PASS ; recette navigateur NOT_RUN | Mainteneur Workstation, Preview autorisée au SHA exact disponible |
| BB-05 / BB-11 | [Contacts et archives](recettes/bb05-contacts-react.md) — `docs/recettes/bb05-contacts-react.md` | Contrats 11/11 PASS ; recette navigateur NOT_RUN | Mainteneur Workstation, Preview autorisée au SHA exact disponible |
| BB-10 / PT-01 | [Parité agents](recettes/bb10-parite-agents.md) — `docs/recettes/bb10-parite-agents.md` | 38 tests Python et 4 contrats PASS ; parité déployée NOT_RUN | Mainteneur nabla-openclaw pour extension/preuves, mainteneur Workstation pour recette locale |
