# Tâches — Réception du moteur commun et des optimisations

## 1. Résidus à réceptionner

- [ ] 1.1 [BB-10/PT-01] Réutiliser l'extension Bababou contrôlée et épinglée d'OpenClaw #93 ; vérifier octets et empreinte, exécution locale réelle avec just p0/Quality et refus privacy, cache SHA et reçus identiques. Ne retirer le CLI natif qu'après preuve de parité.
- [ ] 1.2 [BB-10] Conserver le plafond LiteLLM total autorisé et scoped ; recevoir comparaison de trois modèles seulement avec autorisation et plafonds réels, coûts/jetons, fiabilité et durées. Refactor uniquement sur hotspot mesuré ; pas d'archives ou de documents privés dans les clones.

## 2. Validation et clôture

- [ ] 2.1 Valider le changement `openspec validate complete-agent-parity --strict` avec CLI local épinglé, puis portes natives au SHA exact.
- [ ] 2.2 Conserver les reçus privés et mettre à jour le statut/owner dans la roadmap ; archiver seulement après recette indépendante et revue.
