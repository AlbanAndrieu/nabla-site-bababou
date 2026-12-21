# BB-05 / BB-11 — Contacts React et archives approuvées

## Item

BB-05 : parité des contacts ; BB-11 : archives autorités. Implémentation
héritée, sources approuvées conservées. Aucune édition de pièce ou redirection.

## Préconditions

- Workstation avec navigateurs Playwright et dépendances verrouillées déjà
  disponibles ; Preview autorisée associée à un SHA complet vérifié.
- Lire `protect-family-privacy` avant la revue. Aucun corpus privé ou document
  original modifié, exporté ou recopié dans le reçu public.
- Rapports/captures locaux privés ; seul le résultat agrégé peut être publié.

## Commandes

Contrats de source :

```bash
node --import tsx --test unit-tests/publicReactMigrations.test.mjs \
  unit-tests/contact-next-contract.test.ts \
  unit-tests/contact-email-surface.test.ts \
  unit-tests/privacy-contact-locales.test.ts
```

Après validation manuelle de la Preview et de son SHA, depuis la Workstation :

```bash
: "${BASE_URL:?renseigner la Preview autorisée du SHA vérifié}"
CI=1 npm exec --no -- playwright test tests/react-migrations.spec.ts \
  tests/people-contacted.spec.ts --project=chromium --project=firefox --project=webkit
```

Aucun déploiement ni installation de navigateurs implicite. Arrêter sur un
challenge/403/429 sans contournement.

## Critères d'acceptation

- Répertoire React cohérent avec `public/arf.json` approuvé ; liens et contacts
  utilisables, navigation clavier, quatre langues, footer conservé.
- Archives React : 13 ancres/messages dans l'ordre et contenu approuvé inchangé ;
  liens, footer et impression/PDF lisibles. Ne pas copier ces messages au reçu.
- Anciennes URL accessibles, sans redirection nouvellement activée.
- Les pages approuvées publiques ne deviennent pas « Request a copy ».
- Confidentialité et périmètre d'origine inchangés ; redirections, publication
  ou nouvelle exposition restent soumis à une décision indépendante.

## Reçu

21/12/2026 : **PASS 11/11** contrats ciblés sur `36613f1d`, dont parité statique
13 messages, contacts et footer. Ces tests ne sont pas une recette navigateur.
Preview, impression, clavier et réception éditoriale **NOT_RUN**, devbox sans
Preview autorisée ni navigateurs de réception. Mainteneur Workstation : reprise
à disponibilité de la Preview exacte ; noter date/SHA, résultats par moteur,
écarts et validation éditoriale séparée. Aucun statut ACCEPTED implicite.
