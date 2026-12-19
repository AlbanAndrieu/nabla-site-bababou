## ADDED Requirements

### Requirement: Parité du triage

Le moteur SHALL refuser publication sans modifier les contrôles ni l'ordre A → B → E → D → C. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Parité du triage — contrôle négatif
- **WHEN** une preuve manque ou le dépôt est hors scope
- **THEN** le moteur SHALL refuser publication sans modifier les contrôles ni l'ordre A → B → E → D → C.

### Requirement: Mesures et modularisation

Le benchmark SHALL rester NOT_RUN et ne pas basculer de modèle sans preuve. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Mesures et modularisation — contrôle négatif
- **WHEN** le quota, la confidentialité ou le budget n'est pas garanti
- **THEN** le benchmark SHALL rester NOT_RUN et ne pas basculer de modèle sans preuve.
