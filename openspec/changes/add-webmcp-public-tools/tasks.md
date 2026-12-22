# Tâches — Outils WebMCP publics en lecture seule (BB-12)

## 1. Décision et contrat

- [ ] 1.1 [BB-12] Faire valider par le propriétaire la liste des outils et des champs publics exposés (aucun contenu familial, NRE ni document BB-01).
- [ ] 1.2 [BB-12] Écrire les tests unitaires d'abord : module non chargé sans `window.toolManager`, `credentials: "omit"`, liste blanche (champ non autorisé jamais renvoyé), 404/401/403 → indisponible.

## 2. Implémentation

- [ ] 2.1 [BB-12] `lib/webmcp/publicTools.ts` et `components/WebMcpTools.tsx` sur le modèle de nabla-site-alban#423, montés dans le layout localisé, absents des routes de revue.
- [ ] 2.2 [BB-12] Garder `npm run check:prebuild` (confidentialité), `just p0` et le contrat réseau `tests/home-preview-analytics-network.spec.ts` verts.

## 3. Validation et clôture

- [ ] 3.1 Valider `openspec validate add-webmcp-public-tools --strict` avec le CLI local épinglé, puis portes natives au SHA exact.
- [ ] 3.2 Recette Preview exact-SHA sur un navigateur avec WebMCP activé (essai d'origine) et sans ; reçus privés hors Git ; GO distinct avant production ; archiver après revue.
