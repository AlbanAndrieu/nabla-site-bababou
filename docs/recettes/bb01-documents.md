# BB-01 — Ingérer, trier, qualifier et publier les documents

Mode d'emploi de la chaîne privée. Spécification : [classify-source-documents](../../openspec/changes/classify-source-documents/design.md). Règles de confidentialité : [protect-family-privacy](../../.agents/skills/protect-family-privacy/SKILL.md).

À lancer sur un poste de confiance du réseau local, jamais en CI. Les résultats vont dans `.redaction-work/documents/`, ignoré par Git et réservé au propriétaire du compte. La console n'affiche que des compteurs et des identifiants neutres.

## 1. Relever les sources

Sur TrueNAS, après avoir vérifié que `cpool/bababou` est bien monté à cet endroit. Lecture seule ; la liste contient des noms privés :

```bash
(umask 077; sudo find /mnt/cpool/bababou -xdev -type f -exec sha256sum {} + > ~/bababou-sources.sha256)
```

Copier ce fichier vers le poste, dans `.redaction-work/`. Créer aussi un instantané ZFS : il fige la version de départ.

## 2. Enregistrer et relier

```bash
just documents register --sources .redaction-work/bababou-sources.sha256
just documents status
```

| `sourceMatch` | Sens |
| --- | --- |
| `retrouvee` | Même SHA-256 qu'une source : c'est la version de départ, `v0` |
| `a-verifier` | Même nom, contenu différent : comparer à la main |
| `introuvable` | Aucune source : publication refusée |

Relancer la commande ne crée pas de doublon. Si un fichier servi change, il revient à `a-qualifier`.

## 3. Convertir

```bash
just documents smoke --docling http://172.17.0.24:5001 --apply
just documents convert --docling http://172.17.0.24:5001 --apply
```

La recette utilise quatre documents fictifs et vaut pour une seule version de Docling. Les images `.xcf` sont notées `manuelle` : exporter une image aplatie, puis la relire. Pour un PDF scanné, ajouter `--source SRC-… --ocr` ; la recette ne couvre pas l'OCR, à contrôler contre l'original.

## 4. Trier et qualifier

```bash
just documents propose
just documents decide --source SRC-… --classification sensible --motifs identite,tiers --decision caviarder
```

`propose` donne des indices, avec les détecteurs du dépôt. **Aucun motif trouvé ne veut pas dire « non sensible ».** Le registre privé `registry.json` relie chaque `SRC-…` à son fichier.

## 5. Caviarder et pseudonymiser

```bash
just documents draft --source SRC-… --title "Titre neutre" --type courrier --lang fr --date 2024
```

Modifier le brouillon créé dans `brouillons/` : supprimer la valeur, puis écrire l'alias approuvé ou le marqueur `[████ — …]`. Relire aussi les images de l'original, absentes du brouillon.

## 6. Exporter

```bash
just documents export --ref DOC-…
```

L'export refuse une identité ou une donnée protégée restante, une trace de la source ou une décision manquante. Une donnée médicale ou un identifiant officiel exige `--review-accepted`, après accord du propriétaire. Le fichier reste privé ; le copier dans le site passe par une PR relue.

Un nouvel appel à `draft` ouvre `v02`. `v0` et les versions exportées ne sont jamais écrasées.

## Règles de nommage

`<date>_<type>_<langue>_<référence>_<version>.<extension>`, par exemple `2024-02_courrier_fr_doc-0123456789abcdef_v01.pdf`.

- **Date** : `AAAA`, `AAAA-MM` ou `AAAA-MM-JJ`, sinon `sans-date`. Réduire à l'année si le jour identifie une personne ou un fait.
- **Type** : attestation, autre, convention, courriel, courrier, decision, image, licence, memoire, note, plainte, rapport, requete.
- **Langue** : fr, en, de, no.
- **Référence** : `doc-` et 16 caractères tirés au hasard, stables d'une version à l'autre et entre formats.
- **Version** : `v01` à `v99`. Une correction crée la version suivante.
- Minuscules, chiffres, `-` et `_` ; ni accent, ni espace, ni second point.
- Jamais de nom, d'initiales, de ville, d'école, de numéro de dossier ou d'étiquette de sensibilité.

Ces règles suivent les [conseils des archives américaines](https://www.archives.gov/records-mgmt/bulletins/2015/2015-04-appendix-b.html) et des [archives de Nancy](https://archives.nancy.fr/fileadmin/ARCHIV/PDF/Fiche_nommer_VF_20200409.pdf). Les fichiers actuels gardent leur nom jusqu'à leur publication relue : un renommage casse des liens.

## Outils retenus

| Besoin | Choix | Limite |
| --- | --- | --- |
| Conversion | Docling | Ne masque rien |
| Repérage | Détecteurs du dépôt ; puis [Presidio](https://github.com/microsoft/presidio) en essai | Presidio demande un modèle par langue et n'est pas exhaustif |
| Caviardage d'un PDF | [Stirling-PDF](https://docs.stirlingpdf.com/Tools/Guides/Redact/), déjà dans le homelab, avec sortie en image | Contrôle du texte et des métadonnées obligatoire |
| Alternative scriptée | [PyMuPDF](https://pymupdf.readthedocs.io/en/latest/classes/page/redaction.html) | Licence AGPL |
| Nettoyage | ExifTool puis `qpdf` | [ExifTool seul est réversible](https://exiftool.org/TagNames/PDF.html) |
| Contrôle du format | [veraPDF](https://github.com/veraPDF/veraPDF-library) | Ne juge pas le contenu |
| Classement privé | Paperless-ngx, facultatif | Voir ci-dessous |

Un rectangle noir ne supprime pas le texte dessous ([guide NSA](https://www.ca7.uscourts.gov/assets/pdf/nsa-redact.pdf)).

**Paperless-ngx** peut servir de classeur privé pour les sources, avec un propriétaire défini et sans lien de partage. Il ne remplace ni le registre ni le contrôle avant publication. **Paperless-AI** reste à l'arrêt pour ce lot : il peut écrire des titres contenant un nom et appeler un modèle externe selon sa configuration.

## Formats et standards

- **PDF public** : PDF/A-2u, ou 2b pour un scan. Éviter PDF/A-3, qui [accepte des pièces jointes](https://www.loc.gov/preservation/digital/formats/fdd/fdd000318.shtml).
- **Page web d'abord** : l'accessibilité d'un PDF/A n'est pas garantie.
- **Métadonnées** : correspondance avec [Dublin Core](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/) — `publicRef` = `identifier`, `title`, `documentType` = `type`, `lang` = `language`, `documentDate` = `date`.
- **Décisions de justice** : citer l'[ECLI](https://e-justice.europa.eu/topics/legislation-and-case-law/european-case-law-identifier-ecli_en) s'il existe, ne jamais en inventer.
- Un document pseudonymisé reste une donnée personnelle ([CNIL](https://www.cnil.fr/fr/technologies/lanonymisation-de-donnees-personnelles)). Faire valider par un avocat la publication d'un acte de procédure ou d'un document concernant l'enfant.
