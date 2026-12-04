# Boucle roadmap — état archivé du 27 novembre au 2 décembre 2026

**Historique figé.** Les trois passes de novembre et leurs questions de l’époque sont conservées intégralement dans [l’archive](../archive/roadmap-loop-through-2026-12-02.md). Ce fichier n’est **plus un backlog actif**.

## Résultat de clôture de la passe

- PR [#291](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/291) et [#294](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/294) **fusionnées** ; correctifs local Next, CSS/Node/npm, confidentialité approuvée pour les surfaces de revue et Preview exact-SHA intégrés.
- Sur `b386aa7e` (dernier HEAD de #294) : [Quality](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46954105163), [Playwright](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46955243328) et [ZAP Preview](https://github.com/AlbanAndrieu/nabla-site-bababou/actions/runs/46955401748) **PASS**.
- WAF `deny` : tentative antérieure refusée `payment_required`. BB-04 : bascule `/` toujours **NO-GO**. Aucune intervention sur les documents publics ni redirection effectuée dans cette réconciliation.

**Pour les priorités actuelles, ne pas reprendre les anciennes listes numérotées :** consulter [la roadmap](../roadmap.md), [les critères de sortie](../engineering-roadmap.md) et [la remédiation ZAP/WAF](../security-zap-waf-remediation.md).
