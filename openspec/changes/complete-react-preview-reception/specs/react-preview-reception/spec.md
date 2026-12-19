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
