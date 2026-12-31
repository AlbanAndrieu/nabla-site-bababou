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


### Requirement: Parité technique bidirectionnelle et écarts explicites

Les deux dépôts SHALL partager les mêmes normes de codage, outils compatibles, contrats CI, primitives UI/UX et fonctionnalités génériques, avec la même politique de triage et d'agent. Le contenu, les données, les identifiants, les URLs approuvées et les politiques de confidentialité SHALL rester propres à chaque dépôt. Chaque écart technique SHALL être classé, justifié et daté ; la réception SHALL être établie sur les SHA exacts des deux dépôts et sans affaiblissement des gates.

#### Scenario: Une amélioration générique est fusionnée dans un site
- **WHEN** une PR révisée améliore une norme, une primitive UI, une fonctionnalité générale ou un contrôle CI
- **THEN** l'agent recense l'écart de l'autre site, porte le changement compatible et ses tests dans la PR Draft existante, ou consigne un bloqueur factuel avec déclencheur ; aucun contenu éditorial n'est synchronisé.

#### Scenario: Recherche publique et confidentialité
- **WHEN** une recherche est effectuée dans une des quatre locales Bababou
- **THEN** les résultats sont construits uniquement à partir d'une liste explicite de métadonnées de navigation publique ; aucune pièce, donnée familiale, exception de homepage, route privée, paiement ou preview n'est indexé, aucune requête n'est envoyée ou persistée ; clavier, premier Échap, retour focus et contraste sont testés.

#### Scenario: Runtime et protections divergents
- **WHEN** les versions ou normes des deux dépôts diffèrent, ou qu'une preuve du runtime ou CI manque
- **THEN** l'agent conserve la compatibilité déployée et les protections les plus strictes, documente l'exception et marque la réception NOT_RUN ; aucune fusion, publication ou modification des clés et protections n'a lieu.
