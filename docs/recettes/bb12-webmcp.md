# BB-12 — Réception WebMCP en Preview

## Item

BB-12, outils publics en lecture seule pour agents navigateur. Option minimale :
`list_public_pages`, sans argument, champs `locale` et `path` uniquement.
Aucun document, contenu familial, NRE, archive, contact détaillé ou ressource
Abduction n’est exposé. La production reste inactive ; aucun GO implicite.

## Préconditions

Mainteneur Workstation : Preview autorisée au SHA exact de la PR, navigateur
avec `window.toolManager` et navigateur sans cette API ; outils de développement
ouverts. Ne jamais copier de cookies ni de contenu privé dans les reçus.
Le déploiement Preview est une action séparée, non exécutée par cette passe.

## Commandes

Depuis le clone au SHA à recevoir :

```sh
git rev-parse HEAD
node --import tsx --test unit-tests/webMcpPublicTools.test.ts
npm run check:prebuild
just p0
```

Dans le navigateur, ouvrir `/contact`, puis `/en/contact` sur la même Preview.
Avec l’API WebMCP : invoquer `list_public_pages` sans argument. Relever dans
Network uniquement les propriétés de la requête `/webmcp-pages.json`, sans
cookies ni en-tête d’authentification. Bloquer cette requête puis recommencer.
Naviguer vers `/home-preview`, `/abduction` et `/nre` : vérifier le retrait des
outils ; charger directement ces routes et vérifier l’absence d’import du
module d’outils. Refaire sans `window.toolManager` sur un nouveau contexte.

## Critères d'acceptation

- Un seul outil, trois chemins pour la langue courante ; aucun champ supplémentaire.
- Lecture GET même origine, `credentials: "omit"`, aucune redirection ni tentative authentifiée.
- Sans API et sur routes exclues : aucun module d’outils téléchargé ni enregistré.
- Navigation/langue/démontage : annulation de l’ancien enregistrement.
- 401/403/404 ou réseau bloqué : indisponible, aucun contenu deviné.
- Hors Preview : endpoint 404 et outil inactif, indépendamment des cookies.
- Contrat `tests/home-preview-analytics-network.spec.ts` vert sur la Preview.

## Reçu

NOT_RUN : navigateur WebMCP et Preview non disponibles dans cette passe devbox.
Responsable : mainteneur Workstation, à la prochaine Preview autorisée.
Consigner SHA, URL Preview, navigateur/version, date, API présente/absente,
preuves réseau expurgées, résultat par critère ; reçu privé hors Git.
GO production : propriétaire uniquement après revue de ces preuves.

23/12/2026, session cloud : critères automatisés dans `tests/webmcp.spec.ts` avec un `window.toolManager` **synthétique** (Chromium bureau et Pixel 5). Build local `VERCEL_ENV=preview` : 12 PASS, 2 SKIP ; build de production : 6 PASS, 8 SKIP (endpoint 404, outil inactif). Couvert : outil unique, trois chemins, lecture sans cookie, 401/403/404 et réseau bloqué, retrait à la navigation, routes exclues, absence d’API. La suite CI la rejoue sur chaque Preview. **NOT_RUN** : navigateur WebMCP réel, Preview Vercel, absence de téléchargement du module sur les routes exclues.

23/12/2026, propriétaire : « BB-12 pas besoin ». Recette sur navigateur WebMCP réel et GO production **non poursuivis** ; aucune acceptation déduite. Code Preview et tests conservés, production inactive.
