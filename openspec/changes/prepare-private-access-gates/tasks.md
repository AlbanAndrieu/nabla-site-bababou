# Tâches — Préparation accès documentaire et conditions de bascule

## 1. Résidus à réceptionner

- [ ] 1.1 [BB-07] Préparer les tests de Cloudflare Access/MFA et ACL par ressource, vérification issuer/audience/expiration, refus 401/403, révocation, non-cache public et rollback, avec données synthétiques ; ouverture ou compte réel restent réservés au propriétaire.
- [ ] 1.2 [BB-01/BB-06/BB-04] Maintenir BB-01/06 en attente de décision pièce par pièce ; ne pas réactiver ces travaux. BB-04 NO-GO : exiger réception BB-01/02/03/08/09, canonical/hreflang, rollback et GO distinct. Préserver `/`, originaux et 404.

## 2. Validation et clôture

- [ ] 2.1 Valider le changement `openspec validate prepare-private-access-gates --strict` avec CLI local épinglé, puis portes natives au SHA exact.
- [ ] 2.2 Conserver les reçus privés et mettre à jour le statut/owner dans la roadmap ; archiver seulement après recette indépendante et revue.
