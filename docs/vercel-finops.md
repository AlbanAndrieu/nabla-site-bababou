# FinOps Vercel — Bababou (lecture seule)

**Procédure préparée le 9 novembre, recontrôlée le 4 décembre 2026.** Ce dépôt partage les quotas de l'équipe Vercel
`albanandrieus-projects` avec `nabla-site-alban`, `checklist` et
`nabla-site-apache`.

Le site public ne doit pas héberger un proxy de facturation, un token Vercel
ou une page de métriques internes. L'analyse s'effectue **hors du runtime
Next.js**, sans invoquer de fonction ni modifier les paramètres du projet.

## Contrôles disponibles

`scripts/finops/vercel-usage-budget.mjs` est une copie du contrôle maintenu
dans [Site Alban, PR #295](https://github.com/AlbanAndrieu/nabla-site-alban/pull/295).
Il exige une quantité **Fluid Active CPU**, son unité et une fenêtre d'environ
30 jours. Il ignore les montants facturés en dollars et ne somme pas deux fois
`breakdown` et `grandTotal`.

```bash
# Contrat déterministe, hors réseau :
node --test unit-tests/vercelUsageBudget.test.mjs

# Depuis une workstation authentifiée Vercel (CLI >= 69 : --since/--until/--json ;
# --from/--to/--format sont dépréciés). Lecture seule.
vercel usage --scope albanandrieus-projects \
  --since 2026-11-13 --until 2026-12-12 --json \
  | node scripts/finops/vercel-usage-budget.mjs --stdin

# Répartition par projet et série quotidienne (mêmes quotas d'équipe) :
vercel usage --scope albanandrieus-projects --since 2026-11-13 --until 2026-12-12 --group-by project --json
vercel usage --scope albanandrieus-projects --since 2026-11-13 --until 2026-12-12 --breakdown daily --json

# Le code --strict retourne non-zéro à partir de WATCH (50 %).
vercel usage --scope albanandrieus-projects --json \
  | node scripts/finops/vercel-usage-budget.mjs --stdin --strict

# Agent local (UTC) : impose une preuve fraîche (< 48 h), sans accès supplémentaire.
# STALE_USAGE retourne 2 même sans --strict ; export historique sans --as-of
# reste consultable hors ligne, mais ne vaut pas attestation de budget actuel.
vercel usage --scope albanandrieus-projects --json \
  | node scripts/finops/vercel-usage-budget.mjs --stdin --as-of "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
```

`--since` et `--until` délimitent des journées civiles du fuseau Pacific ;
éviter de confondre la période de facturation et la période de contrôle.
Le parseur rend **`WINDOW_UNVERIFIED`** si l'export ne prouve pas la
fenêtre requise ; **`NOT_MEASURED`** lorsque la quantité/unité est
absente ou inconnue. Une sortie JSON des **coûts** Vercel uniquement ne
permet pas de calculer le CPU.

Le **4 décembre 2026**, la lecture de Billing Charges sur la fenêtre
UTC du 04/11 au 04/12 a encore répondu **`404 costs_not_found`** pour
l'équipe Vercel. Le schéma des métriques Observability est accessible en
lecture, **mais ce schéma n'est pas une série de mesures**, et Query peut
nécessiter Observability Plus suivant l'offre. Aucun coût, CPU ou quota
numérique ne doit être inféré de ces réponses. Le précédent contrôle
Observability avait également retourné `404 not_found`. Dans ce cas utiliser
le [tableau de bord Usage](https://vercel.com/dashboard) pour relever les
heures CPU réelles, la mémoire provisionnée, les invocations et la ventilation
par projet. Les logs sans erreurs et la table SSG ne démontrent pas un gain
CPU quantifiable.

**Mesure du 13 décembre 2026 (équipe `albanandrieus-projects`, plan Hobby,
30 jours glissants du 13/11 au 12/12, jours civils Los Angeles).** Le CLI 69
rend un schéma `allowances` (quantités, jamais des montants) que le contrôle lit
désormais : Active CPU **3,33 h sur 4 h (83,3 %, INVESTIGATE)**, dont
`nabla-site-alban` 1,92 h, `nabla-site-bababou` 1,30 h, `checklist` 0,11 h,
`nabla-site-apache` 0. Autres quotas : requêtes CDN 404 701 / 1 M, invocations
92 020 / 1 M, Fast Origin Transfer 1,87 / 10 Go, Fast Data Transfer
6,35 / 100 Go, mémoire provisionnée 12,4 / 360 Go·h ; dépassement **bloqué** (pas
de facture). CPU moyen 0,113 h/j du 13/11 au 11/12, puis 0,054 h le 12/12
(#312 fusionné ce jour-là ; son déploiement n'est **pas** vérifié) : tendance à
remesurer à J+3, aucune causalité affirmée. Les exports bruts restent hors dépôt
(`~/w/nabla-ops/logs/`).

**Remesure du 17 décembre 2026 (J+4, lecture seule, fenêtre du 17/11 au 16/12).**
Active CPU **2,977 h sur 4 h (74,4 %, WATCH)**, repassé sous le seuil de 75 % :
`nabla-site-alban` 1,715 h, `nabla-site-bababou` 1,146 h, `checklist` 0,116 h,
`nabla-site-apache` 0. #312 (`2cade813`, fusionné le 12/12 à 12:03Z) a un
déploiement Production `success` à 12:04Z (API GitHub Deployments). CPU moyen par
projet, du 05 au 11/12 puis du 13 au 16/12 : bababou **0,0459 → 0,0001 h/j**,
alban 0,0594 → 0,0065 h/j, checklist 0,0043 → 0,0025 h/j. Le déploiement est
désormais vérifié et la baisse de bababou est nette, mais la **causalité n'est
pas isolée** : le trafic n'est pas mesuré et alban a baissé dans la même
période. La fenêtre étant glissante, le pourcentage continuera de baisser quand
les jours chargés de début décembre en sortiront ; les alertes 50/75/90 %
restent non prouvées. Contrôle : `vercel usage … --json | node
scripts/finops/vercel-usage-budget.mjs --stdin --as-of …` → `WATCH`,
`periodVerified: true`.

Documentation : https://vercel.com/docs/cli/usage,
https://vercel.com/docs/observability,
https://vercel.com/docs/query et
https://vercel.com/docs/functions/usage-and-pricing.

## Smoke HTTP public, faible impact

Le script `scripts/finops/vercel-public-smoke.mjs` reprend les garanties de
[Site Alban #297](https://github.com/AlbanAndrieu/nabla-site-alban/pull/297),
complétées par l'arrêt anticipé sur mitigation du
[Site Alban #324](https://github.com/AlbanAndrieu/nabla-site-alban/pull/324).
Il lance **au maximum 6 requêtes HEAD séquentielles** vers des pages
publiques de `www.bababou.com` si `--live` est explicitement fourni.
Le test partagé couvre également 5 pages publiques du Site Alban.

```bash
node --test unit-tests/vercelPublicSmoke.test.mjs
node scripts/finops/vercel-public-smoke.mjs --live --site bababou
```

La liste est fermée (`/`, `/nre`, variantes EN/DE/NO et
`/evidence-access`) et les API privées/Stripe/OpenRAG sont exclues.
Le script retourne `BLOCKED_PLATFORM` dès le premier HTTP 402 et
`BLOCKED_SECURITY` dès le premier HTTP 429 ou en-tête `x-vercel-mitigated`.
Dans ces cas, **une seule requête est émise si la première route est bloquée** :
les routes restantes ne sont pas relancées. Ce résultat est une **couverture bloquée**,
non un finding ZAP ni un test réussi. Le rapport ne publie aucune valeur de
l'en-tête de mitigation. `PASS` exige que toutes les routes aient répondu HTTP 2xx. Un cache `HIT` ou
`MISS` n'est **pas** une mesure Fluid Active CPU ; les données réelles
restent à lire dans Vercel Usage.

## Roadmap et confidentialité

- Le build de production après #264 a confirmé `/fr/success`,
  `/en/success`, `/de/success` et `/no/success` en **SSG**.
- La surveillance de `Proxy (Middleware)` et des autres fonctions
  dynamiques reste prioritaire pour éviter une nouvelle saturation.
- Les données de demande documentaire et les preuves privées ne passent
  **pas** dans l'analyseur FinOps ; ne jamais joindre un export complet
  à un ticket public ou à un rapport OpenClaw.
- [nabla-openclaw](https://github.com/AlbanAndrieu/nabla-openclaw) pourra
  lire un **résumé expurgé** généré manuellement par la même logique de
  budget. Aucune automatisation live n'est activée dans Bababou.

## Extension du 10 novembre 2026 — intégration OpenClaw

Le parseur `analyzeUsage(document, { asOf })` accepte désormais une date de référence pour les collecteurs automatiques : il retourne **`STALE_USAGE`** si la dernière date de l'export dépasse 48 h (ou se trouve trop loin dans le futur). Il conserve la lecture historique sans `asOf`, sans réinterpréter les coûts comme des CPU-heures. Test unitaire dédié ajouté ; exécution de la gate exacte à confirmer.

Le dépôt [nabla-openclaw](https://github.com/AlbanAndrieu/nabla-openclaw) prépare `scripts/finops/check-vercel-team.mjs` : collecte **uniquement sur lancement explicite** (`--live`) ou lecture de fichier (`--input`), sortie expurgée, sans secrets et sans tâche planifiée. Il ne faut pas ajouter de token Vercel, d'API FinOps ni de rapport de facturation brut sur une page publique. Le quota est partagé entre les **quatre projets** Vercel ; des pages publiques SSG ne suffisent pas à le mesurer.

## Audit des artefacts de build — reprise du Site Alban (14 novembre 2026)

Le script [`scripts/audit-vercel-runtime.mjs`](../scripts/audit-vercel-runtime.mjs) adapte l'audit SSG/ISR/fonctions [Site Alban #293](https://github.com/AlbanAndrieu/nabla-site-alban/pull/293) aux **quatre locales Bababou**. Contrairement à un inventaire recopié, il réutilise la liste et les règles de `scripts/verify-next-prerender.mjs`, déjà vérifiées par les tests SSG.

```bash
just vercel-runtime-test  # Contrats hors réseau
npm run build             # Produit un manifeste Next au SHA local
just vercel-runtime-audit # Lecture des artefacts seulement, aucun appel Vercel
```

L'audit retourne `NOT_RUN` sans build Next, `WARN` lorsque des routes ne sont pas SSG, que de l'ISR/fonction public est détecté ou que l'inventaire des fonctions `.vercel/output/functions` manque, et `FAIL` si une route API privée figure dans le manifeste de prérendu. Le mode `--strict` rend `WARN` bloquant. Le champ `cpuMeasured` reste toujours `false` : seuls les exports de facturation autorisés fournissent le CPU réel.
