# Conception — Outils WebMCP publics en lecture seule (BB-12)

## Contexte et décisions

Reprendre l'architecture de nabla-site-alban#423 : `components/WebMcpTools.tsx` monté dans le layout localisé, import dynamique de `lib/webmcp/publicTools.ts` uniquement si `window.toolManager` est défini, enregistrement d'outils dont chaque réponse passe par une liste blanche de champs. Lectures même origine en `credentials: "omit"` : un cookie propriétaire n'élève jamais la réponse.

Choix réversible du 23/12 : implémenter uniquement `list_public_pages`, champs `locale` et `path`, chemins issus de `lib/sitePageCatalog` pour accueil/contact/liens. Aucun texte ni identité exposé. Activation limitée aux Preview Vercel (`VERCEL_ENV` côté serveur) ; la production reste inactive et le point JSON retourne 404 hors Preview. Les routes autorisées sont une liste fermée, pas une simple exclusion de `/home-preview`.

Candidats conservés pour revue, sans exposition implicite :

- `list_public_pages` : pages canoniques publiques et langues (`lib/sitePageCatalog`), sans routes de revue ni documents ;
- `list_authority_contacts` : autorités et associations publiées (`public/arf.json`), champs publics seulement ;
- `get_abduction_resources` : ressources d'aide déjà affichées sur la page Abduction, marquées `untrustedContentHint` si le texte vient de tiers.

## Responsabilités et dépendances

- Règles [protect-family-privacy](../../../.agents/skills/protect-family-privacy/SKILL.md) prioritaires : aucune pièce familiale, NRE, donnée nominative non publiée, archive ou document de la liste privée BB-01.
- Les routes de revue (`/home-preview`) gardent leur contrat réseau sans tiers ni télémétrie ; WebMCP ne s'y charge pas tant que ce contrat n'est pas étendu.
- Une ressource absente ou protégée (404/401/403) est rapportée « indisponible », jamais devinée.

## Risques et rollback

Risque principal : fuite par un agent d'un champ non public → liste blanche testée en négatif et absence d'outil générique (`fetch` libre, recherche plein texte). Rollback : retirer le composant du layout ; aucune donnée ni configuration à restaurer. Déploiement et acceptation restent NOT_RUN sans recette navigateur réelle.

## Consolidation du 23/12

Le schéma sans paramètre et la lecture fixe de `/webmcp-pages.json` empêchent toute lecture arbitraire. Le client reprojette les champs et les valeurs sur le catalogue approuvé ; un champ ajouté à la source ne ressort pas. Échecs HTTP, JSON, réseau et API navigateur sont contenus, sans nouvel essai authentifié. Annulation lors de la navigation ou du démontage, y compris import tardif. Aucun changement CSP, workflow, dépendance ou contenu familial.

`list_authority_contacts` et `get_abduction_resources` ne sont pas enregistrés : l’option minimale évite toute extension éditoriale sans recette. Retirer `WebMcpTools` du layout annule l’intégration ; aucun stockage modifié. La validation de l’option et le GO production restent distincts.
