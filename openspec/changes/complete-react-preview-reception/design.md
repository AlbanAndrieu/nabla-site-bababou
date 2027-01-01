# Conception — Recette React, accessibilité et parité des contenus

## Contexte et décisions

BB-03, BB-09, BB-05, BB-11 : maintenir l'ordre validé A → B → E → D → C, puis BB-04 NO-GO. Les critères et procédures existants dans la roadmap d'ingénierie sont les références de réception. Ne pas traiter la CI hors SHA comme une preuve.

## Responsabilités et dépendances

- **BB-03/BB-09** — Vérifier sur Preview exacte 7+7 cartes, quatre locales, liens, images, footer, impression, SEO, WCAG 2.2 AA, 320 px/200 %, axe, trois moteurs et clavier. Conserver les contrats unitaires existants et l'accueil historique.
- **BB-05/BB-11** — Contrôler la parité des pages approuvées, liens historiques, pied de page et rendu imprimable, uniquement sur sources publiques autorisées ; ne pas éditer, recopier ni exporter des données familiales ou pièces. Redirections soumises à décision distincte.

## Risques et rollback

Conserver les protections privacy/BetterLeaks/Quality et les exceptions de publication validées. Préserver originaux et anciennes URL ; utiliser uniquement fixtures synthétiques ou sources publiques autorisées, preuves privées hors Git. Pour toute modification runtime, décision propriétaire, sauvegarde et rollback indépendant. Déploiement et activation restent NOT_RUN tant qu'aucune recette réelle n'est fournie.

## Convergence de toutes les pages publiques — Alban et Bababou

Inventorier les pages canoniques, les locales disponibles, les pages imbriquées et les exceptions (accueil/404 historiques, redirections, impression, surfaces protégées). Utiliser un registre par route et locale avec état, anomalies, action et preuve au SHA exact, sans recopier de contenu éditorial ou privé. Traiter d'abord le shell (navigation, thème, focus, accessibilité), puis les composants récurrents (cartes, tableaux, filtres, formulaires, graphes), enfin les exceptions. Réutiliser les tokens existants, conserver les identités visuelles propres et éviter une nouvelle dépendance. Préserver SEO/canonical/hreflang, CLS, chargement différé, contrats de confidentialité et autorisation. Vérifier les thèmes explicites opposés au système, zoom 200 %, largeurs 320/390/768/1024/1440, Playwright et axe, clavier, contraste mesuré, régression de performance. Ne jamais collecter d'identité ou pièces privées dans les captures ou reçus. Réception indépendante par site et par page, sans déduire une preuve de l'autre dépôt.

### Inventaire natif sans lecture du contenu

Le générateur `scripts/ux-route-inventory.ts` utilise le catalogue et les locales existants, ainsi que les seuls noms des gabarits App Router. Il distingue le shell public (URL canonique déclarée) de tout gabarit à revue manuelle (aucune URL générée pour les paramètres dynamiques inconnus, pages non indexables, frontières de documents et transactions). Le legacy est compté sans exposer de noms de fichiers détectés sur disque ; seuls les alias du registre public sont mentionnés. L'accueil approuvé reste historique ; aucune bascule ou autorisation implicite. La matrice et les statuts NOT_RUN guident la recette, sans navigation automatique, capture ou collecte de données. Le HEAD et la propreté du checkout sont indiqués si disponibles ; un snapshot sans Git ne produit aucun reçu.


## Inventaire et smoke opt-in (01/01/2027)

Mutualiser `scripts/lib/uxRouteInventory.ts` et `scripts/lib/uxSmokePlan.ts` entre les deux sites ; conserver un adaptateur local fondé sur le catalogue canonique, les politiques et les locales natives. Un gabarit inconnu ou une frontière d'accès reste manuel ; aucun candidat issu d'un fichier HTML historique. Cinq profils déterministes par variante publique, hors suite CI native : un seul worker Chromium, contextes sans session, origine loopback et aucune redirection, capture ni trace. Le smoke vérifie les invariants du shell isolé, sans prétendre recevoir les contenus, l'impression, le clavier, les graphiques interactifs, la performance ou les services connectés. L'inventaire reste NOT_RUN, même lorsque la génération du plan réussit ; consigner les constats réels séparément, sur SHA et environnement exacts.
