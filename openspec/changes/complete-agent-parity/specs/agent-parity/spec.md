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

### Requirement: Contrôle de confidentialité avant toute route

L'adaptateur SHALL bloquer l'admission de documents ou preuves privés/non classés avant tout envoi à OpenHands/LiteLLM, préserver les gates et respecter les mêmes routes que Site Alban sans synchronisation de contenu.

#### Scenario: Document privé présenté comme tâche de formatage ou DOC
- **WHEN** une tâche contient une pièce familiale, un dossier privé ou une classification inconnue
- **THEN** aucun contenu n'est transmis à un modèle, aucun changement non autorisé ni reçu sensible n'est publié ; la tâche reste bloquée.

#### Scenario: Parité Site et preuve de gate
- **WHEN** une tâche publique autorisée est exécutée ou qu'une preuve Quality/privacy manque au SHA exact
- **THEN** les routes communes sont utilisées pour les tâches admises, et publication/réception restent conditionnées par les gates Bababou ; BB-04 demeure NO-GO.
