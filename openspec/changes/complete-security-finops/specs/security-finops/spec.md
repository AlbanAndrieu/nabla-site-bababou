## ADDED Requirements

### Requirement: Réception CTEM et DAST

Le verdict SHALL rester non vérifié, jamais PASS. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Réception CTEM et DAST — contrôle négatif
- **WHEN** un scan est bloqué, incomplet ou SKIPPED
- **THEN** le verdict SHALL rester non vérifié, jamais PASS.

### Requirement: Cohérence des preuves ZAP expurgées

Les projections SARIF et triage SHALL partager la validation des alertes
sources et SHALL refuser toute sévérité malformée. Le résumé SHALL distinguer
les sévérités HIGH/MEDIUM, les variantes numériques et les décomptes
d'instances absents ; seules les statistiques autorisées SHALL rejoindre
l'artefact existant, jamais les traces HTTP.

#### Scenario: Une même variante à deux sévérités
- **WHEN** la même règle et variante apparaissent en MEDIUM et HIGH
- **THEN** les deux groupes SHALL rester distincts et cohérents avec le SARIF.

#### Scenario: Preuve incomplète ou malformée
- **WHEN** un décompte d'instances manque ou une sévérité est invalide
- **THEN** le résumé SHALL distinguer NOT_MEASURED d'un zéro mesuré et la projection SHALL échouer pour une sévérité invalide, sans exposer de détails privés.

#### Scenario: Statut Production DAST
- **WHEN** la preuve validée est indisponible
- **THEN** le statut de commit (lorsqu'il est publié) SHALL rester non réussi et les compteurs SHALL être signalés comme non mesurés. Les scans planifiés SHALL conserver leur gate d'import sans nouveau statut de commit.

### Requirement: Intégrité des entrées des scanners

Les CLI Nuclei et ZAP et le précontrôle HTTP SHALL partager une lecture
bornée vérifiant le descripteur ouvert et le décodage UTF-8 strict. Les
sorties SHALL conserver leurs limites et leurs schémas expurgés ; aucune
erreur brute, aucun chemin privé ni donnée HTTP SHALL être exporté.

#### Scenario: Source non sûre

- **WHEN** la source est un lien symbolique terminal, un fichier non régulier,
  trop volumineux ou contient des octets UTF-8 invalides
- **THEN** la CLI SHALL refuser l'entrée sans blocage, sans produire de résultat
  ni journal brut.

### Requirement: Validation des constats Nuclei

Nuclei SHALL refuser les sévérités inconnues, absentes ou non scalaires avant
de filtrer INFO/LOW ; les constats MEDIUM/HIGH/CRITICAL SHALL conserver des
identifiants littéraux et une cible HTTPS autorisée sans transmettre son chemin.

#### Scenario: Sévérité ambiguë ou identité malformée

- **WHEN** une sévérité Nuclei est absente, inconnue ou non textuelle, ou qu'un
  constat retenu contient un identifiant ou une cible non littérale
- **THEN** la projection SHALL échouer, jamais produire un faux rapport vide.

#### Scenario: Source valide

- **WHEN** un rapport conforme ne contient aucun constat retenu
- **THEN** la projection SHALL conserver le format vide valide, sans en déduire
  le succès ni la couverture du scan.

### Requirement: Audit des dépendances HTML épinglées

L'audit des deux documents historiques approuvés SHALL analyser les
ressources script/style selon le DOM HTML5 et résoudre les URL comme un
navigateur. Une ressource externe statique SHALL correspondre à un couple
URL/empreinte approuvé et CORS anonyme ; une exception dynamique SHALL
rester ouverte. L'audit SHALL vérifier la compatibilité des sources CSP
explicites sans changer la politique ou les contenus ; aucun PASS de
contenu distant ou de DAST SHALL être déduit de l'audit statique.

#### Scenario: HTML valide sous une forme non canonique

- **WHEN** une URL externe est écrite sans guillemets, avec des entités, sous forme relative au protocole ou dans un préchargement script/style
- **THEN** elle SHALL être classifiée selon son URL effective et toute ressource non approuvée SHALL faire échouer le contrôle.

#### Scenario: Empreinte ou source non approuvée

- **WHEN** un chemin CDN non répertorié, une empreinte modifiée ou malformée, une URL non HTTPS, une base externe ou un script SVG externe est rencontré
- **THEN** l'audit SHALL échouer sans journaliser les URL arbitraires ni le contenu source.

### Requirement: WAF sur Hobby

La recette SHALL distinguer filtrage et réponse applicative ; aucun bypass ni achat implicite. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: WAF sur Hobby — contrôle négatif
- **WHEN** un appel reçoit un challenge/429 ou requiert une fonctionnalité payante
- **THEN** la recette SHALL distinguer filtrage et réponse applicative ; aucun bypass ni achat implicite.

### Requirement: Usage et alertes Vercel

Le rapport SHALL répondre NOT_MEASURED avec provenance, jamais zéro ; le plan Hobby reste inchangé. La preuve SHALL identifier le SHA, le périmètre et le résultat attendu/observé sans données privées.

#### Scenario: Usage et alertes Vercel — contrôle négatif
- **WHEN** le plan ne donne pas une mesure ou un export
- **THEN** le rapport SHALL répondre NOT_MEASURED avec provenance, jamais zéro ; le plan Hobby reste inchangé.

#### Scenario: Quantité ou agrégat non représentable
- **WHEN** la conversion d’une quantité, la somme CPU ou son pourcentage déborde
- **THEN** le rapport SHALL répondre NOT_MEASURED sans mesure CPU, et le CLI SHALL sortir avec le code 2 ; aucune alerte de seuil valide ne SHALL être déduite.
- **Preuve hors ligne :** `unit-tests/vercelUsageBudget.test.mjs`, tests « refuse une quantité décimale dont la conversion déborde », « refuse un total ou un pourcentage non représentable » et « le CLI refuse le débordement sans publier de mesure null comme alerte valide ».
