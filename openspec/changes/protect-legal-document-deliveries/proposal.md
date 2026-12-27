# Proposition — Protection cryptographique des copies de documents légaux (BB-13)

## Why

Demande du propriétaire du 27/12/2026 : prévoir un filigrane (watermark), une signature avec sa clé OpenPGP et le chiffrement des documents légaux. **Priorité très basse, après tous les chantiers autonomes existants** ; spécification seulement, aucun traitement d'une pièce réelle. Cette demande ne change ni l'ordre A → B → E → D → C ni le GO indépendant BB-04.

## What Changes

- Prévoir une copie PDF dérivée avec filigrane discret, non nominatif par défaut, sans altérer l'original ni ses signatures.
- Signer les octets définitifs avec la clé OpenPGP du propriétaire, une fois son empreinte et sa politique d'usage vérifiées dans un environnement privé.
- Chiffrer les copies destinées à une remise privée avec les clés publiques des destinataires explicitement autorisés ; vérifier la signature après déchiffrement.
- Conserver hors Git la traçabilité, les preuves de validation et la récupération ; ne modifier ni les pages publiques ni les accès existants.

## Capabilities

### New Capabilities

- `legal-document-protection` : filigrane, signature, chiffrement et contrôle de remise des copies approuvées.

### Modified Capabilities

Aucune : dépend de la classification BB-01 et de l'accès privé BB-07, sans les remplacer.

## Impact

Travail futur local sur copies synthétiques, puis sur pièces approuvées uniquement. Aucune clé privée, phrase secrète, pièce, empreinte personnelle ou liste de destinataires n'est demandée ni traitée en session cloud/CI. Aucune activation automatique et aucun changement des documents publics. La signature OpenPGP atteste des octets et de la clé utilisée sous réserve de vérification ; aucune équivalence à une signature électronique qualifiée n'est revendiquée.
