# Tâches — Préparation accès documentaire et conditions de bascule

## 1. Résidus à réceptionner

- [ ] 1.1 [BB-07] Préparer les tests de Cloudflare Access/MFA et ACL par ressource, vérification issuer/audience/expiration, refus 401/403, révocation, non-cache public et rollback, avec données synthétiques ; ouverture ou compte réel restent réservés au propriétaire.
- [ ] 1.3 [BB-07] Accès invités à échéance (demande du 23/12) : l'infrastructure suit [add-expiring-guest-access](https://github.com/AlbanAndrieu/nabla-compose/blob/master/openspec/changes/add-expiring-guest-access/tasks.md) dans nabla-compose (Cloudflare, OpenWebUI, OpenRAG, OpenHands, équipe LiteLLM GPT-4.1). Ici : fournir les références publiques des pièces choisies par personne, sans identité.
- [x] 1.4 [BB-07] Propriétaire : envoi des pièces à GPT-4.1 **autorisé le 23/12** pour les accès invités ; le choix des pièces par personne reste ouvert (1.3).
- [ ] 1.5 [BB-07] Remplacer `infra/cloudflare/nre-evidence-access.tf`, modèle inactif sans date de fin, par le registre de nabla-compose une fois la passerelle reçue ; ne pas maintenir deux sources.
- [x] 1.6 [BB-06] Décision allemande de février 2026 : refus de communication et avocate sans nouvelle, publiés en FR/EN/DE/NO à la demande du propriétaire (23/12). Les autres faits NRE restent à vérifier.
- [x] 1.7 [BB-01] Propriétaire : garder publics les 5 fichiers techniques ou officiels de l'inventaire (23/12) ; aucun fichier modifié. Les 19 documents du dossier restent à trancher.
- [ ] 1.2 [BB-01/BB-06/BB-04] Maintenir BB-01/06 en attente de décision pièce par pièce ; ne pas réactiver ces travaux. BB-04 NO-GO : exiger réception BB-01/02/03/08/09, canonical/hreflang, rollback et GO distinct. Préserver `/`, originaux et 404.

## 2. Validation et clôture

- [ ] 2.1 Valider le changement `openspec validate prepare-private-access-gates --strict` avec CLI local épinglé, puis portes natives au SHA exact.
- [ ] 2.2 Conserver les reçus privés et mettre à jour le statut/owner dans la roadmap ; archiver seulement après recette indépendante et revue.
