# BB-03 — parité React sur Preview

## Item

BB-03, axe B : recevoir les deux surfaces de revue et préserver l’accueil historique. La part code est déjà fusionnée ; ne pas confondre contrats hors ligne et rendu réel.

## Préconditions

Mainteneur sur Workstation ; navigateurs déjà installés, dépendances verrouillées et URL Preview autorisée associée au SHA choisi. Conserver les captures hors Git dans un espace privé. Aucun contenu, document, redirection ou accueil public à modifier. L’accès Preview n’est pas disponible sur la devbox.

## Commandes

Depuis le clone du SHA candidat, vérifier son identité et utiliser la Preview correspondante :

```bash
git rev-parse HEAD
node --test unit-tests/homeCardsRecette.test.mjs \
  unit-tests/homeAudienceSplit.test.mjs unit-tests/homeAudienceUx.test.mjs \
  unit-tests/homePreviewControlsContract.test.mjs
just homepage-validation-list
: "${BASE_URL:?URL Preview autorisée du SHA candidat requise}"
BASE_URL="$BASE_URL" just homepage-validation
```

Ne pas lancer `home-cutover-verify` ni activer de variable de bascule ; en cas de 403/429/challenge, noter la recette bloquée sans contourner le filtrage. Aucun téléchargement de navigateur implicite. Si la Preview est protégée, utiliser exclusivement l’accès approuvé de la Workstation, sans copier de secret dans un reçu.

## Critères d'acceptation

- Sept cartes Home et sept Abduction dans les quatre langues, images réellement chargées, liens et ancres fonctionnels.
- Footer, navigation clavier, impression/PDF, anciennes URL et accueil historique préservés ; contrôle manuel en complément des tests.
- Routes de revue non indexables ; Chromium, Firefox et WebKit réussis sur le même SHA.
- Aucun résultat de source ni ancienne CI ne suffit à accepter le rendu. GO éditorial et bascule de `/` restent séparés.

## Reçu

21/12/2026 : `node --test unit-tests/homeCardsRecette.test.mjs` PASS (5/5) sur la base `48838e4d` plus modifications documentaires ; code existant vérifié, aucune fonctionnalité nouvelle. Liste Playwright énumérée localement, navigateurs **NOT_RUN** : Preview et recette Workstation indisponibles ici. Le mainteneur complète SHA, URL privée, date et résultats lors de la prochaine réception, sans exporter de contenu familial.

21/12/2026 (passe du matin, devbox) : 23/23 contrats cartes, audiences et contrôles natifs PASS ; navigateurs NOT_RUN.

22/12/2026, Workstation : build de production local du code `48838e4d` (seule la doc diffère), `CI=1 just homepage-validation` : premier passage 175 PASS / 5 FAIL Chromium — requêtes vers `app.strix.ai` (badge Strix, #346) sur les pages de revue. Badge remplacé par un lien texte, `img-src` resserré : **180/180 PASS** Chromium, Firefox, WebKit. Preview Vercel protégée NOT_RUN (secret de contournement disponible seulement dans GitHub) ; contrôle manuel impression/anciennes URL NOT_RUN.

23/12/2026, devbox : défaut reproduit hors navigateur dans `GalleryCardMedia` : après une erreur de chargement, une nouvelle source conservait le fallback de la précédente. Erreur désormais liée à sa source ; test de transition rouge avant, vert après. Contrats de carte exécutés sans recette Preview, sans nouvelle réception éditoriale.

23/12/2026, CI : [Playwright sur Preview #51400178303](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/51400178303) SUCCESS sur le SHA exact `8f759f74` (PR #355, suite complète, **Chromium seul**), correctif `GalleryCardMedia` inclus ; [ZAP Preview #51400347673](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/51400347673) SUCCESS. Firefox, WebKit, impression, anciennes URL et revue éditoriale sur Preview **NOT_RUN**.
