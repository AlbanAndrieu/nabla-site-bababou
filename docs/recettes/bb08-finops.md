# BB-08 — Budget Vercel en lecture seule

## Item

Recevoir les mesures actuelles et les transitions de seuils, sans achat,
sans changement de forfait et sans créer un ordonnanceur concurrent.

## Préconditions

Workstation du propriétaire authentifiée Vercel, CLI approuvé existant.
Export privé de 30 jours, périmètre équipe et projet identifiés. La devbox ne
possède ni accès de facturation ni jeton Vercel ; aucune donnée déduite.

## Commandes

Depuis le clone reçu :

```sh
git rev-parse HEAD
node --test unit-tests/vercelUsageBudget.test.mjs
# Ajuster la fenêtre civile de 30 jours à la date de réception.
vercel usage --scope albanandrieus-projects \
  --since 2026-11-23 --until 2026-12-22 --json \
  | node scripts/finops/vercel-usage-budget.mjs --stdin --as-of "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
```

Relire le reçu de la tâche existante `bababou-finops-bb04-weekly` ; aucune
création ou modification de scheduler. Garder exports bruts et reçu hors Git.

## Critères d'acceptation

- Fenêtre datée, fraîcheur < 48 h et unités CPU explicites, sans assimiler coûts et CPU.
- Périmètre équipe distinct de Bababou ; mémoire, invocations et coûts documentés.
- Seuils 50/75/90 % testés hors ligne et livraison réelle d'alerte prouvée séparément.
- En cas d'export absent/périmé, NOT_MEASURED/STALE_USAGE ; jamais faux budget vert.
- Quantité, somme et pourcentage doivent rester finis ; tout débordement produit
  NOT_MEASURED et un code de sortie 2, jamais une alerte CRITICAL sans mesure.
- Hobby inchangé, aucun achat, aucun réglage WAF modifié.

## Reçu

NOT_RUN : export Vercel et livraison réelle d'alertes non accessibles depuis
cette devbox. Responsable : propriétaire Workstation à la prochaine exécution
hebdomadaire autorisée. Tests du parseur PASS dans cette passe, pas une mesure
actuelle. Reçu attendu : date, fenêtre, unités, périmètre, état calculé et preuve
de livraison expurgée ; aucune nouvelle automatisation.
