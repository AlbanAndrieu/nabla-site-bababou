# BB-03 / BB-09 — Réception React sur Preview exacte

## Item

BB-03 (parité de l'accueil) et BB-09 (accessibilité, langues, impression et
indexation) restent ouverts jusqu'à recette navigateur indépendante. Le code
existant est conservé, sans recopier ni modifier de contenu familial.

## Préconditions

- Workstation avec dépendances verrouillées et navigateurs Playwright déjà
  installés ; aucune installation automatique ni nouveau déploiement.
- Preview autorisée existante : associer explicitement son URL au SHA complet
  déployé. Ne jamais pointer les tests vers la production par défaut.
- Conserver captures et rapports en stockage privé hors Git ; ne publier que
  les résultats agrégés sans contenu personnel. Aucun GO de bascule de `/`.

## Commandes

Contrats hors ligne depuis le clone :

```bash
node --test unit-tests/homeCardsRecette.test.mjs \
  unit-tests/homeAudienceSplit.test.mjs unit-tests/homeAudienceUx.test.mjs \
  unit-tests/homePreviewControlsContract.test.mjs
just homepage-validation-list
```

Sur Workstation, après vérification manuelle de l'URL et du SHA de la Preview,
avec `BASE_URL` pointant vers cette seule Preview autorisée :

```bash
: "${BASE_URL:?renseigner la Preview autorisée du SHA vérifié}"
CI=1 just homepage-validation
```

Ne pas lancer `home-cutover-verify` ni activer de variable de bascule. En cas
403/429/challenge, noter la recette bloquée, sans contourner le filtrage.

## Critères d'acceptation

- 7 cartes Home et 7 Abduction dans les quatre langues FR/EN/DE/NO : textes,
  ancres résolues, liens conservés, images réellement chargées et non rognées.
- Footer, contact, aller-retour Home/Abduction, aliases historiques conservés.
- Chromium, Firefox et WebKit : clavier et focus, lecteur d'écran si disponible,
  axe, largeur 320 px et zoom 200 %, thèmes et contrôles natifs.
- Impression/PDF lisibles ; cartes sans coupure et contrôles masqués.
- Preview non indexable ; vérifier en-têtes effectifs, sitemap, canonical et
  hreflang. Un contrat de source ne prouve pas ces réponses servies.
- Aucun transfert de pièce privée ; revue éditoriale réservée au propriétaire.

## Reçu

21/12/2026 : **PASS 23/23** contrats ciblés hors ligne sur `7ea25a93` (incluant
les cinq tests `homeCardsRecette.test.mjs`). Implémentation héritée de master,
pas un nouveau développement de cette passe. Playwright sur Preview et recette
visuelle **NOT_RUN** : devbox sans réception navigateur/Preview autorisée.
Mainteneur Workstation : exécuter à la disponibilité de la Preview exacte,
consigner SHA/URL approuvée, date, résultats par langue/moteur et résidus.
BB-03 et BB-09 restent non ACCEPTED ; aucune bascule publique.
