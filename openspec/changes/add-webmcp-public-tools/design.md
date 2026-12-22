# Conception — Outils WebMCP publics en lecture seule (BB-12)

## Contexte et décisions

Reprendre l'architecture de nabla-site-alban#423 : `components/WebMcpTools.tsx` monté dans le layout localisé, import dynamique de `lib/webmcp/publicTools.ts` uniquement si `window.toolManager` est défini, enregistrement d'outils dont chaque réponse passe par une liste blanche de champs. Lectures même origine en `credentials: "omit"` : un cookie propriétaire n'élève jamais la réponse.

Candidats, limités aux sources publiques approuvées (à confirmer par le propriétaire avant implémentation) :

- `list_public_pages` : pages canoniques publiques et langues (`lib/sitePageCatalog`), sans routes de revue ni documents ;
- `list_authority_contacts` : autorités et associations publiées (`public/arf.json`), champs publics seulement ;
- `get_abduction_resources` : ressources d'aide déjà affichées sur la page Abduction, marquées `untrustedContentHint` si le texte vient de tiers.

## Responsabilités et dépendances

- Règles [protect-family-privacy](../../../.agents/skills/protect-family-privacy/SKILL.md) prioritaires : aucune pièce familiale, NRE, donnée nominative non publiée, archive ou document de la liste privée BB-01.
- Les routes de revue (`/home-preview`) gardent leur contrat réseau sans tiers ni télémétrie ; WebMCP ne s'y charge pas tant que ce contrat n'est pas étendu.
- Une ressource absente ou protégée (404/401/403) est rapportée « indisponible », jamais devinée.

## Risques et rollback

Risque principal : fuite par un agent d'un champ non public → liste blanche testée en négatif et absence d'outil générique (`fetch` libre, recherche plein texte). Rollback : retirer le composant du layout ; aucune donnée ni configuration à restaurer. Déploiement et acceptation restent NOT_RUN sans recette navigateur réelle.
