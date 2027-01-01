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
- [x] Préparer un smoke Playwright/axe isolé et opt-in pour les variantes de shell public, avec cinq profils bornés (320/390/768/1024/1440 px).
- [ ] Exécuter ce smoke sur instance locale synthétique puis compléter les combinaisons restantes, zoom navigateur 200 %, clavier, impression, graphes et recette réelle par route/locale.
- [ ] Vérifier les budgets de performance, SEO, liens, protection des données et régressions ; conserver les contrôles Quality et sécurité natifs.
- [ ] Enregistrer les reçus au SHA exact par page, avec exceptions motivées et résultats attendus/observés ; ne clôturer que les pages réellement reçues. L3/Preview restent NOT_RUN sans preuve.

### Lot inventaire natif (BB-09)

`node --import tsx scripts/ux-route-inventory.ts` produit le registre local sans requête réseau. Les variantes sont NOT_RUN tant qu'une recette réelle n'a pas été effectuée. Ne pas joindre l'inventaire brut ni les reçus privés à une PR ; utiliser exclusivement les comptages agrégés et les gabarits publics approuvés.


### Lot audit UX local — 01/01/2027

`node --import tsx scripts/ux-route-inventory.ts` inventorie les chemins sans ouvrir les contenus ; `npx playwright test -c playwright.ux.config.ts --list` énumère le smoke. La commande sans `--list` requiert une instance **locale de test isolée**, sans secrets ni services connectés, à 127.0.0.1 (port `UX_AUDIT_PORT`, défaut 3000). Aucune mise en route automatique, aucun changement de gate CI. Le test Chromium vérifie présence du main, HTTP/canonical, locale, thème effectif, reflow et règles axe A/AA. Cinq profils couvrent thèmes opposés au système et auto, texte 200 % sur 320 px et mouvement réduit ; ce n'est pas le produit cartésien, ni un zoom navigateur réel. Pas de traces/captures, pas de sortie DOM ; seules les règles axe sont rapportées. Les requêtes navigateur externes, redirections, écritures, API/fetch/XHR et navigation vers d'autres pages sont bloquées ; l'isolation réseau du serveur reste un prérequis, pas une garantie du navigateur. Les routes manuelles restent hors smoke, sans génération de paramètres.

Preuves locales du lot : 6 tests unitaires ciblés PASS, typecheck strict ciblé et Biome PASS, OpenSpec strict PASS ; 260 cas listés au total sur instantané des gabarits et catalogues (versions Playwright/axe épinglées au lock source). Aucune de ces exécutions ne vaut recette du site ; navigateur Next.js, Preview, production et L3 NOT_RUN.

- [x] Corriger le contrat responsive du dialogue de recherche (#377) : commandes permanentes visibles, dialogue fermé invisible, ouverture et fermeture, focus et cibles 44 px contrôlés sur les cinq profils existants.
- [ ] Recevoir les cinq tests responsive corrigés sur Preview au SHA exact ; le résultat ZAP du SHA précédent ne vaut pas réception du nouveau lot.
