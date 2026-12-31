# Tâches — Recette React, accessibilité et parité des contenus

## 1. Résidus à réceptionner

- [ ] 1.1 [BB-03/BB-09] Vérifier sur Preview exacte 7+7 cartes, quatre locales, liens, images, footer, impression, SEO, WCAG 2.2 AA, 320 px/200 %, axe, trois moteurs et clavier. Conserver les contrats unitaires existants et l'accueil historique.
- [ ] 1.2 [BB-05/BB-11] Contrôler la parité des pages approuvées, liens historiques, pied de page et rendu imprimable, uniquement sur sources publiques autorisées ; ne pas éditer, recopier ni exporter des données familiales ou pièces. Redirections soumises à décision distincte.

- [ ] 1.3 [BB-09] Réception de la convergence [Alban #462](https://github.com/AlbanAndrieu/nabla-site-alban/pull/462) : RSS général, accueil unique dans l’en-tête React, liens directs FR/EN/DE/NO sans préchargement, thème clair/sombre/auto intégré, impression indépendante, navigation clavier et absence de chevauchement à 320 px. Accueil historique et 404 inchangés ; aucune bascule.

## 2. Validation et clôture

- [ ] 2.1 Valider le changement `openspec validate complete-react-preview-reception --strict` avec CLI local épinglé, puis portes natives au SHA exact.
- [ ] 2.2 Conserver les reçus privés et mettre à jour le statut/owner dans la roadmap ; archiver seulement après recette indépendante et revue.

## Harmonisation UX/UI exhaustive (parité Alban ↔ Bababou)

- [x] Inventorier les gabarits App Router et les quatre locales à partir du catalogue canonique ; distinguer les routes de revue, la page d'accueil historique, les frontières d'accès et les flux de transaction. Inventaire local JSON, aucun contenu de page lu.
- [ ] Compléter la réception manuelle des anciennes URL HTML, redirections, 404/print et exceptions protégées ; le nombre de fichiers HTML ne prouve ni une URL servie ni une autorisation.
- [ ] Uniformiser le shell, menus, fil d'Ariane, thème clair/sombre/auto, états actifs et focus ; conserver les routes canoniques et les identités visuelles.
- [ ] Auditer/corriger cartes, titres, liens, tableaux, formulaires, filtres et graphes sur chaque page ; contraste texte 4,5:1, graphes 3:1, cible 44 px nominale.
- [ ] Ajouter et exécuter des scénarios Playwright/axe par route et locale, 320/390/768/1024/1440 px, zoom 200 %, thèmes opposés au système, clavier, animation réduite et impression.
- [ ] Vérifier les budgets de performance, SEO, liens, protection des données et régressions ; conserver les contrôles Quality et sécurité natifs.
- [ ] Enregistrer les reçus au SHA exact par page, avec exceptions motivées et résultats attendus/observés ; ne clôturer que les pages réellement reçues. L3/Preview restent NOT_RUN sans preuve.

### Lot inventaire natif (BB-09)

`node --import tsx scripts/ux-route-inventory.ts` produit le registre local sans requête réseau. Les variantes sont NOT_RUN tant qu'une recette réelle n'a pas été effectuée. Ne pas joindre l'inventaire brut ni les reçus privés à une PR ; utiliser exclusivement les comptages agrégés et les gabarits publics approuvés.
