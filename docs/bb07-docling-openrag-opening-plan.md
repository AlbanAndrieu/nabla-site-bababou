# BB-07 — plan d'ouverture de l'accès privé Docling/OpenRAG

**Statut au 19/12/2026 : PRÉPARATION, NON ACTIVÉ.** Demandé par le propriétaire (« prépare l'ouverture »). Rien n'est exposé : l'ouverture WAN, la création du compte Cloudflare et toute règle d'accès restent des décisions du propriétaire. Complète [l'accès documentaire commun](sitewide-document-access.md) et [l'accès privé homelab](homelab-private-access.md).

## Cible

```text
visiteur autorisé ──HTTPS──> Cloudflare Access (IdP + MFA, politique par groupe)
                                  │ JWT signé (Cf-Access-Jwt-Assertion)
                                  ▼
                     tunnel cloudflared (sortant, sans port ouvert)
                                  ▼
               passerelle documents (vérifie JWT + ACL par pièce)
                                  ▼
                         Docling / OpenRAG (LAN uniquement)
```

Le site public ne change pas : les liens « Demander l'accès » (`SITE-DOC-*`) restent le parcours par défaut.

## Préalables (propriétaire)

1. Liste des personnes et groupes autorisés (famille, avocats, autorités), et des pièces par groupe : aucune pièce n'est ouverte par défaut.
2. Compte et zone Cloudflare, IdP (e-mail OTP ou fournisseur existant) avec MFA obligatoire.
3. Décision d'exposition : sous-domaine dédié, jamais le domaine public du site.

## Contrôles à coder avant ouverture

| Contrôle | Preuve attendue |
| --- | --- |
| Vérification du JWT Access (signature JWKS, `aud`, `exp`) côté passerelle | Test : jeton absent → 401, expiré ou mauvais `aud` → 401 |
| ACL par pièce (identité → liste de pièces) | Test : identité valide sans droit → 403, sans révéler l'existence de la pièce |
| Non-cache public | `Cache-Control: private, no-store` et `X-Robots-Tag: noindex` sur toute réponse |
| Révocation | Retrait d'un utilisateur de la politique → refus à la session suivante (durée de session courte) |
| Journalisation | Accès par identité et pièce, sans contenu du document |
| Aucune donnée vers un modèle externe, sauf GPT-4.1 pour les invités | Docling/OpenRAG restent sur le LAN ; seule exception, autorisée le 23/12 : les pièces choisies pour un invité, par LiteLLM |

## Ordre proposé

1. IaC Cloudflare Access en Draft (dépôt Compose), sans apply.
2. Passerelle et tests négatifs 401/403 hors ligne.
3. Recette sur une seule pièce non sensible, avec un compte de test.
4. GO du propriétaire, puis ouverture groupe par groupe.

Statuts : CODED/TESTED/DEPLOYED/ACCEPTED = **NOT_RUN** pour l'instant.

## Accès invités à échéance — demande du 23/12

Personnes encore inconnues (avocat, expert) : registre Git sans identité, date de fin obligatoire (90 jours au plus), approbation de chaque session, équipe LiteLLM GPT-4.1 plafonnée. Code, tâches et blocages : [add-expiring-guest-access](https://github.com/AlbanAndrieu/nabla-compose/blob/master/openspec/changes/add-expiring-guest-access/design.md) dans nabla-compose. Toutes les applications restent fermées.

**Décidé le 23/12 par le propriétaire :** envoi des pièces à GPT-4.1 autorisé pour les accès invités, plafonds de 5 USD par personne et 20 USD par équipe sur 30 jours. L'interdiction demeure pour tout autre modèle externe. Reste à choisir les pièces par personne ; aucune n'est ouverte par défaut.

## Réception préparée le 23/12

[Matrice synthétique Workstation](recettes/bb07-acces-prive.md) : tests JWT/ACL,
révocation, non-cache et rollback, non exécutés sans passerelle d’infrastructure.
Les 11 contrats existants du client public sont PASS ; ils ne prouvent aucun
accès privé. Propriétaire pour WAN/compte, mainteneur nabla-compose pour passerelle.
