# Conception — Ingestion, classification et traçabilité des documents sources (BB-01)

## Context

État des services constaté le 23/12/2026 depuis le code, sans accès au réseau local :

| Service | Dernière preuve datée | Ce qui n'est pas prouvé |
| --- | --- | --- |
| Docling | 25/10 : conteneur `healthy`, `/ready` joignable depuis OpenRAG, verdict `READY_ONLY` | Aucune conversion reçue. L'image déclarée est passée à `v1.43.0` le 21/12 : la preuve d'octobre porte sur une autre version. |
| OpenRAG 0.7.1 | 24/10 : application `STOPPED` ; 25/10 : backend présent, il joignait Docling | Ingestion, recherche, suppression. L'état actuel est inconnu. |

Verdict : **fonctionnement non prouvé**, ce qui ne veut pas dire « en panne ». La tâche 1.1 tranche.

Essais du 23/12 avec la bibliothèque Docling (`docling-slim` 2.159.2, schéma `DoclingDocument` 1.13.0) sur des fichiers synthétiques :

- DOCX, Markdown, TXT et PDF convertis ; JSON relu à l'identique.
- Seul le PDF fournit la page et la position. DOCX, Markdown et TXT n'en donnent aucune.
- L'en-tête YAML et les commentaires HTML d'un Markdown **disparaissent** à la conversion ; une ligne de texte visible est conservée.
- L'empreinte `origin.binary_hash` tient sur 64 bits : insuffisante pour l'intégrité, un SHA-256 complet est nécessaire.

Lecture du code publié d'OpenRAG 0.7.1 :

- Les filtres portent sur le nom de fichier, le type, le propriétaire et le connecteur. **Aucune étiquette personnalisée n'est filtrable.** L'index a un champ `metadata`, mais l'API d'ingestion publique ne permet pas de le remplir.
- Un filtre enregistré dont la liste de fichiers est vide ou contient `*` **ouvre tout le corpus**.
- Sans OAuth Google, il n'y a [aucune séparation entre utilisateurs](https://docs.openr.ag/knowledge/).

## Goals / Non-Goals

**Goals :** une source retrouvable pour chaque passage et chaque copie publiée ; aucun document non validé hors du périmètre privé ; un seul format en amont du RAG et du site.

**Non-Goals :** retirer ou caviarder un fichier public, ouvrir OpenRAG, laisser un modèle décider de la sensibilité, traiter les accès invités (BB-07).

## Decisions

### 1. Ordre imposé

Services reçus → ingestion privée → tri → qualification → validation → projection publique. Chaque étape refuse un document qui n'a pas passé la précédente. Tout document entre avec l'étiquette `a-qualifier`.

### Versions

Décision du propriétaire du 23/12 : `cpool/bababou`, déjà une copie des originaux, est la **version de départ `v0`**. Elle est conservée telle quelle et figée par un instantané ZFS. Les copies destinées au site sont des versions distinctes, `v01`, `v02`…, jamais écrasées. Une version publiée qui révèle une donnée protégée peut être retirée sur décision explicite ; le registre garde la trace du retrait.

### 2. Étiquette de classification

| `classification` | Sens | RAG privé | Site |
| --- | --- | --- | --- |
| `a-qualifier` (défaut) | Pas encore validé | Propriétaire seul | Interdit |
| `sensible` | Au moins un motif, ou doute | Propriétaire seul ; invité par BB-07 seulement | Copie caviardée validée seulement |
| `non-sensible` | Aucun motif, validé | Oui | Possible après décision `publier` |

Motifs fermés, repris de [protect-family-privacy](../../../.agents/skills/protect-family-privacy/SKILL.md) : `mineur`, `identite`, `coordonnees-privees`, `categorie-particuliere` (santé, religion, opinions… au sens de la [CNIL](https://www.cnil.fr/fr/definition/donnee-sensible)), `financier`, `procedure-risque`, `tiers`, `secret`, `droits-auteur`, `doute`.

La **décision de diffusion** est un champ séparé : `en-attente`, `publier`, `caviarder`, `garder-prive`, `retirer`. Un document peut être sensible et publié sous forme caviardée. Remplacer un nom par un alias est une [pseudonymisation](https://www.cnil.fr/fr/technologies/lanonymisation-de-donnees-personnelles) : le document garde un caractère personnel et ne devient pas `non-sensible` pour cette seule raison.

Un outil local peut proposer des motifs, jamais la valeur finale.

### 3. Trois identifiants

| Identifiant | Nature | Visible |
| --- | --- | --- |
| `SRC-<uuid v4>` | Source, tiré au hasard | Privé |
| `DOC-<16 hex>` | Copie publiable, tiré au hasard | Public |
| `SITE-DOC-<16 hex>` | Existant, dérivé du chemin d'un lien public | Public, simple alias |

`SITE-DOC-*` change si le fichier change de chemin et se recalcule : il ne peut pas servir de clé.

### 4. Format pivot

Docling est appelé directement, avec des options explicites, pour produire un seul paquet privé par version de source :

```text
SRC-<uuid>/v0-<empreinte courte>/
  document.docling.json   référence sans perte (texte, tableaux, pages si connues)
  document.md             dérivé, indexé par OpenRAG sous le nom SRC-<uuid>.v0.md
  manifest.json           empreintes, version et options de conversion
```

- Le JSON fait foi : le Markdown [perd les cellules fusionnées](https://docling-project.github.io/docling/concepts/serialization/).
- Chaque section du Markdown commence par un repère visible, par exemple `[SRC-… v0 s12]`, car l'en-tête YAML ne survit pas. Les pages, quand elles existent, restent dans le JSON ; aucune n'est inventée.
- Le nom du fichier porte l'identifiant, seul champ filtrable utile dans OpenRAG. Il ne contient jamais le nom d'origine ni l'étiquette, qui peut changer.

L'étiquette, les motifs et la décision vivent dans le registre, pas dans le paquet : ils changent sans réécrire la conversion.

### 5. Projection pour le site

Le site reçoit un JSON public construit depuis le pivot d'une copie validée, jamais depuis une réponse du RAG :

```json
{
  "schemaVersion": 1,
  "publicRef": "DOC-0123456789abcdef",
  "lang": "fr",
  "title": "Titre public relu",
  "documentType": "courrier",
  "documentDate": null,
  "datePrecision": "unknown",
  "rendition": "integrale",
  "revision": 1,
  "sections": [
    { "id": "s1", "level": 2, "heading": "Objet", "blocks": [{ "type": "paragraph", "text": "Texte synthétique." }] }
  ]
}
```

`rendition` vaut `integrale` ou `caviardee`. La règle de nommage, avec date réduite, type fermé, langue, référence et version, est dans le [mode d'emploi](../../../docs/recettes/bb01-documents.md). Blocs admis : `paragraph`, `list`, `table`, `quote`, `redaction`. Le texte est rendu échappé, sans HTML brut. `SRC-*`, chemin, nom d'origine, empreinte de l'original, motif et note interne sont interdits par le schéma.

### 6. Registre de correspondance

Un registre privé, en ajout seul, tenu près des sources et hors de Git :

```text
source (SRC, SHA-256, emplacement privé)
  └─ version pivot (v<n>, empreintes, version Docling)
       ├─ passages (repère → élément JSON, page si connue)
       ├─ copie publique (DOC, version v01…, SHA-256) ── alias SITE-DOC et URL publique actuelle
       └─ décisions (étiquette, motifs, diffusion, rôle, date)
```

Le lien « copie dérivée de source » suit la relation [`wasDerivedFrom` de PROV-O](https://www.w3.org/TR/prov-o/). Les empreintes peuvent être exportées au format [BagIt](https://www.rfc-editor.org/rfc/rfc8493.html) pour la sauvegarde. Une empreinte détecte une altération ; elle ne prouve pas l'authenticité.

Git ne reçoit que la projection publique et des compteurs. Une copie publique sans source retrouvée est notée `source-introuvable` et ne peut pas être validée.

### 7. Contrôle d'accès hors d'OpenRAG

OpenRAG entier est considéré comme sensible. La passerelle privée calcule la liste de noms autorisés depuis le registre, refuse une liste vide ou un `*` **avant** l'appel, puis vérifie chaque résultat contre cette liste. Le site ne contacte jamais OpenRAG. Ingestion et suppression restent réservées à l'opérateur.

### 8. Modèles

Conversion, embeddings et questions restent locaux. L'exception GPT-4.1 du 23/12 concerne seulement les pièces choisies pour un invité (BB-07) ; l'étiquette n'autorise aucun envoi.

### 9. Appel de Docling

- L'appel synchrone s'arrête à 120 s et a échoué sur les longs PDF : l'outil utilise l'appel asynchrone.
- L'OCR est désactivé par défaut et demandé document par document. Les PDF actuels contiennent déjà du texte.
- L'outil refuse toute adresse hors du réseau privé et toute version de Docling sans recette.

## Alternatives écartées

- **Paperless-ngx comme registre :** utile pour classer les sources en privé, mais ses liens de partage sont publics et ses étiquettes communes à toutes les versions. Il reste facultatif.
- **Paperless-AI :** titres et étiquettes générés, modèle externe possible ; à l'arrêt pour ce lot.

- **Ingestion directe des originaux dans OpenRAG :** plus simple, mais le nom d'origine devient la clé et la conversion diffère de celle du site.
- **Étiquette dans l'en-tête YAML ou le champ `metadata` :** perdue ou non filtrable en 0.7.1. À revoir lors d'une montée de version.
- **Deux instances OpenRAG :** isolement plus fort, à retenir si une personne autre que le propriétaire doit interroger le RAG directement.

## Responsabilités

| Dépôt ou rôle | Charge |
| --- | --- |
| nabla-compose | Docling, OpenRAG, stockage chiffré, importeur, registre, passerelle, sauvegarde |
| nabla-site-bababou | Schémas, validateurs, inventaire, projection et rendu public |
| Propriétaire | Sources, étiquette finale, décision de diffusion |

## Risks / Trade-offs

- Fichiers encore publics pendant le tri → risque accepté par le propriétaire, rappelé à chaque point d'étape.
- Instructions cachées dans un document → contenu traité comme donnée ; aucun outil d'écriture donné au modèle.
- `.xcf` non lu par Docling → export privé en PDF ou PNG relié à la source ; calques masqués vérifiés.
- Mauvaise reconnaissance de texte → contrôle humain contre l'original avant validation.
- Repère absent d'un passage découpé → le passage n'est pas citable ; mesurer ce taux sur le corpus synthétique.
- Docling sans clé d'API déclarée et interface web active sur le réseau local → à trancher avant le premier document réel (tâche 1.3).

## Migration et retour arrière

Aucune donnée réelle avant la recette synthétique. Retour arrière : supprimer les fichiers `SRC-*` d'OpenRAG par nom, vérifier zéro résultat, conserver originaux et registre. Ne jamais supprimer un index partagé.

## Open Questions

- Mémoire de Docling : 2 Gio déclarés, à vérifier avec le PDF de 819 pages. nabla-compose.
- Publication d'actes de procédure et de documents concernant l'enfant : avis d'un avocat. Propriétaire.
