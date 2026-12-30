# Conception — Livraison documentaire protégée (BB-13, priorité très basse)

## Frontières et dépendances

BB-01 fournit une source immuable, une classification et un lien de version ; BB-07 fournit l'autorisation de remise. Le registre et les clés restent dans un environnement privé, jamais dans le dépôt, Vercel, les artefacts CI, un LLM, ou OpenRAG public. L'original (y compris un PDF déjà signé par une autorité) est conservé sans mutation.

## Décisions

1. Original approuvé → copie dérivée après caviardage irréversible requis → filigrane visible sur chaque page → contrôles PDF, extraction de texte et rendu → validation de la copie exacte. Filigrane neutre, sans identité de destinataire par défaut ; il ne remplace ni caviardage ni ACL. Ne pas recouvrir texte, cachets ou signatures. Si un PDF existant est signé par une autorité, distinguer explicitement copie dérivée et original intact.
2. Calculer le SHA-256 de la copie exacte et la signer en OpenPGP (signature détachée, fichier `.sig` ou `.asc`). Utiliser GnuPG ou une implémentation maintenue compatible OpenPGP ; épingler versions et politique cryptographique au moment de la réalisation. Empreinte complète du signataire et usage de clé validés hors bande via le trousseau privé ; agent GPG/YubiKey si disponible, jamais export de clé privée, passphrase dans la ligne de commande ou import dans CI. Vérifier la signature par clé attendue avant toute remise. Le manifeste privé relie source, version, dérivé, empreintes et décision ; pas de hash de l'original dans la projection publique.
3. Pour chaque remise privée, sélectionner exclusivement les clés publiques des destinataires approuvés et vérifiés par empreinte complète, plus une clé de récupération explicitement autorisée si la politique le permet. Chiffrer une enveloppe contenant la copie et sa signature détachée (et, si nécessaire, un manifeste minimal sans données superflues), sans nom de fichier révélateur ; vérifier intégrité, déchiffrement et signature sur fixture. Refuser toute clé manquante, expirée, révoquée ou ambiguë ; aucune remise en clair de secours.
4. Sortie publique distincte : le site conserve les copies déjà approuvées, sans chiffrement automatique ni signature exposant involontairement l'identité. Une future publication du PDF filigrané ou d'une signature vérifiable publiquement après examen des identifiants de clé exigera un GO distinct. Aucune nouvelle URL, redirection, publication ou opération de clé dans ce changement.
5. Le filigrane est un avertissement visuel et non un DRM : aucune garantie qu'une copie ne sera pas reproduite. La signature et le chiffrement ne prouvent pas la véracité du contenu, la date certaine, l'autorisation de publication ni l'acceptation juridique par une autorité. La compatibilité des destinataires et la conservation des originaux priment.

## Preuves, échecs et réversibilité

Fixtures PDF et clés de test éphémères uniquement avant disponibilité d'un environnement privé autorisé ; aucun accès SSH demandé. Tester la lisibilité, erreurs de crypto, altération d'un octet, mauvais destinataire, absence/révocation de clé, PDF modifié après signature, refus de signature non vérifiée, absence de données dans logs, noms, métadonnées et artefacts. Temporaire privé (0600, répertoire 0700), nettoyage même en erreur ; ne pas promettre un effacement physique sur SSD. Sortie atomique, jamais réécrire l'original ou une version approuvée. Prévoir sauvegarde, rotation/révocation et récupération testées sous contrôle du propriétaire. Les reçus publics n'affichent que statuts et agrégats. Runtime et réception réelle restent NOT_RUN tant qu'aucune preuve indépendante n'est disponible.

## Contrat préparatoire 1.1 — formats et conservation (30 décembre)

- Source : PDF approuvé BB-01, octets et signature existante immuables. Le
  manifeste privé relie sa version à la copie dérivée ; aucun hash source public.
- Copie : PDF distinct, filigrane fixe « COPIE DÉRIVÉE — DIFFUSION RESTREINTE »,
  non nominatif, visible sur chaque page sans recouvrir texte, cachet ou
  signature. Extraction et comparaison visuelle de chaque page obligatoires ;
  tout chevauchement rejette la copie, sans retoucher l'original.
- Identifiant : aléatoire opaque, sans date de procédure ni nom de destinataire ;
  correspondance seulement dans le manifeste privé BB-01/BB-07.
- Signature détachée : `.sig` sur les octets validés ; enveloppe privée contenant
  copie et signature, nom neutre, aucune remise en clair de secours. Outils et
  versions restent à évaluer en 1.2, aucune dépendance ajoutée ici.
- Conservation par défaut : aucune suppression automatique de source ou de
  version approuvée ; nouvelle version à chaque transformation. Temporaires
  privés nettoyés même en échec, sans promesse d'effacement physique. Une
  politique de purge destructive exige une décision distincte du propriétaire.

Ces choix sont réversibles avant réalisation. Ils ne valent ni preuve de
filigrane, ni preuve cryptographique, ni autorisation de traiter une pièce.
Le mandat reste « spécification seulement » ; 1.2–1.4 ne sont pas réalisés.
