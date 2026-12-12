---
name: nabla-site-bababou-dev
description: >-
  Boucle de développement de nabla-site-bababou (dépendances, vérifications
  ciblées, publication en PR Draft, interdits). À lire avant toute tâche de code
  sur ce site, quel que soit l'exécutant (devbox OpenClaw, worker OpenHands,
  workstation).
---
# nabla-site-bababou — boucle de développement

`AGENTS.md` reste canonique (PR Draft, protocole `scripts/agent/pass_triage.py`,
confidentialité). Ce skill résume ce qui est propre au site ; il ne remplace
ni `local-first-quality` (niveaux L0-L3), ni `next-dev-loop` (Next.js), ni
`protect-family-privacy`. Charger l'un d'eux seulement si la tâche l'exige.

## 1. Branche

Reprendre la PR ouverte compatible si elle existe ; sinon créer une branche
non par défaut depuis `origin/master` à jour. Jamais de travail sur `master`.

## 2. Dépendances

```bash
npm ci --no-fund
```

`npm ci` suit `package-lock.json` et `.npmrc` (`strict-allow-scripts`). Ne
pas ajouter `--force`, ni modifier `.npmrc`, `allowScripts` ou le lockfile
pour faire passer une installation. `engines` exige Node 24 et npm 12.

## 3. Vérifications, du plus ciblé au plus large

```bash
node --import tsx --test unit-tests/<le_plus_proche>.test.ts   # ou node --test <fichier>.test.mjs
npm run lint
npm run typecheck
npm run test:unit
```

Puis, sur un checkout complet, `just quality-fix` après la dernière
modification et revue du diff, commit, et la porte
`npm run quality:agent:publish` sur le SHA commité.

Dans un bac à sable sans réseau sortant, `npm run build`, `npm run check`,
`npm test` (Playwright/axe), Lighthouse, ZAP, `just quality` et toute
vérification qui télécharge ou appelle un service externe sont `NOT_RUN`
avec leur raison, jamais un `PASS`. La CI GitHub les exécute.

## 4. Publication

Uniquement sur demande du propriétaire, en PR Draft, sans fusion. Jamais de
`[skip ci]`, `[ci skip]`, `skip-checks: true` ni `--no-verify` (règle
`AGENTS.md`, sans exception pour ce dépôt). Corps de PR en français :
Résumé, Preuves avant/après au SHA exact, Risque de fusion, Statuts
(`CODED`, `TESTED`, `DEPLOYED`, `ACCEPTED`, `NOT_RUN`), en cochant la liste
de `.github/PULL_REQUEST_TEMPLATE.md`.

## Interdits propres au dépôt

- Lire, déchiffrer ou modifier `.sops.yaml`, un fichier `*.sops*` ou `.env*`.
- Modifier `vercel.json`, les en-têtes de sécurité (CSP, HSTS) ou les règles
  d'accès sans demande explicite, et toujours le signaler.
- Toucher aux documents familiaux, identités, `public/index.html`,
  `public/404.html` ou archives sans `protect-family-privacy` ; ne jamais
  transmettre `.private-publication-source/**` ou `.redaction-work/**` à un
  service externe.
