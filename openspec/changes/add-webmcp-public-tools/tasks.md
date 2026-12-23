# Tâches — Outils WebMCP publics en lecture seule (BB-12)

## 1. Décision et contrat

- [x] 1.1 [BB-12] Choisir l’option réversible minimale : `list_public_pages`, champs `locale`/`path`, accueil/contact/liens uniquement, Preview seulement. Revue propriétaire et GO production distincts, sans validation prétendue.
- [x] 1.2 [BB-12] Écrire les tests unitaires d'abord : module non chargé sans `window.toolManager`, `credentials: "omit"`, liste blanche (champ non autorisé jamais renvoyé), 404/401/403 → indisponible.

## 2. Implémentation

- [x] 2.1 [BB-12] `lib/webmcp/publicTools.ts` et `components/WebMcpTools.tsx` sur le modèle de nabla-site-alban#423, montés dans le layout localisé, absents des routes de revue.
- [ ] 2.2 [BB-12] Garder `npm run check:prebuild` (confidentialité), `just p0` et le contrat réseau `tests/home-preview-analytics-network.spec.ts` verts.

## 3. Validation et clôture

- [ ] 3.1 Valider `openspec validate add-webmcp-public-tools --strict` avec le CLI local épinglé, puis portes natives au SHA exact.
- [ ] 3.2 **Non requise (décision du propriétaire du 23/12), aucune relance sans nouvelle demande.** Recette Preview exact-SHA sur un navigateur avec WebMCP activé (essai d'origine) et sans ; reçus privés hors Git ; GO distinct avant production ; archiver après revue.

## Preuves locales du 23/12

Tests : `unit-tests/webMcpPublicTools.test.ts` (catalogue, projection négative, requête anonyme, 401/403/404/500, erreurs JSON/réseau, absence de lecture hors périmètre, absence de chargement, annulation, endpoint Preview). Avant implémentation : échec module absent ; après : tests ciblés PASS. ESLint et typecheck PASS. Aucun navigateur WebMCP réel ni déploiement exécuté. CLI épinglé installé depuis `openspec/tooling` en session cloud : `validate --all --strict` 5/5 PASS. Contrat navigateur `tests/webmcp.spec.ts` PASS avec une API synthétique, en build Preview local et en production. [Recette Workstation](../../../docs/recettes/bb12-webmcp.md).
