# Tâches — Documents légaux filigranés, signés et chiffrés (BB-13)

**Priorité très basse — spécification seulement (27/12/2026).** Ne pas commencer avant les chantiers autonomes prioritaires. Réception réelle parquée sans accès privé ; aucun accès homelab ni action demandée au propriétaire en session cloud.

## 1. Préparation future, exclusivement synthétique

- [x] 1.1 Définir formats, filigrane, critères de lisibilité, pseudo-identifiant non nominatif et politique de conservation ; contrat préparatoire dans `design.md` (30/12), sans réalisation ni modification de BB-01/BB-07.
- [ ] 1.2 Évaluer les outils PDF/OpenPGP maintenus ; épingler versions et paramètres, utiliser clés de fixture éphémères, aucune clé réelle.
- [ ] 1.3 Implémenter copie immuable → filigrane → contrôles PDF/privacy → signature détachée → vérification → enveloppe chiffrée ; gérer sorties privées atomiques, refus et nettoyage.
- [ ] 1.4 Tester plusieurs pages, original signé inchangé, altération, mauvaise clé, révocation/expiration, récupération, absence de données dans logs et artefacts, non-contournement des gates.

## 2. Réception privée et GO distinct (parqués)

- [ ] 2.1 Valider empreinte complète du signataire propriétaire, politique des clés destinataires et récupération en environnement privé autorisé ; aucune exportation de clé privée.
- [ ] 2.2 Recevoir sur copies approuvées, une par une ; confirmer déchiffrement et vérification auprès d'un destinataire autorisé, sans transmission externe implicite.
- [ ] 2.3 Vérifier le manifeste privé, conservation, rollback, compatibilité des destinataires ; toute modification publique nécessite un GO séparé.
- [ ] 2.4 Réceptionner et archiver le changement seulement avec preuves propres au SHA et décisions explicites ; ne pas bloquer BB-04.
