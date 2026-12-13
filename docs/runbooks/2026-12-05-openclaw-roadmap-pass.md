# Roadmap pass 2026-12-05

| item | classe | blocage | question ou commande de réception |
| --- | --- | --- | --- |
| BB-04 | DÉCISION | GO de bascule `/` distinct non accordé | Autoriser la bascule `/` vers l’accueil React après validation BB-01/02/03/08/09 ? |
| BB-08 | RUNTIME | Métriques FinOps Vercel non exportées | Workstation: exporter les 30 derniers jours (CPU, mémoire, invocations, coûts) via Vercel Usage/CLI et archiver la preuve datée |
| BB-02 (WAF) | RUNTIME | `payment_required` sur règles WAF deny/rate-limit | Workstation: vérifier l’éligibilité plan Garage avant tout `terraform apply` |
| CI master Semantic Release | DÉCISION | échec `Validate and bridge release tag history` sur `master` | Valider la PR de correction du bridge tags pour débloquer Semantic Release |
| P0 · CI master | RUNTIME | Correctif de formatage fusionné (#316, `d4b976ff`) ; 1 CI `master` verte (#49130485953), il en faut 2 successives | Attendre le prochain run Quality `master` vert après un second merge, puis clore le P0 |
