# BB-07 — Réception privée, sans activation implicite

## Item

Préparer l'accès Docling/OpenRAG sans changer le site public ni ses protections.
La passerelle JWT et les ACL (droits par pièce) appartiennent à l'infrastructure,
pas au navigateur Bababou. Aucune pièce réelle utilisée par cette fiche.

## Préconditions

Propriétaire : décision WAN, compte/zone Cloudflare, identité et MFA, matrice
synthétique de droits ; mainteneur nabla-compose : passerelle et configuration
revues en Draft, sans apply automatique. Conserver le refus par défaut.

## Commandes

Contrats Bababou hors ligne, depuis le clone au SHA reçu :

```sh
git rev-parse HEAD
node --test unit-tests/sitewideDocumentAccess.test.mjs unit-tests/nreEvidenceAccessContract.test.mjs
npm run check:prebuild
just p0
```

Workstation, uniquement après disponibilité d'une passerelle de test autorisée :
exécuter la suite de la passerelle avec une pièce synthétique et une identité de
test ; ne jamais copier les jetons ou corps de réponse dans Git.

## Critères d'acceptation

- JWT absent, signature invalide, issuer/audience incorrects, expiration : 401.
- Identité valide sans ACL : 403 identique pour pièce existante ou inexistante.
- Toute réponse : `Cache-Control: private, no-store`, `X-Robots-Tag: noindex`.
- Révocation : session suivante refusée ; preuve horodatée sans jeton conservé.
- Aucun contenu de pièce ni jeton dans journaux ; aucun appel de modèle externe.
- Site Bababou inchangé : aucune URL interne, clé ou objet privé dans le client.
- Rollback indépendant testé avant tout GO ; aucun changement de domaine public.

## Reçu

NOT_RUN : passerelle d'infrastructure, compte et décision WAN non disponibles
à cette passe Bababou. Responsable : mainteneur nabla-compose pour tests de la
passerelle, propriétaire pour décisions et réception Workstation. Déclencheur :
PR d'infrastructure revue et environnement synthétique autorisé. Garder le reçu
privé (SHA de chaque dépôt, environnement, date et résultats par critère).

30/12/2026, devbox : les deux fichiers de contrats ci-dessus donnent **11/11 PASS**. Réception limitée au client Bababou hors ligne ; passerelle, JWT/ACL et WAN restent NOT_RUN, sans activation ni appel de modèle.
