# Bababou — site hybride Next.js et pages historiques

Le site `bababou.com` utilise **Next.js App Router** et `next-intl` (FR/EN/DE/NO), tout en préservant les pages historiques de `public/`.

**État au 2 décembre 2026 :** les PR [#270](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/270), [#291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291) et [#294](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/294) sont **fusionnées**. Les pages React sont disponibles pour **revue** ; la publication de l’accueil `/` conserve sa version historique et sa procédure de GO/NO-GO.

| Surface React de revue | Français | English | Deutsch | Norsk |
| --- | --- | --- | --- | --- |
| Accueil familial | `/home-preview` | `/en/home-preview` | `/de/home-preview` | `/no/home-preview` |
| Parents et traducteurs | `/abduction` | `/en/abduction` | `/de/abduction` | `/no/abduction` |

`/fr/home-preview` redirige vers `/home-preview`. Ces routes de revue restent non indexables ; ne pas déduire d’une PR fusionnée un GO de bascule, de redirection des archives, d’exposition de pièces ou de modification du contenu juridique.
## Démarrer et valider

Les versions sont verrouillées par `mise.toml`, `mise.lock` et le lockfile npm. `justfile` est l'interface canonique ; `Makefile` reste pour compatibilité.

```bash
mise install
just install
just dev

# Validations, sur checkout complet et branche non protégée :
just offline-l1
just offline-contracts
just homepage-validation-list
just homepage-validation
just p0
just quality
```

Les contrats hors ligne ne remplacent ni le build, ni Playwright/axe, ni Betterleaks/SAST/SCA/ZAP. Ne déclencher aucun GitHub Actions simplement pour obtenir une preuve lorsque les crédits sont indisponibles ; ne pas contourner les gates. Les PR documentaires restent en Draft tant que les contrôles applicables ne sont pas prouvés. Les contrôles locaux ne remplacent pas la CI du SHA publié ; aucune fusion automatique.

## Documentation — une autorité par sujet

| Besoin | Document |
| --- | --- |
| **Décisions et priorités ouvertes** | [Roadmap générale](docs/roadmap.md) |
| Critères techniques, dépendances et vérifications | [Roadmap d’ingénierie](docs/engineering-roadmap.md) |
| Scripts, alias et commandes canoniques | [Répertoire de scripts](docs/script-ownership.md) |
| Parité fonctionnelle, catalogue des pages et écarts | [Parité Home / Abduction](docs/homepage-migration-parity.md) |
| Activation de `/`, conditions GO et rollback | [Procédure de bascule](docs/homepage-react-cutover.md) |
| Exploitation, CI et diagnostics non reconstruisibles | [Runbook opérationnel](docs/operations.md) |
| Publication, anonymisation et confidentialité | [Publication sûre](docs/publication-redaction.md) et [politique canonique](.agents/skills/protect-family-privacy/SKILL.md) |
| Couverture et preuves de sécurité | [Registre de sécurité](docs/security-audit-coverage-ledger.md) |
| Consignes agents, contributions | [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md), [CONTRIBUTING.md](CONTRIBUTING.md) |

Les anciennes PR, listes de commits et validations datées ne sont pas des instructions de reprise. Pour un état exact, lire le HEAD courant et la roadmap.
