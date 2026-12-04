# Archive — passes roadmap du 27 novembre au 2 décembre 2026

> Capture historique non normative : états et décisions **datés**. Les mentions « en cours » et « fusion à faire » dans la copie ci-dessous ont été dépassées par la fusion de #294 le 2 décembre. Pour l’état courant, consulter [docs/roadmap.md](../roadmap.md).

---

# État de la boucle roadmap — 27 novembre 2026

Branche : `fix/roadmap-pass2-20261130` (passe 2). Base : `master@0e409bc` (#288 à #291 fusionnées).

## Compteur

| Passe | Date | Résultat |
| --- | --- | --- |
| 3 | 01/12/2026 | SCA : 62 alertes Dependabot corrigées dans `Pipfile.lock` (Pillow 13, `sh` 2.4) ; le reste attend le propriétaire |
| 2 | 29/11/2026 | Confidentialité validée et outillée ; WAF `deny` tenté (refus forfait) ; `next dev` réparé (lien `app/public`), sitemap et ThemeBootstrap corrigés ; navigateurs dev et build 168/168 |
| 1 | 27/11/2026 | Gate CI débloquée (espace final, ESLint), 35 tests unitaires réparés, preuves CodeQL/Semgrep/Trivy relevées, BB-08 revérifié ; Playwright local 168/168 après correctifs boucle `/home-preview` et reflow WCAG 1.4.10 |

## Éléments par ID

| ID | État après passe 1 | Preuve / prochaine action |
| --- | --- | --- |
| BB-02 | CodeQL `PASS` ; DAST production `FAIL` sur `master` (nettoyage), correctif `TESTED` local ; WAF `deny` **BLOCKED** (`payment_required`, 29/11) | Run 45195552723 ; run DAST 46001696342 ; apply Compose H04 ciblé Bababou refusé par Vercel, production inchangée |
| BB-03 / BB-05 / BB-11 | `TESTED` local (build de production, 3 navigateurs, 168/168) ; Preview Vercel `NOT_RUN` | Smoke production 45274527699 `success` ; rejouer Playwright Preview sur le HEAD de #288 |
| BB-04 | `NO-GO` | Décision humaine |
| BB-08 | `BLOCKED` | CLI Hobby : pas de données de facturation sur 30 jours |
| BB-09 / BB-10 | axe/clavier/reflow `TESTED` local ; contrats unitaires réalignés | Recette visuelle impression/thèmes encore à faire |
| BB-01 / BB-06 / BB-07 | Inchangés | Arbitrages de publication et GO sécurité |

## Environnement workstation (constats)

- ~~`next dev` ne répond à aucune requête~~ : corrigé le 29/11 (lien `app/public` supprimé). Un seul serveur `next dev` par checkout : Next 16 refuse un second serveur (« Another next dev server is already running »).
- Navigateurs Playwright à réinstaller après montée de version : `npx playwright install chromium chromium-headless-shell firefox webkit`.

## Questions en attente (propriétaire)

1. **BB-08** : relever dans le tableau de bord Vercel Usage les heures Fluid Active CPU, la mémoire et les invocations sur 30 jours (aucune API Hobby disponible).
2. **BB-02** : GO donné le 29/11 pour `deny`, mais Vercel refuse l'OWASP Core Ruleset sur le forfait actuel (`payment_required`). Passer le projet en Pro + Priority Projects ou Enterprise dans le tableau de bord, puis relancer le plan ciblé `-var=enable_owasp_blocking=true -target=vercel_firewall_config.bababou` (Compose H04). Le plan complet modifierait aussi Site Alban (règle support non validée) : garder le ciblage.
3. **BB-04** : GO de bascule de la homepage React.
4. **BB-01** : classification et décision de publication des PDF/Office déjà publics.
5. **BB-05 / BB-11** : GO de redirection des archives HTML vers les routes React.
6. ~~**Confidentialité**~~ validée le 29/11 (exception limitée, voir SKILL). Historique : `npm run privacy:check:build` signale `protected-child-identity` (REWRITE) dans la copie React de l'accueil (`lib/homeAudienceCopy.mjs`, issue de #270, identique sur `master`). La règle n'autorise ce nom que sur l'index historique et le RSS : approuver explicitement les routes de revue `/home-preview` (allowlist revue) **ou** réécrire la copie. Bloque `just publish` sur tout HEAD.
7. ~~**SCA**~~ : les 62 alertes Dependabot venaient toutes de `Pipfile.lock` (Pillow 12.1.1, `sh` 1.14.3 figé par le méta-paquet `gitlint`). Corrigé en passe 3 (Pillow 13.0.0, `gitlint-core` + `sh` 2.4.0) ; fermeture à constater après fusion.
8. ~~**Fusion de #288**~~ : fusionnée (`9765767`). Fusion de la PR de passe 2 : à faire par le propriétaire, après CI verte.
9. **ZAP 90003** : l'avatar de `ContactHero` est une signature manuscrite servie par GitHub et préchargée (`loading="eager"`). L'héberger dans `public/assets/` (nouvelle copie de la signature dans le dépôt) ou accepter l'alerte ?
10. **ZAP 10099** : faux positif confirmé (texte « for parents in difficulty: »). L'acquitter en `IGNORE` dans `.zap/rules.tsv` ou le laisser en `WARN` ?
11. **Renommage `master-dast.yml`** : le collecteur DefectDojo de nabla-compose (`scripts/security/poll-defectdojo-gh-artifacts.py` l. 50, `scripts/security/report-github-controls.py` l. 26, tests `test_defectdojo_artifact_collector.py`) vise encore `production-dast.yml` pour Bababou. À mettre à jour dans Compose au moment de la fusion de cette PR.
