# Claude Code — Bababou

`AGENTS.md` est canonique. Français pour les échanges, PR et comptes rendus.
`roadmap-local-first` et `quality-follow-up` conservent uniquement les
décisions de réparation. Les calculs et priorités passent par
`scripts/agent/pass_triage.py`.

## Exécution

- Depuis **la racine absolue du clone** : `python3 scripts/agent/pass_triage.py
  start --root "$PWD"`, puis `check`, puis `report` avec le même `--root`.
  La commande `check` gère elle-même les longs travaux et leurs relances.
- **Chaque message avant le compte rendu final appelle effectivement un
  outil.** Ne pas envoyer de message d'intention isolé.
- Corriger le code métier et revoir les changements ; `just quality-fix`
  seulement en cas de mutation déterministe, puis commit et preuve exact-SHA.
- Ne pas confondre clone Workstation, environnement isolé et API GitHub.
  Sans capacité observée : `NOT_RUN`. Respecter les statuts calculés par
  `report` ; ne pas choisir soi-même l'icône ou le silence.
- Garder la PR **Draft**, jamais de merge, publication, redirection ou
  modification de pièce familiale sans l'autorisation distincte requise.

Les détails de sécurité et d'accès privé restent dans `AGENTS.md` et
`.agents/skills/protect-family-privacy/SKILL.md`.
