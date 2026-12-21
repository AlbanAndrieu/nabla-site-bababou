# BB-02 — Réception DAST Production après annulation

## Item

BB-02, axe A prioritaire : distinguer un scan annulé d'une vulnérabilité ou
d'une panne actuelle. DAST signifie test de sécurité de l'application en
fonctionnement. Cette recette reste en lecture seule ; elle ne lance aucun scan.

## Préconditions

- Workstation autorisée à lire GitHub et ses artefacts, hors limitation du proxy
  devbox. Aucun secret de production n'est nécessaire.
- Conserver les preuves brutes en espace privé ; ne publier ni contenu HTTP,
  ni données personnelles, ni URL signée de téléchargement.
- Référence : run annulé `50688548310` sur
  `83c10fbb6e22fbd2effceae881c2ed44ed5fc2b8`, puis run réussi `50688883961`
  sur `48838e4dc66c3dbf9d4039745c1c0c6bd3f93d61`.

## Commandes

Depuis le clone Workstation, commandes sans déclenchement ni déploiement :

```bash
gh run view 50688548310 --json conclusion,headSha,jobs,url
gh run view 50688883961 --json conclusion,headSha,jobs,url
gh run list --workflow 'Production DAST' --limit 5 \
  --json databaseId,headSha,conclusion,createdAt
gh run list --workflow 'CI (Quality and Security)' --branch master --limit 2 \
  --json databaseId,headSha,conclusion
```

Dans un répertoire **privé hors dépôt**, télécharger l'artefact assaini :

```bash
gh run download 50688883961 --repo AlbanAndrieu/nabla-site-bababou \
  --name zap-production-safe-50688883961
```

Lire le SARIF localement, ne publier qu'un résumé agrégé avec le SHA et les
identifiants de règles. Comparer les cinq MEDIUM historiques sans supposer
qu'ils persistent ni qu'ils sont corrigés. Si l'artefact expire, attendre le
prochain scan planifié et relever son SHA exact ; ne pas relancer automatiquement.

## Critères d'acceptation

- Le run annulé reste `CANCELLED`, jamais PASS. L'exécution suivante constitue
  une preuve séparée sur son propre SHA.
- Préflight, scan et conservation du rapport du run suivant : `SUCCESS`.
- Vérifier le SHA associé au rapport avant toute comparaison ; ne pas assimiler
  le seul `headSha` du run à une vérification indépendante du contenu déployé.
- Compter les constats du rapport récent ; un artefact existant ne prouve pas
  son contenu ni l'absence de vulnérabilité.
- La projection et l'import H13 sont `SKIPPED` sur ce run : aucun ACK
  (accusé de réception) DefectDojo ni réimport ne peut en être déduit.
- Aucun changement de WAF, CSP, workflow, forfait, ni bascule de `/`.

## Reçu

21/12/2026, devbox : métadonnées GitHub lues ; run suivant `SUCCESS`, artefact
non expiré présent ; deux derniers jobs Quality `SUCCESS` sur SHA distincts.
Lecture des journaux et contenu SARIF **NOT_RUN** : accès blob refusé 403 par
le proxy (ne pas contourner). Réception indépendante du contenu déployé,
constats récents et import H13 **NOT_RUN**. Responsable : mainteneur sur
Workstation ; reprise à la lecture du dernier artefact disponible. Reporter
ici date, SHA, règles et résultats agrégés, sans pièce privée.
