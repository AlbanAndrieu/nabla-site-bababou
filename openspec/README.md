# OpenSpec — mode d'emploi du dépôt

Le CLI est épinglé à **2.4.1** dans `tooling/package-lock.json`. Node.js
22.20+ (Node 24 recommandé, conformément au toolchain Nabla). Les commandes
s'exécutent depuis la racine du checkout isolé, sans installation globale :

```bash
npm ci --prefix openspec/tooling --ignore-scripts --no-audit --no-fund
export OPENSPEC_TELEMETRY=0
./openspec/tooling/node_modules/.bin/openspec --version
./openspec/tooling/node_modules/.bin/openspec init --tools none --scope project --no-animation
./openspec/tooling/node_modules/.bin/openspec list
./openspec/tooling/node_modules/.bin/openspec validate --all --strict
```

`init` conserve le config existant ; aucune installation de skills globaux.
Les agents suivent `AGENTS.md` et les skills déjà revus. Ne pas exécuter
`archive` tant que les tâches et la preuve de réception du changement ne
sont pas terminées. Une spec dans `changes/` est une cible, non l'état
déployé. Les specs acceptées rejoignent `specs/` lors de l'archivage revu.

Les roadmaps restent les index des priorités, identifiants historiques,
responsabilités, blocages et reçus. Pour les lots BB-xx migrés,
`changes/<id>/tasks.md` est le seul backlog détaillé ; conserver les IDs
BB-xx et les preuves historiques sans recréer de tâches.
Écrire les propositions, décisions et scénarios en français ; seuls les
mots clés syntaxiques OpenSpec restent en anglais. Le CLI valide la
structure, pas la sécurité ni la réalité du runtime.

Aucune modification de service, d'identité, de réseau, d'OS ou activation
issue de cette initialisation. Appliquer les gates locales et les PR Draft.

## Correspondance des chantiers restants

[Roadmap des priorités](../docs/roadmap.md) : A → B → E → D → C, puis BB-04 NO-GO ; BB-13 très basse, hors préconditions BB-04 ; aucune activation ou décision de contenu implicite.

| IDs | Changement |
| --- | --- |
| BB-02, BB-08 | [complete-security-finops](changes/complete-security-finops/tasks.md) |
| BB-03, BB-09, BB-05, BB-11 | [complete-react-preview-reception](changes/complete-react-preview-reception/tasks.md) |
| BB-10, PT-01 | [complete-agent-parity](changes/complete-agent-parity/tasks.md) |
| BB-01 | [classify-source-documents](changes/classify-source-documents/tasks.md) |
| BB-07 ; BB-06 et BB-04 conditionnels | [prepare-private-access-gates](changes/prepare-private-access-gates/tasks.md) |
| BB-12 | [add-webmcp-public-tools](changes/add-webmcp-public-tools/tasks.md) |
| BB-13 (très basse) | [protect-legal-document-deliveries](changes/protect-legal-document-deliveries/tasks.md) |

BB-01 est spécifié, sans ingestion ni retrait ; BB-06 partiel ; BB-07 préparation seulement ; BB-04 NO-GO. Les reçus Quality, Nuclei, WAF débit et mesures déjà intégrés restent historiques, sans nouvelle exécution automatique.
