## ADDED Requirements

### Requirement: Contrat privé sans ouverture

La route SHALL refuser l'accès et ne rien servir depuis un cache partagé. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Contrat privé sans ouverture — contrôle négatif
- **WHEN** un document est demandé sans autorisation ou après révocation
- **THEN** la route SHALL refuser l'accès et ne rien servir depuis un cache partagé.

### Requirement: Décisions documentaires et bascule

La bascule SHALL rester NO-GO et aucun contenu ni redirection ne SHALL être changé. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Décisions documentaires et bascule — contrôle négatif
- **WHEN** un prérequis, une approbation par pièce ou le GO explicite manque
- **THEN** la bascule SHALL rester NO-GO et aucun contenu ni redirection ne SHALL être changé.
