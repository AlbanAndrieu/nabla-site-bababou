## ADDED Requirements

### Requirement: Chargement conditionnel

Le module WebMCP SHALL n'être téléchargé et exécuté que si `window.toolManager` existe. La preuve SHALL identifier le SHA, le navigateur et le résultat observé.

#### Scenario: Navigateur sans WebMCP
- **WHEN** la page est chargée dans un navigateur sans `window.toolManager`
- **THEN** aucun module WebMCP ne SHALL être téléchargé ni aucun outil enregistré.

### Requirement: Lecture publique bornée

Chaque outil SHALL lire en même origine avec `credentials: "omit"` et ne renvoyer que les champs de sa liste blanche, issus de sources publiques approuvées.

#### Scenario: Champ non autorisé ou session propriétaire
- **WHEN** la source contient un champ hors liste blanche ou qu'un cookie propriétaire est présent
- **THEN** l'outil SHALL omettre ce champ et renvoyer la même réponse qu'un visiteur anonyme.

#### Scenario: Ressource protégée ou absente
- **WHEN** la lecture répond 401, 403 ou 404
- **THEN** l'outil SHALL rapporter la ressource indisponible, sans contenu deviné ni nouvel essai authentifié.

### Requirement: Aucun accès privé ni écriture

Aucun outil ne SHALL écrire, envoyer de message, soumettre de formulaire ni exposer de document familial, NRE ou archive privée.

#### Scenario: Demande d'agent hors périmètre
- **WHEN** un agent demande un document privé ou une action d'écriture
- **THEN** aucun outil correspondant ne SHALL exister et aucune requête ne SHALL être émise.
