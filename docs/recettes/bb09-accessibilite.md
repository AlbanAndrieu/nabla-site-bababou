# BB-09 — réception accessibilité, langues, SEO et impression

## Item

BB-09, axe B : WCAG 2.2 AA, adaptation aux petits écrans, quatre langues, référencement et PDF. Réutiliser les contrôles existants sans considérer leurs contrats source comme une conformité navigateur.

## Préconditions

Mainteneur sur Workstation ; Preview autorisée au SHA exact, navigateurs préinstallés, rapports/captures privés hors Git. Même cible que la [recette BB-03](bb03-react-preview.md). Aucun document ni contenu familial à recopier ou modifier.

## Commandes

```bash
git rev-parse HEAD
node --import tsx --test unit-tests/accessibilityAxeContract.test.ts \
  unit-tests/accessibilityKeyboardContract.test.ts \
  unit-tests/homepageSeoFooterContract.test.ts \
  unit-tests/homePreviewSeoPolicyEncoding.test.mjs
: "${BASE_URL:?Preview autorisée correspondant au SHA requise}"
BASE_URL="$BASE_URL" just homepage-validation
```

Compléter manuellement le zoom natif 200 % : le test responsive agrandit la police racine, ce qui ne prouve pas le zoom du navigateur. Contrôler Home et Abduction dans les quatre langues à 320 px, navigation clavier, rendu imprimable et PDF, sans publier les captures.

## Critères d'acceptation

- Axe, navigation clavier et focus visibles reçus sur Chromium, Firefox, WebKit ; absence de défilement horizontal non voulu à 320 px.
- Agrandissement du texte et zoom natif 200 % distingués et vérifiés ; aucune conformité WCAG globale déduite d’axe seul.
- Langues, canonical/hreflang, non-indexation Preview, footer et impression reçus sur le même SHA.
- PDF lisible, pas de contenu masqué indûment ; validation manuelle conservée séparément du test automatisé.

## Reçu

21/12/2026 : contrats source axe, clavier, footer/SEO et encodage Preview exécutés avec succès depuis la devbox. `just homepage-validation-list` énumère 300 tests sans les exécuter. Navigateurs, zoom natif, PDF et Preview **NOT_RUN** : réception Workstation non disponible ici. Mainteneur : compléter SHA/date/résultats à la prochaine Preview autorisée ; aucune acceptation implicite.

22/12/2026, Workstation : axe, clavier, responsive 320 px et SEO inclus dans les 180 PASS de `just homepage-validation` (trois moteurs). Production relue dans un navigateur : CSP appliquée, HSTS, canonical `https://bababou.com/`. Zoom natif 200 % et PDF manuels NOT_RUN.

23/12/2026, devbox : contrats existants de mouvement réduit, SEO, traductions des contrôles et cartes exécutés avec succès. Aucun nouveau GO axe, navigateur, zoom natif ou PDF ; recette Workstation encore requise.

23/12/2026, session cloud, build de production local, Chromium et profil Pixel 5 : le lien d’évitement de l’accueil historique restait visible sur 4 px en haut d’écran mobile (cible tactile de 44 px, décalage fixe de 40 px dans `public/theme.css`). Décalage désormais relatif à sa hauteur ; régression `tests/homepage.spec.ts` rouge avant, verte après. Firefox, WebKit, Preview, zoom natif et PDF **NOT_RUN**. Les trois tests 404 qui dépendent des `routes` de `vercel.json` échouent par construction sous `next start` : les recevoir sur Preview.
