# Conception — Réception du moteur commun et des optimisations

## Contexte et décisions

BB-10, PT-01 : maintenir l'ordre validé A → B → E → D → C, puis BB-04 NO-GO. Les critères et procédures existants dans la roadmap d'ingénierie sont les références de réception. Ne pas traiter la CI hors SHA comme une preuve.

## Responsabilités et dépendances

- **BB-10/PT-01** — Réutiliser l'extension Bababou contrôlée et épinglée d'OpenClaw #93 ; vérifier octets et empreinte, exécution locale réelle avec just p0/Quality et refus privacy, cache SHA et reçus identiques. Ne retirer le CLI natif qu'après preuve de parité.
- **BB-10** — Conserver le plafond LiteLLM total autorisé et scoped ; recevoir comparaison de trois modèles seulement avec autorisation et plafonds réels, coûts/jetons, fiabilité et durées. Refactor uniquement sur hotspot mesuré ; pas d'archives ou de documents privés dans les clones.

## Risques et rollback

Conserver les protections privacy/BetterLeaks/Quality et les exceptions de publication validées. Préserver originaux et anciennes URL ; utiliser uniquement fixtures synthétiques ou sources publiques autorisées, preuves privées hors Git. Pour toute modification runtime, décision propriétaire, sauvegarde et rollback indépendant. Déploiement et activation restent NOT_RUN tant qu'aucune recette réelle n'est fournie.

## Déclinaison PT-01/R2 — contrat consommateur

BB-10/PT-01 reçoit le même routage que Site Alban sous la contrainte plus stricte des documents familiaux : aucun prompt, fichier ou reçu privé transmis au worker ou modèle. Réutiliser `scripts/agent/pass_triage.py`, l'extension contrôlée et `policies/sites/common.json` / `just site-parity` dans OpenClaw ; ne copier ni contenu ni règles globales. Ordre A → B → E → D → C, BB-04 NO-GO. Le filtre privacy/BetterLeaks est préadmission, périmètre et diff contrôlés avant envoi comme avant publication ; seules fixtures synthétiques ou sources publiques autorisées. Document non classé, pièce familiale ou demande d'export privé bloque même DOC sur GPT-4.1. FORMAT sans modèle, code/test avec Astra seulement si scope autorisé. Gates `just p0`, Quality, preuve SHA, conditions Preview/DAST et confidentialité existantes. Aucun accès aux dossiers privés, modèles non autorisés, export de prompts ou déploiement.

Le [contrat canonique](https://github.com/AlbanAndrieu/nabla-openclaw/blob/master/openspec/changes/complete-factory-pass-triage/design.md) définit les files maintenance/livraison, les routes et reçus. Parité sur fixtures avant intégration du protocole ; les tâches dépendantes restent en attente jusqu'au contrat commun revu. Sans accès, aucun SSH, aucune demande à l'opérateur et aucune fermeture de recette. Ne retirer les chemins natifs qu'après preuve PT-01.
