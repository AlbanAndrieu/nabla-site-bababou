# Tâches — Ingestion, classification et traçabilité des documents sources (BB-01)

Les groupes 1 et 2 passent avant tout document réel. Le groupe 3 peut avancer hors ligne en parallèle.

## 1. Services fonctionnels (nabla-compose, poste ou TrueNAS)

- [ ] 1.1 Relever l'état réel, en lecture seule : `diagnose-docling-readiness.py --check`, `diagnose-openrag-startup.sh --check`, `diagnose-openrag-dependencies.sh --check` ; noter date, version d'image et verdict. Attend SSH TrueNAS : [commandes et résultats attendus](../../../docs/recettes/bb01-documents.md#réceptions-en-attente-dun-accès-ssh-à-truenas).
- [x] 1.2 Convertir le PDF synthétique (`smoke-docling-synthetic-pdf.py --apply`) sur la version réellement installée ; refaire avec un DOCX, un Markdown et un TXT synthétiques. Reçu le 24/12 sur le réseau local : Docling Serve 1.43.0, docling 2.159.0.
- [ ] 1.3 Trancher l'accès à Docling sur le réseau local (clé d'API, interface web, durée de conservation des résultats).
- [ ] 1.4 OpenRAG : ingérer un document synthétique, le retrouver, le supprimer par nom, vérifier zéro résultat. Seuls des embeddings locaux sont appelés.
- [ ] 1.5 Prouver le refus d'un filtre vide, d'un `*` et d'un nom hors liste par la passerelle.

## 2. Stockage et registre privés (nabla-compose)

- [ ] 2.1 Créer l'emplacement privé des pivots et du registre : droits minimaux, chiffrement, sauvegarde et restauration testée.
- [ ] 2.2 Écrire l'importeur OpenRAG des Markdown produits par `just documents convert` : `check` par défaut, `apply` explicite, reprise sans doublon, journaux sans nom ni contenu.
- [ ] 2.3 Mesurer sur le corpus synthétique la part de passages reliés à leur source ; corriger le découpage si elle est inférieure à 100 %.

## 3. Contrats du dépôt (hors ligne, données synthétiques)

- [x] 3.1 Écrire les contrats stricts : étiquette, décision, nommage et projection publique, avec tests négatifs.
- [x] 3.2 Étendre `public-document-inventory.mjs` aux `.md` et `.xcf` : 40 fichiers, sans imprimer de nom.
- [x] 3.3 Bloquer dans la porte de confidentialité tout `SRC-*`, chemin privé ou champ privé dans Git et dans le site construit. Preuve : `unit-tests/privateDocumentTrace.test.ts`, `npm run privacy:check` et `privacy:check:build`.
- [x] 3.4 Rendre une projection synthétique dans les quatre langues : texte échappé, tableaux et caviardage accessibles, impression. Preuve : `components/documents/PublicDocument.tsx` et `unit-tests/publicDocumentRender.test.ts` ; le 24/12, axe sans violation en 320 et 1 280 px, thèmes clair et sombre, et en-tête de tableau répété sur le PDF imprimé. Aucune page ne l'utilise encore.

- [x] 3.5 Écrire la chaîne `just documents` : registre, conversion Docling, propositions, décision, brouillon versionné et export contrôlé. Testée avec des données fictives et Docling Serve 1.43.0.
- [x] 3.6 Essayer Presidio en local sur des textes fictifs FR/EN/DE/NO ; mesurer les oublis avant tout usage. Fait le 24/12 : 15 oublis sur 64, non retenu. Preuve : `scripts/documents/presidio-trial.py` et [résultats](../../../docs/recettes/bb01-documents.md#outils-retenus).
- [x] 3.7 Écrire le contrôle d'un PDF public : texte, OCR du rendu, métadonnées, pièces jointes et veraPDF. Preuve : `unit-tests/documentPdfCheck.test.mjs` ; PDF/A-2b fictif accepté et PDF ordinaire refusé par veraPDF 1.30.4 le 24/12 ([mode d'emploi](../../../docs/recettes/bb01-documents.md#7-contrôler-un-pdf-avant-publication)).

- [ ] 3.8 Installer `qpdf`, Poppler et les quatre langues OCR dans Quality ; exiger la recette PDF synthétique sans SKIP. Réception : `just pdf-tests` et Quality au SHA exact (aucun document réel, veraPDF simulé dans les tests).

## 4. Tri, qualification et validation (propriétaire)

- [ ] 4.1 Figer `cpool/bababou` par un instantané, puis relier les 35 fichiers à leur version de départ avec `just documents register --sources`. Instantané : [commande de réception](../../../docs/recettes/bb01-documents.md#réceptions-en-attente-dun-accès-ssh-à-truenas).
- [ ] 4.2 Convertir les sources reliées, étiquette `a-qualifier`, une première seule, puis par petits lots.
- [ ] 4.3 Trier : doublons, versions, traductions et type de document.
- [ ] 4.4 Qualifier : proposition locale de motifs, relecture contre l'original, étiquette finale du propriétaire.
- [ ] 4.5 Valider la diffusion de chaque document : publier, caviarder, garder privé ou retirer.
- [x] 4.6 Garder publics les 5 fichiers techniques ou officiels (décision du 23/12).

## 5. Diffusion et clôture

- [ ] 5.1 Produire la copie publique des documents validés et vérifier qu'aucune donnée masquée n'est récupérable.
- [ ] 5.2 Appliquer les décisions dans des PR séparées, sur accord explicite ; pour un retrait, traiter liens, caches et anciennes URL.
- [ ] 5.3 Valider avec `openspec validate classify-source-documents --strict`, puis les portes natives au SHA exact.
- [ ] 5.4 Conserver les reçus privés hors de Git, mettre la roadmap à jour et archiver après réception revue.
