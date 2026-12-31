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


## Contrat de parité technique des deux sites (31/12/2026)

Référence comparée : Site Alban `6d5f2dafbbdea536edd8314c54505fb6d28f3735` (PR #468, #467, #464, #466, #465, #462). Site Bababou : base `0715c5b` (#375), PR #376. Le contrat global reste dans OpenClaw `policies/sites/common.json` / `just site-parity` ; pas de deuxième moteur de contrôle. Les deux sites convergent par lots incrémentaux, échangeables et tracés, pas par copie récursive.

| Domaine | Cible commune | Écart explicitement justifié |
| --- | --- | --- |
| Runtime | Next et eslint-config-next exacts, React et next-intl compatibles, npm verrouillé, tests Node et lock reproductibles | Node 24 production Vercel Bababou, Node 26 CI jusqu'à preuve de réception ; jamais de downgrade automatique |
| Structure et normes | app router, composants partagés, design tokens, CSS Modules, TS strict, Biome/ESLint/Stylelint, just/mise, hooks BetterLeaks identiques lorsque paramétrables | Traductions, données, catalogues et URLs de chaque site ; ne pas migrer une URL historique approuvée implicitement |
| UI/UX | navigation cohérente, états actifs, contrôles 44 px, WCAG 2.2 AA, clavier, focus, impression et responsive ; recherche accent/termes multiples, premier Échap, retour focus | quatre locales Bababou ; catalogue public minimal de recherche uniquement (pas de pièces, dossiers, exceptions homepage, previews, flux privés, données de paiement), requêtes locales non persistées |
| CI et sécurité | Pre-commit indépendant, Quality, SAST/SCA/DAST, SARIF assaini, budgets et preuves SHA exact ; Semantic Release/auto-merge bornés par GitHub App et règles requises | identifiants, domaines, Vercel runtime, surfaces et exceptions spécifiques ; aucune clé transférée |
| Agents/skills | protocole et contrats communs (triage, priorité P0, local-first, reuse PR Draft, preuve, pas de merge), consignes Copilot/Claude alignées | filtre privacy Bababou plus strict, NDA Alban ; pas de SSH ni de requête à l'opérateur |

Recevoir chaque divergence par comparaison de SHA, classer `IDENTIQUE`, `À_CONVERGER` ou `EXCEPTION_JUSTIFIÉE`, documenter source, changement, test et résiduel. Refaire la comparaison lorsqu'une PR commune est fusionnée ; ne pas imposer de parité byte-à-byte aux données, workflows paramétrés ou fichiers d'identité. Le lot #376 reprend Next 16.5.3 (#464), contraste et états actifs (#468), recherche accessible (#467, #461) sur métadonnées publiques restreintes et réutilise le matcher identique ; tar OpenSpec #465 déjà identique (8.2.3). #466 existe sur les deux sites, garde d'identifiants ajoutée Bababou à reporter côté Alban après réception. Les divergences en CI/scans/skills/outillage restent des tâches 1b.4–1b.8, sans prétendre à une réception totale.
