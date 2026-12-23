# BB-05 / BB-11 — réception des contacts et archives React

## Item

BB-05, axe B : parité des contacts et personnes contactées déjà implémentés. BB-11 : archives autorités (13 messages) et documents externes. Aucune redirection n’est autorisée par cette recette.

## Préconditions

Mainteneur sur Workstation avec Preview autorisée au SHA exact et navigateurs préinstallés. Lire `protect-family-privacy` avant la revue. Comparaison visuelle uniquement des sources publiques approuvées ; ne pas éditer, recopier ou exporter le contenu familial ni les messages d’archives. Conserver les reçus privés hors Git.

## Commandes

```bash
git rev-parse HEAD
node --import tsx --test unit-tests/publicReactMigrations.test.mjs \
  unit-tests/contact-email-surface.test.ts \
  unit-tests/privacy-contact-locales.test.ts unit-tests/contact-next-contract.test.ts
: "${BASE_URL:?Preview autorisée du SHA candidat requise}"
BASE_URL="$BASE_URL" npm exec --no -- playwright test tests/people-contacted.spec.ts \
  tests/react-migrations.spec.ts \
  --project=chromium --project=firefox --project=webkit
```

Comparer localement les cartes à la source approuvée `public/arf.json`, sans en faire une copie dans le compte rendu. Tester au clavier, liens historiques, langues et footer ; ne pas envoyer de message de contact.

## Critères d'acceptation

- Parité des cartes, contacts et liens avec les sources approuvées, dans les langues prévues.
- Focus clavier, liens historiques et footer fonctionnels ; erreur de chargement traitée sans résultat inventé.
- Archives React (BB-11) : 13 ancres/messages dans l’ordre, contenu approuvé inchangé, liens, footer et impression/PDF lisibles ; une page approuvée publique ne devient pas « Request a copy ».
- Chromium/Firefox/WebKit reçus sur le même SHA ; aucune redirection ni acceptation éditoriale déduite d’un test local.

## Reçu

21/12/2026 : contrats unitaires contacts et confidentialité/langues PASS ; scénarios Playwright énumérés uniquement. Parité visuelle, clavier et Preview **NOT_RUN** depuis la devbox (réception Workstation indisponible). Mainteneur : compléter SHA/date et verdict à la prochaine Preview autorisée, sans données nominatives dans le reçu.

21/12/2026 (passe du matin, devbox) : 11/11 contrats ciblés PASS, dont `publicReactMigrations.test.mjs` (parité statique des 13 messages BB-11, contacts et footer). Impression, clavier et réception éditoriale **NOT_RUN**.

22/12/2026, Workstation : même build, `tests/people-contacted.spec.ts` **11 PASS, 1 SKIP** sur trois moteurs. Parité visuelle manuelle avec `public/arf.json` NOT_RUN ; aucune redirection.

22/12/2026, Workstation, build de production local du même code : `tests/react-migrations.spec.ts` **27/27 PASS** (annuaire et trois liens de footer, 13 ancres des archives, versions historiques accessibles ; quatre langues, trois moteurs) ; contrats ciblés 11/11 PASS. Impression/PDF, Preview Vercel et revue éditoriale BB-11 **NOT_RUN** ; aucune redirection.

23/12/2026, devbox, BB-05 : contrats `publicReactMigrations.test.mjs` et `homepageLegalResourcesParity.test.mjs` PASS ; aucune donnée de contact ou pièce modifiée. Parité visuelle et Preview non reçues, redirections toujours non autorisées.

23/12/2026, devbox, BB-11 : contrats existants des migrations publiques PASS ; aucun contenu d’archive ni document modifié. Impression/PDF, Preview et revue éditoriale restent NOT_RUN, sans réception déduite du correctif de galerie.
