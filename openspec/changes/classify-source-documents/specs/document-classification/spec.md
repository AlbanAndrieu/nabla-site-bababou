## ADDED Requirements

### Requirement: Services reçus avant les documents réels

Aucun document réel SHALL être envoyé à Docling ou OpenRAG avant une recette synthétique datée couvrant conversion, ingestion, recherche et suppression sur les versions installées.

#### Scenario: Service seulement prêt
- **WHEN** Docling répond à `/ready` sans conversion synthétique réussie
- **THEN** l'importeur SHALL refuser tout document réel

#### Scenario: Version modifiée
- **WHEN** l'image installée diffère de celle de la dernière recette
- **THEN** la recette SHALL être refaite avant toute nouvelle ingestion

### Requirement: Ingestion privée des sources

L'ingestion SHALL conserver l'original sans modification, enregistrer son SHA-256 complet et utiliser uniquement des services locaux. Git, la CI et les journaux SHALL NOT recevoir de nom d'origine, de chemin privé ou de contenu.

#### Scenario: Ingestion répétée
- **WHEN** la même source est présentée deux fois
- **THEN** l'importeur SHALL garder un seul identifiant `SRC-*` et ne créer aucun doublon

#### Scenario: Modèle externe configuré
- **WHEN** la conversion ou les embeddings visent un service externe
- **THEN** l'ingestion SHALL être refusée

### Requirement: Classification prudente par défaut

Chaque source SHALL porter une étiquette `a-qualifier`, `sensible` ou `non-sensible`. Une étiquette absente, inconnue ou `a-qualifier` SHALL être traitée comme `sensible`. Seul le propriétaire SHALL fixer l'étiquette finale.

#### Scenario: Document nouveau
- **WHEN** une source vient d'être ingérée
- **THEN** elle SHALL porter `a-qualifier` et rester réservée au propriétaire

#### Scenario: Proposition automatique
- **WHEN** un outil local propose `non-sensible`
- **THEN** l'étiquette SHALL rester `a-qualifier` jusqu'à la validation du propriétaire

#### Scenario: Source modifiée après validation
- **WHEN** le SHA-256 de la source change
- **THEN** la nouvelle version SHALL revenir à `a-qualifier`

### Requirement: Format pivot commun

Chaque version de source SHALL produire un `DoclingDocument` JSON de référence, un Markdown dérivé pour le RAG et un manifeste strict. Une page SHALL être indiquée seulement si la conversion la fournit.

#### Scenario: Format sans page
- **WHEN** la source est un DOCX, un Markdown ou un TXT sans pagination
- **THEN** le repère SHALL citer la section sans numéro de page

#### Scenario: Conversion incomplète
- **WHEN** Docling renvoie un échec, un succès partiel ou un texte vide
- **THEN** la source SHALL NOT être indexée

### Requirement: Correspondance avec la source

Un registre privé SHALL relier chaque passage et chaque copie publique à une version précise de sa source, avec l'historique des décisions.

#### Scenario: Passage retrouvé
- **WHEN** la recherche renvoie un passage
- **THEN** son repère SHALL mener à la source, à sa version et à l'élément du JSON

#### Scenario: Source introuvable
- **WHEN** aucune source n'est reliée à un fichier déjà public
- **THEN** il SHALL être noté `introuvable` et SHALL NOT être validé

### Requirement: Versions conservées

La version de départ `v0` SHALL rester inchangée. Chaque copie destinée au site SHALL être une version numérotée qui n'écrase aucune autre.

#### Scenario: Correction d'une copie exportée
- **WHEN** une copie `v01` exportée doit être corrigée
- **THEN** une version `v02` SHALL être créée et `v0` comme `v01` SHALL rester inchangées

### Requirement: Nommage neutre

Un fichier public SHALL suivre `<date>_<type>_<langue>_<référence>_<version>.<extension>`, avec un type choisi dans une liste fermée. Son nom SHALL NOT contenir de personne, de lieu, de numéro de dossier ni d'étiquette.

#### Scenario: Nom libre
- **WHEN** un nom contient un mot hors de la liste des types
- **THEN** l'export SHALL être refusé

### Requirement: Recherche bornée par le registre

La passerelle SHALL calculer les documents autorisés depuis le registre et vérifier chaque résultat. Elle SHALL NOT se fier au seul filtre OpenRAG.

#### Scenario: Liste vide ou joker
- **WHEN** la liste autorisée est vide ou contient `*`
- **THEN** la passerelle SHALL refuser sans appeler OpenRAG

#### Scenario: Résultat hors liste
- **WHEN** OpenRAG renvoie un passage d'un document non autorisé
- **THEN** la passerelle SHALL l'écarter sans révéler son existence

### Requirement: Projection publique validée

Le site SHALL recevoir uniquement une projection conforme au schéma public, issue d'un document dont la diffusion a été validée. Il SHALL NOT contacter OpenRAG ni Docling.

#### Scenario: Champ privé présent
- **WHEN** une projection contient un `SRC-*`, un chemin, une empreinte d'original ou un champ inconnu
- **THEN** la construction du site SHALL échouer

#### Scenario: Document sensible
- **WHEN** une projection `integrale` vient d'un document `sensible` ou `a-qualifier`
- **THEN** l'export SHALL être refusé

### Requirement: Décision humaine par document

Tout maintien, caviardage ou retrait SHALL suivre une décision explicite du propriétaire pour ce document. Une étiquette SHALL NOT modifier à elle seule un fichier public.

#### Scenario: Étiquette sensible sur un fichier public
- **WHEN** un fichier déjà public reçoit l'étiquette `sensible`
- **THEN** il SHALL rester en place, être signalé comme encore public et attendre la décision du propriétaire

### Requirement: Recette PDF synthétique obligatoire

La Quality canonique SHALL installer les outils natifs du contrôle PDF (`qpdf`, Poppler, Tesseract et les langues fra/eng/deu/nor) et exécuter les tests synthétiques sans SKIP pour absence de dépendance. La recette SHALL NOT lire les documents réels ni valoir validation de publication.

#### Scenario: Outil ou langue manquant
- **WHEN** la recette obligatoire détecte un outil inutilisable ou une langue OCR absente
- **THEN** elle SHALL échouer explicitement et ne pas annoncer un contrôle PDF réussi
