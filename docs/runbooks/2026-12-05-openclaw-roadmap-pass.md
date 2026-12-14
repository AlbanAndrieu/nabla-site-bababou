# Roadmap pass 2026-12-05

| item | classe | blocage | question ou commande de réception |
| --- | --- | --- | --- |
| BB-04 | DÉCISION | GO de bascule `/` distinct non accordé | Autoriser la bascule `/` vers l’accueil React après validation BB-01/02/03/08/09 ? |
| BB-08 | RUNTIME | Métriques FinOps Vercel non exportées | Workstation: exporter les 30 derniers jours (CPU, mémoire, invocations, coûts) via Vercel Usage/CLI et archiver la preuve datée |
| BB-02 (WAF) | RUNTIME | `payment_required` sur règles WAF deny/rate-limit | Workstation: vérifier l’éligibilité plan Garage avant tout `terraform apply` |
| CI master Semantic Release | DÉCISION | échec `Validate and bridge release tag history` sur `master` | Valider la PR de correction du bridge tags pour débloquer Semantic Release |
| P0 · CI master | RUNTIME | Part code livrée (PR #316) ; item clos le 13/12 : 2 Quality SUCCESS sur SHA distincts (#49130485953, #49142269683). Seul reste le suivi des prochains runs master | Workstation : `gh run list --branch master --workflow Quality --limit 3` doit rester SUCCESS après les prochains merges |
| DAST Production | RUNTIME | Artefact assaini `zap-production-safe-48972288265` non téléchargeable depuis la devbox (403 Forbidden sur le blob GitHub) ; persistance des 5 MEDIUM (CSP 10055×3, 10099×1, SRI 90003×1) non qualifiée | Workstation : `gh run download 48972288265 -n zap-production-safe-48972288265` puis qualifier les 5 MEDIUM (persistants ou corrigés) |
| Nuclei / SCA / Trivy | RUNTIME | Part code livrée (PR #307, #310) ; aucun run Security deep depuis ces merges, prochain passage planifié le lundi 14/12 (NOT_RUN, pas de scan manuel) | Workstation : `gh run list --workflow "Security deep" --limit 3` puis `gh run view <id> --log` ; attendre SUCCESS avec préflight et reçus de scan Nuclei/Trivy |
