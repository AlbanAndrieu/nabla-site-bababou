## ADDED Requirements

### Requirement: Réception CTEM et DAST

Le verdict SHALL rester non vérifié, jamais PASS. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Réception CTEM et DAST — contrôle négatif
- **WHEN** un scan est bloqué, incomplet ou SKIPPED
- **THEN** le verdict SHALL rester non vérifié, jamais PASS.

### Requirement: WAF sur Hobby

La recette SHALL distinguer filtrage et réponse applicative ; aucun bypass ni achat implicite. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: WAF sur Hobby — contrôle négatif
- **WHEN** un appel reçoit un challenge/429 ou requiert une fonctionnalité payante
- **THEN** la recette SHALL distinguer filtrage et réponse applicative ; aucun bypass ni achat implicite.

### Requirement: Usage et alertes Vercel

Le rapport SHALL répondre NOT_MEASURED avec provenance, jamais zéro ; le plan Hobby reste inchangé. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Usage et alertes Vercel — contrôle négatif
- **WHEN** le plan ne donne pas une mesure ou un export
- **THEN** le rapport SHALL répondre NOT_MEASURED avec provenance, jamais zéro ; le plan Hobby reste inchangé.
