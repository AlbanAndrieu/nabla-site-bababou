# BB-01 — Ingérer, trier, qualifier et publier les documents

Mode d'emploi de la chaîne privée. Spécification : [classify-source-documents](../../openspec/changes/classify-source-documents/design.md). Règles de confidentialité : [protect-family-privacy](../../.agents/skills/protect-family-privacy/SKILL.md).

Les opérations sur documents réels sont à lancer sur un poste de confiance du réseau local, jamais en CI. Seuls les tests synthétiques sont autorisés dans Quality. Les résultats vont dans `.redaction-work/documents/`, ignoré par Git et réservé au propriétaire du compte. La console n'affiche que des compteurs et des identifiants neutres.

## Item

BB-01 : contrats synthétiques reçus hors ligne ; la réception de sources
réelles, OpenRAG et l'instantané restent séparés.

## Préconditions

Poste de confiance et accès privé autorisé pour les étapes opérationnelles
ci-dessous ; aucun document réel ni service privé n'est accessible à la devbox.

## Commandes

Contrôle hors ligne, sans service ni document réel :

```bash
node --import tsx --test unit-tests/documentPipeline.test.mjs unit-tests/privateDocumentTrace.test.ts unit-tests/publicDocumentRender.test.ts unit-tests/documentPdfCheck.test.mjs
```

Recette PDF synthétique obligatoire (équivalente au contrôle de dépendances dans Quality) :

```bash
just pdf-tests
```

`qpdf` inspecte la structure PDF (objets, pièces jointes, métadonnées, anciennes révisions) ; Poppler extrait le texte et rend les pages ; Tesseract compare le rendu visible au texte avec les langues `fra`, `eng`, `deu`, `nor`. Un outil ou une langue manquante bloque cette recette, au lieu de sauter silencieusement les sept tests dépendants. Les tests simulent veraPDF ; la validation PDF/A réelle reste une recette séparée.

Les commandes opérationnelles existantes sont détaillées dans les sections
numérotées ; ne pas les exécuter depuis la devbox.

## Critères d'acceptation

Contrats locaux PASS ; pour la réception réelle, preuves de registre privé,
conversion, traçabilité, refus de filtre et contrôle de publication sur le SHA
identifié. Aucun succès local ne vaut qualification ni GO propriétaire.

## Reçu

30/12/2026, devbox : contrôle ci-dessus, 22 PASS et 7 SKIP (`qpdf` absent).
Sources, instantané et OpenRAG NOT_RUN, faute d'accès privé ; importeur 2.2
sous responsabilité nabla-compose. Reprise à disponibilité des preuves privées,
sans accès demandé ni nouvelle opération déclenchée par cette passe.

02/01/2027, clone cloud : `just pdf-tests` 9/9 PASS sans SKIP (`qpdf` 12.2.0, les quatre langues OCR présentes), trois contrats de gate PASS ; `npm run check:prebuild` 1057/1057 unitaires PASS, zéro SKIP. CI Quality au SHA de la nouvelle PR et veraPDF réel NOT_RUN ; aucune source réelle traitée.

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

L'export refuse une identité ou une donnée protégée restante, une trace de la source ou une décision manquante. Une donnée médicale ou un identifiant officiel exige `--review-accepted`, après accord du propriétaire. Le fichier reste privé ; le copier dans le site passe par une PR relue. Le composant `components/documents/PublicDocument.tsx` l'affiche ; un fichier non conforme fait échouer la construction du site.

Un nouvel appel à `draft` ouvre `v02`. `v0` et les versions exportées ne sont jamais écrasées.

## 7. Contrôler un PDF avant publication

```bash
just documents check-pdf --file chemin/vers/copie.pdf
```

`PASS` exige zéro constat et un PDF/A-2u ou 2b validé par veraPDF. Sinon, `REFUSE` avec des codes, sans valeur ni nom ; `INCOMPLET` si Docker ou l'image veraPDF manque.

| Constat | À corriger |
| --- | --- |
| `TEXTE_CACHE` | Du texte existe sous un cache ou hors de la vue : refaire le caviardage avec sortie en image |
| `DONNEE_PROTEGEE`, `TRACE_PRIVEE` | Donnée lue dans le texte, l'image ou les métadonnées |
| `A_RELIRE_…` | Relecture du propriétaire, puis `--review-accepted` |
| `METADONNEE_PERSONNELLE`, `METADONNEES_IMAGE` | Auteur, sujet, mots-clés ou données d'une photo |
| `ANCIENNE_VERSION` | Le fichier garde une version précédente : le réécrire avec `qpdf` |
| `PIECE_JOINTE`, `ANNOTATION`, `CALQUES`, `FORMULAIRE`, `SCRIPT`, `DONNEES_APPLICATION`, `CHIFFREMENT` | Élément interdit dans une copie publique |

Outils : `poppler-utils`, `qpdf`, `tesseract` avec les langues `fra`, `eng`, `deu` et `nor`, et Docker. Première fois : `docker pull` de l'image citée dans `scripts/documents/pdf-check.mjs` ; elle tourne ensuite sans réseau.

**Limite :** un mot de moins de trois lettres, une écriture manuscrite ou un visage n'est pas reconnu. Le `PASS` ne remplace pas la relecture page par page.

## Réceptions en attente d'un accès SSH à TrueNAS

État du 24/12 : tunnel SSH fermé. Ces étapes ne bloquent pas le reste du chantier. Le propriétaire ouvre la connexion avec `ssht` ; ne rien lancer de réel avant les trois premières lignes. Garder les sorties hors de Git, noter ici la date et le verdict seulement.

| Tâche | Commande, depuis la Workstation | Résultat attendu |
| --- | --- | --- |
| 1.1 Docling | `ssh -o BatchMode=yes truenas 'cd /mnt/cpool/compose/nabla-compose && python3 scripts/truenas/diagnose-docling-readiness.py --check'` | `status` = `READY_ONLY`, code 0 |
| 1.1 OpenRAG | `ssh -o BatchMode=yes truenas 'cd /mnt/cpool/compose/nabla-compose && bash scripts/truenas/diagnose-openrag-startup.sh --check'` | Aucune ligne `BLOCKED`, code 0 |
| 1.1 Dépendances | `ssh -o BatchMode=yes truenas 'cd /mnt/cpool/compose/nabla-compose && bash scripts/truenas/diagnose-openrag-dependencies.sh --check'` | Code 0 |
| 4.1 Emplacement | `ssh -o BatchMode=yes truenas 'zfs get -H -o value mountpoint,mounted cpool/bababou'` | `/mnt/cpool/bababou` puis `yes` ; sinon adapter l'étape 1 |
| 4.1 Instantané | `ssh -o BatchMode=yes truenas 'sudo zfs snapshot cpool/bababou@v0-20261224 && zfs list -t snapshot cpool/bababou'` | L'instantané `@v0-20261224` est listé |

Ensuite seulement : étape 1 de ce guide, puis `just documents register --sources`. Pour 1.4 et 1.5 (ingestion, recherche, suppression et filtres d'OpenRAG), relever d'abord les routes de la version déployée, comme le demande le [diagnostic OpenRAG](https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/runbooks/openrag-babou-ingestion-diagnostics.md) : aucune commande n'est supposée ici.

**Déjà reçu sans SSH, le 24/12 :** Docling Serve 1.43.0 (docling 2.159.0) répond sur le réseau local. Les quatre documents fictifs sont convertis (`just documents smoke`) et `smoke-docling-synthetic-pdf.py --apply` de nabla-compose passe. Une autre version de Docling demande une nouvelle recette.

## Contrôle automatique des traces privées

`npm run privacy:check` bloque, dans tout fichier suivi par Git, une vraie référence `SRC-…`, un champ du registre ou le chemin d'un fichier source. Dans le site et son build, tout chemin privé est refusé. Un fichier privé ajouté de force est signalé sans son nom. Le contenu des PDF n'est pas lu ici : utiliser l'étape 7. Celui des images seules n'est pas contrôlé.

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
| Repérage | Détecteurs du dépôt et relecture | [Presidio](https://github.com/microsoft/presidio) essayé, non retenu : voir ci-dessous |
| Caviardage d'un PDF | [Stirling-PDF](https://docs.stirlingpdf.com/Tools/Guides/Redact/), déjà dans le homelab, avec sortie en image | Contrôle du texte et des métadonnées obligatoire |
| Alternative scriptée | [PyMuPDF](https://pymupdf.readthedocs.io/en/latest/classes/page/redaction.html) | Licence AGPL |
| Nettoyage | ExifTool puis `qpdf` | [ExifTool seul est réversible](https://exiftool.org/TagNames/PDF.html) |
| Contrôle du format | [veraPDF](https://github.com/veraPDF/veraPDF-library) | Ne juge pas le contenu |
| Classement privé | Paperless-ngx, facultatif | Voir ci-dessous |

Un rectangle noir ne supprime pas le texte dessous ([guide NSA](https://www.ca7.uscourts.gov/assets/pdf/nsa-redact.pdf)).

**Presidio n'est pas retenu (essai du 24/12).** Sur 64 valeurs fictives en quatre langues, la version 2.2.366 avec les grands modèles spaCy en oublie 15 :

| Oublis / total | fr | en | de | no |
| --- | --- | --- | --- | --- |
| Adresse complète | 1/1 | 1/1 | 1/1 | 1/1 |
| Numéro de dossier | 1/1 | 1/1 | 1/1 | 1/1 |
| Date | 1/2 | 0/2 | 1/2 | 1/2 |
| Prénom de l'enfant | 1/2 | 0/2 | 0/2 | 0/2 |
| Nom complet | 0/4 | 0/4 | 0/4 | 1/4 |
| École | 1/1 | 0/1 | 1/1 | 0/1 |

Lieu, téléphone, courriel, IBAN et initiales : aucun oubli. L'échantillon est petit et les fausses alertes ne sont pas mesurées. Presidio essaie aussi de télécharger une liste publique de domaines pendant l'analyse : couper le réseau avant tout usage réel. Il pourrait aider une relecture, jamais la remplacer. Pour refaire la mesure (2,5 Go à télécharger) : `uv run --script scripts/documents/presidio-trial.py --details`.

**Paperless-ngx** peut servir de classeur privé pour les sources, avec un propriétaire défini et sans lien de partage. Il ne remplace ni le registre ni le contrôle avant publication. **Paperless-AI** reste à l'arrêt pour ce lot : il peut écrire des titres contenant un nom et appeler un modèle externe selon sa configuration.

## Formats et standards

- **PDF public** : PDF/A-2u, ou 2b pour un scan. Éviter PDF/A-3, qui [accepte des pièces jointes](https://www.loc.gov/preservation/digital/formats/fdd/fdd000318.shtml).
- **Page web d'abord** : l'accessibilité d'un PDF/A n'est pas garantie.
- **Métadonnées** : correspondance avec [Dublin Core](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/) — `publicRef` = `identifier`, `title`, `documentType` = `type`, `lang` = `language`, `documentDate` = `date`.
- **Décisions de justice** : citer l'[ECLI](https://e-justice.europa.eu/topics/legislation-and-case-law/european-case-law-identifier-ecli_en) s'il existe, ne jamais en inventer.
- Un document pseudonymisé reste une donnée personnelle ([CNIL](https://www.cnil.fr/fr/technologies/lanonymisation-de-donnees-personnelles)). Faire valider par un avocat la publication d'un acte de procédure ou d'un document concernant l'enfant.
