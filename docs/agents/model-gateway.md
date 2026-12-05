# Routage LLM — configuration proposée, non déployée

L'unique table de modèles, raisonnement, budgets par modèle, priorité et
sources est déclarée dans `scripts/agent/pass_triage.py`. Obtenir
l'exemple de configuration LiteLLM **sans accès réseau** :

```bash
cd "$REPO_ROOT"
python3 scripts/agent/pass_triage.py gateway-example
```

La commande produit un **exemple**, pas une configuration activée.
Les limites par modèle doivent avoir **à la fois** `budget_limit` (USD)
et `time_period` (`1d` dans le POC). Une valeur numérique isolée dans
`model_max_budget` ne garantit pas l'application du plafond. Le
`budget_duration` de la clé ne remplace pas la fenêtre de chaque modèle.
Le budget total de clé est distinct de la somme des limites individuelles.
La période et les compteurs effectifs doivent être vérifiés via l'API
authentifiée du proxy.
Elle prévoit l'ordre Codex puis Claude puis GPT-4.1, le mode raisonnement
et l'effort medium pour Codex, ainsi que l'abandon des paramètres non pris
en charge par les modèles de repli. La passerelle doit posséder les vrais
identifiants de modèle, des clés fournisseurs distinctes et un budget de
clé virtuelle avec `max_budget`, `budget_duration` et plafonds
`model_max_budget` par modèle. Des budgets indiqués seulement en
commentaire ne sont **pas** appliqués.

- La passerelle LiteLLM doit valider réellement les `fallbacks` et les
  budgets de clé dans sa propre instance avant activation.
- Le runner doit lancer Codex avec effort moyen (`--thinking medium`
  seulement si **cette version de runner** accepte ce paramètre), et
  déclarer `reasoning: true` pour les modèles à raisonnement.
- Pour les autres modèles, activer `drop_params` et tester les échecs
  de paramètres avec le proxy installé. Aucun modèle n'est considéré
  disponible sur la base de cet exemple.
- Éviter les transferts de prompts contenant des données personnelles
  ou juridiques vers une destination de repli externe sans autorisation
  et classification préalables.

Docs techniques :
https://docs.litellm.ai/docs/router/learn/reliability
https://docs.litellm.ai/docs/proxy/per_model_budgets
https://docs.litellm.ai/docs/proxy/budgets

**Statut : CODED (exemple) / DEPLOYED : NOT_RUN / ACCEPTED : NOT_RUN.**
