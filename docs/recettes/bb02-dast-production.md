# BB-02 — réception du dernier DAST Production

## Item

BB-02, axe A prioritaire : distinguer un scan remplacé d’une régression et recevoir le rapport courant sans abaisser les contrôles de sécurité.

## Préconditions

- Responsable : mainteneur du dépôt depuis la Workstation, en lecture seule.
- Accès GitHub aux artefacts privés ; conserver les rapports dans un espace privé hors Git.
- Cible de cette réception : run `51343753274`, SHA `6d4ac71b4dc87829fb75b80fe97125aa893426d3`.
- Aucun nouveau scan, déploiement, changement CSP/WAF, import ni accès secret autorisé par cette fiche.

## Commandes

Depuis un clone Workstation, après création d’un répertoire privé hors Git :

```bash
gh run view 51343753274 --repo AlbanAndrieu/nabla-site-bababou --json conclusion,headSha,jobs,url
# Définir RECEIPT_DIR sur un répertoire privé hors Git avant téléchargement.
: "${RECEIPT_DIR:?répertoire privé requis}"
gh run download 51343753274 --repo AlbanAndrieu/nabla-site-bababou   --name zap-production-safe-51343753274 --dir "$RECEIPT_DIR"
```

Examiner localement le rapport assaini et consigner seulement les agrégats par sévérité et identifiants de règles, jamais les URL ou extraits sensibles. Vérifier séparément les reçus d’import canoniques existants, sans effectuer de nouvel import.

## Critères d'acceptation

- Le SHA et le run correspondent exactement à la cible ; un succès ancien n’est pas substitué.
- Le scan ZAP est SUCCESS et l’artefact est lisible ; le nombre actuel de constats est établi, sans recycler les cinq MEDIUM du 14/12.
- Les étapes de projection/import SKIPPED restent non reçues tant qu’un reçu indépendant n’existe pas.
- Aucun succès DAST ne vaut GO de publication, acceptation WAF ou absence de vulnérabilité.

## Reçu

21/12/2026, devbox : métadonnées GitHub lues. Run `50688548310` CANCELLED pendant ZAP ; run suivant `50688883961` SUCCESS sur `48838e4d`, artefact `zap-production-safe-50688883961` présent et non expiré. Projection/import canonique SKIPPED. Journaux détaillés non obtenus : réponse Forbidden du proxy sur le stockage de logs GitHub ; aucun contournement. Téléchargement/lecture du rapport courant : **NOT_RUN** depuis la devbox. Responsable Workstation : compléter ici la date, les agrégats et le reçu indépendant, puis mettre à jour BB-02.

22/12/2026, Workstation : run `50688883961` relu (SUCCESS, `48838e4d`), artefact `zap-production-safe-50688883961` téléchargé hors Git : **0 HIGH, 5 MEDIUM** — règles 10055 ×3, 10099 ×1, 90003 ×1 (agrégats seuls). Run suivant `51034972906` (22/12, même SHA) : mêmes agrégats. Import : la projection canonique `zap-project` ne retient que les HIGH, donc aucun constat ZAP importable ; Nuclei `50794543508` idem (aucun constat). Trivy réimporté dans DefectDojo (Test 3, marqueur `acknowledged`) après correction du mode 0600 et des noms produit/engagement. Les 5 MEDIUM restent ouverts : CSP appliquée mais 10055 persiste.


23/12/2026, devbox : run `51343100455` CANCELLED pendant ZAP ; run suivant `51343753274` SUCCESS sur `6d4ac71b`, scan et conservation privée SUCCESS, artefact `zap-production-safe-51343753274` présent et non expiré. Projection/import SKIPPED. `gh run view 51343100455 --log-failed` et `--log` ne renvoient aucun contenu : cause de l’annulation non prouvée. Rapport courant non téléchargé (**NOT_RUN**, lecture privée réservée à la Workstation) ; aucun nouveau décompte inféré de la réception du 22/12.

23/12/2026, session cloud : [Production DAST #51401791354](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/51401791354) SUCCESS sur `7f280138` (`master`, version 0.27.2). Statut public du commit : **0 HIGH, 5 MEDIUM, 3 LOW, 6 INFO**. Rapport détaillé non téléchargé : identité des règles avec les 5 MEDIUM du 22/12 **non vérifiée**. Projection/import SKIPPED.

27/12/2026, session cloud : artefact assaini `zap-production-safe-51401791354` toujours listé non expiré ; aucun accès au rapport brut, aucune lecture de son contenu dans cette session. Le lot autonome mutualise le validateur SARIF assaini du rendu et du comparateur, ajoute les comptes par identifiant/sévérité au résumé, conserve les doublons en agrégat et refuse les IDs non textuels. Recette sur fixtures uniquement ; les cinq MEDIUM restent à qualifier sur preuve privée.
