# Tâches — Recette React, accessibilité et parité des contenus

## 1. Résidus à réceptionner

- [ ] 1.1 [BB-03/BB-09] Vérifier sur Preview exacte 7+7 cartes, quatre locales, liens, images, footer, impression, SEO, WCAG 2.2 AA, 320 px/200 %, axe, trois moteurs et clavier. Conserver les contrats unitaires existants et l'accueil historique.
- [ ] 1.2 [BB-05/BB-11] Contrôler la parité des pages approuvées, liens historiques, pied de page et rendu imprimable, uniquement sur sources publiques autorisées ; ne pas éditer, recopier ni exporter des données familiales ou pièces. Redirections soumises à décision distincte.

- [ ] 1.3 [BB-09] Réception de la convergence [Alban #462](https://github.com/AlbanAndrieu/nabla-site-alban/pull/462) : RSS général, accueil unique dans l’en-tête React, liens directs FR/EN/DE/NO sans préchargement, thème clair/sombre/auto intégré, impression indépendante, navigation clavier et absence de chevauchement à 320 px. Accueil historique et 404 inchangés ; aucune bascule.

## 2. Validation et clôture

- [ ] 2.1 Valider le changement `openspec validate complete-react-preview-reception --strict` avec CLI local épinglé, puis portes natives au SHA exact.
- [ ] 2.2 Conserver les reçus privés et mettre à jour le statut/owner dans la roadmap ; archiver seulement après recette indépendante et revue.
