# BB-05 — réception des contacts React

## Item

BB-05, axe B : parité des contacts et personnes contactées déjà implémentés. Aucune redirection n’est autorisée par cette recette.

## Préconditions

Mainteneur sur Workstation avec Preview autorisée au SHA exact et navigateurs préinstallés. Comparaison visuelle uniquement des sources publiques approuvées ; ne pas éditer, recopier ou exporter le contenu familial. Conserver les reçus privés hors Git.

## Commandes

```bash
git rev-parse HEAD
node --import tsx --test unit-tests/contact-email-surface.test.ts \
  unit-tests/privacy-contact-locales.test.ts unit-tests/contact-next-contract.test.ts
: "${BASE_URL:?Preview autorisée du SHA candidat requise}"
BASE_URL="$BASE_URL" npm exec --no -- playwright test tests/people-contacted.spec.ts \
  --project=chromium --project=firefox --project=webkit
```

Comparer localement les cartes à la source approuvée `public/arf.json`, sans en faire une copie dans le compte rendu. Tester au clavier, liens historiques, langues et footer ; ne pas envoyer de message de contact.

## Critères d'acceptation

- Parité des cartes, contacts et liens avec les sources approuvées, dans les langues prévues.
- Focus clavier, liens historiques et footer fonctionnels ; erreur de chargement traitée sans résultat inventé.
- Chromium/Firefox/WebKit reçus sur le même SHA ; aucune redirection ni acceptation éditoriale déduite d’un test local.

## Reçu

21/12/2026 : contrats unitaires contacts et confidentialité/langues PASS ; scénarios Playwright énumérés uniquement. Parité visuelle, clavier et Preview **NOT_RUN** depuis la devbox (réception Workstation indisponible). Mainteneur : compléter SHA/date et verdict à la prochaine Preview autorisée, sans données nominatives dans le reçu.

22/12/2026, Workstation : même build, `tests/people-contacted.spec.ts` **11 PASS, 1 SKIP** sur trois moteurs. Parité visuelle manuelle avec `public/arf.json` NOT_RUN ; aucune redirection.
