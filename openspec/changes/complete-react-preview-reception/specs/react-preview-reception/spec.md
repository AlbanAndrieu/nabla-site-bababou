## ADDED Requirements

### Requirement: Parité et accessibilité Preview

La recette SHALL rester ouverte jusqu'au retest au SHA exact. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Parité et accessibilité Preview — contrôle négatif
- **WHEN** une régression de navigation ou de traduction est reproduite
- **THEN** la recette SHALL rester ouverte jusqu'au retest au SHA exact.

### Requirement: Contacts et documents approuvés

La réception SHALL être refusée sans publication ni modification des originaux. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Contacts et documents approuvés — contrôle négatif
- **WHEN** un lien historique est cassé ou la nouvelle page contient une donnée non approuvée
- **THEN** la réception SHALL être refusée sans publication ni modification des originaux.

### Requirement: Harmonisation UX/UI de toutes les pages publiques des deux sites

Chaque site SHALL inventorier toutes ses routes publiques et locales, y compris les routes imbriquées, redirections et pages historiques. Les parcours SHALL partager une hiérarchie visuelle, des couleurs sémantiques cohérentes, une navigation principale et contextuelle, un état courant non exclusivement coloré, un thème clair/sombre/auto et des contrôles accessibles. Les sites conservent leur identité éditoriale, leurs liens canoniques, leurs exceptions approuvées et les contrôles d'accès.

#### Scenario: Inventaire exhaustif et navigation
- **WHEN** une route de l'inventaire public est visitée dans chaque locale disponible
- **THEN** les liens, le fil d'Ariane si pertinent, le retour, le focus et la locale restent cohérents
- **AND** les exceptions historiques, impression, 404 et routes protégées sont documentées, sans bascule ni publication de contenu privé.

#### Scenario: Contraste, clavier et responsive
- **WHEN** la page est rendue à 320, 390, 768, 1024 et 1440 px, avec zoom 200 %, thème explicite clair/sombre opposé au système ou mode auto
- **THEN** le texte normal atteint 4,5:1, les éléments graphiques essentiels 3:1, les cibles d'action nominales 44 px, le focus reste visible et aucun débordement horizontal global ne survient
- **AND** les graphiques et animations fournissent un équivalent textuel, une pause et respectent prefers-reduced-motion.

#### Scenario: Réception par page
- **WHEN** une amélioration de composant partagé est proposée
- **THEN** l'inventaire de réception associe route, locale, thème, largeur, parcours clavier, axe, contraste, régression SEO/performance et preuve au SHA exact
- **AND** aucune page n'est déclarée reçue sur la seule foi d'un test synthétique, d'une CI absente ou d'une autre page ; les gates de sécurité, confidentialité et qualité restent inchangées.
