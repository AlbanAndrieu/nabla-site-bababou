## ADDED Requirements

### Requirement: Source immuable et copie approuvée

Le traitement SHALL utiliser une version classifiée et approuvée selon BB-01, conserver les octets originaux et leurs signatures, et produire une copie explicitement dérivée avant tout filigrane.

#### Scenario: PDF signé par une autorité
- **WHEN** la source contient déjà une signature numérique
- **THEN** l'original SHALL rester inchangé et la copie SHALL NOT être présentée comme l'original signé

#### Scenario: Source non classifiée
- **WHEN** la classification ou l'autorisation manque
- **THEN** le traitement SHALL refuser la pièce réelle

### Requirement: Filigrane lisible et sans fuite

Le filigrane SHALL apparaître sur toutes les pages de la copie PDF, sans masquer le contenu utile, ni exposer de donnée personnelle non approuvée. Le contrôle de confidentialité SHALL porter sur les octets, le texte extrait, les métadonnées et le rendu final. Un filigrane SHALL NOT être utilisé comme caviardage.

#### Scenario: Copie à remettre
- **WHEN** toutes les pages ont été filigranées
- **THEN** la lisibilité et les contrôles de confidentialité SHALL être vérifiés avant validation

#### Scenario: Filigrane recouvrant un cachet
- **WHEN** le filigrane gêne une information utile
- **THEN** la copie SHALL être rejetée sans toucher à l'original

### Requirement: Signature OpenPGP des octets définitifs

La copie validée SHALL être signée avec la clé OpenPGP du propriétaire, identifiée par empreinte complète et autorisée dans le trousseau privé. La signature détachée SHALL être vérifiée sur les octets de la copie finale avant remise. Les secrets SHALL NOT transiter par Git, CI, Vercel, journaux ou modèle externe.

#### Scenario: Octet modifié après signature
- **WHEN** la copie est modifiée après signature
- **THEN** la vérification SHALL échouer et la remise SHALL être refusée

#### Scenario: Clé du propriétaire indisponible
- **WHEN** une clé authentifiée et utilisable n'est pas accessible dans l'environnement autorisé
- **THEN** aucune signature réelle SHALL être créée et la recette SHALL rester NOT_RUN

### Requirement: Chiffrement OpenPGP pour remise privée

La remise privée SHALL utiliser le chiffrement OpenPGP à clés publiques pour les destinataires autorisés selon BB-07, validés par empreinte complète et état de clé. Le paquet SHALL contenir la copie finale et sa signature détachée ; le destinataire autorisé SHALL pouvoir vérifier celle-ci après déchiffrement. Une erreur SHALL NOT provoquer une remise en clair.

#### Scenario: Destinataire non autorisé ou clé révoquée
- **WHEN** l'autorisation ou la validité de la clé est absente
- **THEN** le paquet SHALL NOT être transmis

#### Scenario: Déchiffrement et vérification
- **WHEN** une fixture est déchiffrée avec la bonne clé
- **THEN** le hash de la copie et la signature du signataire attendu SHALL être valides ; une autre clé SHALL échouer à déchiffrer

### Requirement: Registre privé de version et récupération

Le registre SHALL relier les empreintes des octets source et dérivé, la signature, la décision et la politique de destinataires dans un espace privé, sans publier d'identifiant de clé ou de personne. La récupération et la révocation SHALL être documentées et testées sur fixtures. Le pipeline SHALL conserver un état d'échec explicite sans remplacer une copie déjà validée.

#### Scenario: Réémission après rotation
- **WHEN** une clé est remplacée ou une copie est modifiée
- **THEN** le nouveau paquet SHALL recevoir une version et une validation distinctes

### Requirement: Publication indépendante et priorité très basse

BB-13 SHALL rester derrière les chantiers existants, sans condition supplémentaire pour BB-04. Les documents déjà publics SHALL rester inchangés ; aucune activation de service, signature réelle, publication ou distribution SHALL avoir lieu sans réception privée et GO distinct.

#### Scenario: Session cloud sans accès privé
- **WHEN** le chantier est spécifié mais les clés ou pièces privées sont indisponibles
- **THEN** seule la préparation synthétique future SHALL être éligible, sans sollicitation du propriétaire ni traitement réel

#### Scenario: Copie publique à protéger
- **WHEN** une publication d'une nouvelle copie ou d'une signature est envisagée
- **THEN** un GO distinct SHALL être exigé après analyse de la confidentialité et de la vérifiabilité publique
