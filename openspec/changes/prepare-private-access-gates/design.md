# Conception — Préparation accès documentaire et conditions de bascule

## Contexte et décisions

BB-07 ; BB-01/06 et BB-04 conditionnels : maintenir l'ordre validé A → B → E → D → C, puis BB-04 NO-GO. Les critères et procédures existants dans la roadmap d'ingénierie sont les références de réception. Ne pas traiter la CI hors SHA comme une preuve.

## Responsabilités et dépendances

- **BB-07** — Préparer les tests de Cloudflare Access/MFA et ACL par ressource, vérification issuer/audience/expiration, refus 401/403, révocation, non-cache public et rollback, avec données synthétiques ; ouverture ou compte réel restent réservés au propriétaire.
- **BB-07, invités** — Demande du propriétaire du 23/12 : accès nominatifs à échéance pour des personnes encore inconnues. Le registre, Cloudflare et les budgets appartiennent à nabla-compose ; ce dépôt public ne reçoit ni nom, ni adresse, ni date liée à une personne.
- **BB-01** — Suivi dans [classify-source-documents](../classify-source-documents/tasks.md).
- **BB-06/BB-04** — Maintenir BB-06 en attente de décision pièce par pièce ; ne pas réactiver ce travail. BB-04 NO-GO : exiger réception BB-01/02/03/08/09, canonical/hreflang, rollback et GO distinct. Préserver `/`, originaux et 404.

## Risques et rollback

Conserver les protections privacy/BetterLeaks/Quality et les exceptions de publication validées. Préserver originaux et anciennes URL ; utiliser uniquement fixtures synthétiques ou sources publiques autorisées, preuves privées hors Git. Pour toute modification runtime, décision propriétaire, sauvegarde et rollback indépendant. Déploiement et activation restent NOT_RUN tant qu'aucune recette réelle n'est fournie.
