# Proposition — Outils WebMCP publics en lecture seule (BB-12)

## Why

Exposer aux agents intégrés au navigateur (WebMCP, brouillon du W3C Web Machine Learning CG, essais d'origine Chrome 149 / Edge 150) une lecture structurée des contenus **déjà publics et approuvés** de Bababou, sur le modèle de [nabla-site-alban#423](https://github.com/AlbanAndrieu/nabla-site-alban/pull/423), sans rien ouvrir de privé. Priorité et statut : [roadmap canonique](../../../docs/roadmap.md), ligne BB-12.

## What Changes

- Module chargé seulement si `window.toolManager` existe ; sinon rien n'est exécuté ni téléchargé.
- Outils en lecture seule, même origine, `credentials: "omit"`, liste blanche de champs explicite.
- Aucun outil d'écriture, d'envoi de message, de formulaire ni d'accès aux documents, NRE ou archives familiales.

## Capabilities

### New Capabilities

- `webmcp-public-tools` : outils WebMCP publics en lecture seule.

### Modified Capabilities

Aucune.

## Impact

Code client isolé (composant, bibliothèque d'outils, tests unitaires) ; aucune dépendance nouvelle, aucun changement CSP/WAF, contenu, redirection ou accueil `/`. Activation en production soumise à recette Preview exact-SHA et GO distinct du propriétaire.
