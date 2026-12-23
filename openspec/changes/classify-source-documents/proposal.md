# Proposition — Ingestion, classification et traçabilité des documents sources (BB-01)

## Why

Demande du propriétaire du 23/12/2026 : ne pas retirer de document maintenant. Les documents doivent être triés, qualifiés et validés, mais **après** l'arrivée des sources dans Docling et/ou OpenRAG. Il faut aussi une étiquette sensible / non sensible, un format commun au RAG et au site, et un lien conservé vers chaque document source.

Aujourd'hui, `public/` sert 40 documents. Cinq, techniques ou officiels, restent publics par décision du 23/12. Il en reste 35 à qualifier : 34 du dossier et le `README.md` technique, découvert en étendant l'inventaire aux `.md` et `.xcf`.

## What Changes

- BB-01 : porte d'entrée — Docling puis OpenRAG reçus avec un document synthétique avant tout document réel.
- BB-01 : ingestion privée des sources, sans nom de fichier ni contenu dans Git, la CI ou un modèle externe.
- BB-01 : étiquette `a-qualifier`, `sensible` ou `non-sensible`, traitée comme sensible par défaut.
- BB-01 : format pivot privé pour le RAG, projection publique distincte pour le site.
- BB-01 : registre de correspondance privé entre source, versions, passages et copie publiée.
- BB-01 : tri, qualification et validation par le propriétaire, document par document.

## Capabilities

### New Capabilities

- `document-classification` : ingestion, étiquette, format pivot, correspondance et validation des documents sources.

### Modified Capabilities

Aucune. La tâche BB-01 quitte `prepare-private-access-gates`, qui garde BB-07 et la bascule.

## Impact

- Ce dépôt : schémas, validateurs, inventaire et rendu, avec des données synthétiques.
- nabla-compose : Docling, OpenRAG, stockage et passerelle ; suite de la ligne H12 et du [runbook d'ingestion](https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/runbooks/openrag-babou-ingestion-diagnostics.md).
- Aucun retrait, caviardage, ingestion ou publication dans ce changement tant que les tâches correspondantes ne sont pas validées.
- **Risque accepté pendant l'attente :** les 35 fichiers restent lisibles par tous. Une étiquette ne rend pas privée une URL publique.
