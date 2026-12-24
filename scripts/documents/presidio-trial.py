#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "presidio-analyzer==2.2.366",
#   "fr-core-news-lg @ https://github.com/explosion/spacy-models/releases/download/fr_core_news_lg-3.8.0/fr_core_news_lg-3.8.0-py3-none-any.whl",
#   "en-core-web-lg @ https://github.com/explosion/spacy-models/releases/download/en_core_web_lg-3.8.0/en_core_web_lg-3.8.0-py3-none-any.whl",
#   "de-core-news-lg @ https://github.com/explosion/spacy-models/releases/download/de_core_news_lg-3.8.0/de_core_news_lg-3.8.0-py3-none-any.whl",
#   "nb-core-news-lg @ https://github.com/explosion/spacy-models/releases/download/nb_core_news_lg-3.8.0/nb_core_news_lg-3.8.0-py3-none-any.whl",
# ]
# ///
"""BB-01 3.6 : mesure ce que Presidio oublie sur des textes entièrement fictifs.

N'ouvre aucun document et n'écrit rien. Le réseau est coupé avant l'analyse.
Usage : uv run --script scripts/documents/presidio-trial.py [--details]
"""

import re
import socket
import sys
from collections import defaultdict

# Chaque valeur à trouver est balisée [[TYPE:valeur]]. Personnes et lieux inventés ;
# téléphones pris dans les plages réservées à la fiction quand elles existent.
CORPUS = {
    "fr": """Madame [[NOM:Clémence Vaubrun]] a écrit à Maître [[NOM:Théodore Quillard]] le [[DATE:14 mars 2019]].
L'enfant, [[PRENOM:Maëlys]], est née le [[DATE:03/09/2016]] à [[LIEU:Montfleury]].
[[PRENOM:Maëlys]] est scolarisée à l'[[ECOLE:école des Tilleuls]].
Elle habite [[ADRESSE:12 rue des Glycines, 99999 Montfleury]].
Téléphone : [[TELEPHONE:06 39 98 12 34]], courriel [[COURRIEL:c.vaubrun@example.org]].
Compte [[IBAN:FR14 2004 1010 0505 0001 3M02 606]].
Dossier n° [[DOSSIER:RG 19/04567]], signé [[INITIALES:C. V.]]
[[NOM:VAUBRUN Clémence]], demanderesse, contre [[NOM:QUILLARD Théodore]].""",
    "en": """Mrs [[NOM:Harriet Penhallow]] wrote to Mr [[NOM:Edmund Tresco]] on [[DATE:14 March 2019]].
The child, [[PRENOM:Isolde]], was born on [[DATE:03/09/2016]] in [[LIEU:Westerbrook]].
[[PRENOM:Isolde]] attends [[ECOLE:Willow Lane Primary School]].
She lives at [[ADRESSE:12 Wisteria Road, Westerbrook ZZ99 9ZZ]].
Phone: [[TELEPHONE:07700 900123]], email [[COURRIEL:h.penhallow@example.org]].
Account [[IBAN:GB82 WEST 1234 5698 7654 32]].
Case no. [[DOSSIER:FD19P04567]], signed [[INITIALES:H. P.]]
[[NOM:PENHALLOW Harriet]], applicant, against [[NOM:TRESCO Edmund]].""",
    "de": """Frau [[NOM:Annegret Holtmoor]] schrieb am [[DATE:14. März 2019]] an Herrn [[NOM:Ruprecht Seidenfaden]].
Das Kind [[PRENOM:Liebgard]] wurde am [[DATE:03.09.2016]] in [[LIEU:Buchenfels]] geboren.
[[PRENOM:Liebgard]] besucht die [[ECOLE:Grundschule am Lindenhof]].
Sie wohnt [[ADRESSE:Fliederweg 12, 99999 Buchenfels]].
Telefon: [[TELEPHONE:030 23125 123]], E-Mail [[COURRIEL:a.holtmoor@example.org]].
Konto [[IBAN:DE89 3704 0044 0532 0130 00]].
Aktenzeichen [[DOSSIER:4 F 567/19]], gezeichnet [[INITIALES:A. H.]]
[[NOM:HOLTMOOR Annegret]], Antragstellerin, gegen [[NOM:SEIDENFADEN Ruprecht]].""",
    "nb": """Fru [[NOM:Solfrid Granheim]] skrev til herr [[NOM:Torbjørn Askevold]] den [[DATE:14. mars 2019]].
Barnet [[PRENOM:Eldbjørg]] ble født [[DATE:03.09.2016]] i [[LIEU:Bjørkedalen]].
[[PRENOM:Eldbjørg]] går på [[ECOLE:Lindeåsen skole]].
Hun bor i [[ADRESSE:Syrinveien 12, 9999 Bjørkedalen]].
Telefon: [[TELEPHONE:+47 406 12 345]], e-post [[COURRIEL:s.granheim@example.org]].
Konto [[IBAN:NO93 8601 1117 947]].
Saksnummer [[DOSSIER:19-045678TVI-AAAA]], signert [[INITIALES:S. G.]]
[[NOM:GRANHEIM Solfrid]], saksøker, mot [[NOM:ASKEVOLD Torbjørn]].""",
}
MODELS = {
    "fr": "fr_core_news_lg",
    "en": "en_core_web_lg",
    "de": "de_core_news_lg",
    "nb": "nb_core_news_lg",
}
MARK = re.compile(r"\[\[([A-Z]+):([^\]]+)\]\]")


def parse(marked):
    """Retire les balises et rend le texte avec la position de chaque valeur."""
    text, spans, last = "", [], 0
    for match in MARK.finditer(marked):
        text += marked[last : match.start()]
        spans.append((match[1], len(text), len(text) + len(match[2])))
        text += match[2]
        last = match.end()
    return text + marked[last:], spans


def missed(text, start, end, found):
    """Une valeur est trouvée si toutes ses lettres et chiffres sont couverts."""
    covered = set()
    for result in found:
        covered.update(range(result.start, result.end))
    return any(text[i].isalnum() and i not in covered for i in range(start, end))


def cut_network():
    def refuse(*_args, **_kwargs):
        raise OSError("réseau coupé pour l'essai")

    socket.socket.connect = refuse
    socket.getaddrinfo = refuse


def build_analyzer():
    from presidio_analyzer import AnalyzerEngine, RecognizerRegistry
    from presidio_analyzer.nlp_engine import NlpEngineProvider
    from presidio_analyzer.predefined_recognizers import PhoneRecognizer

    engine = NlpEngineProvider(
        nlp_configuration={
            "nlp_engine_name": "spacy",
            "models": [
                {"lang_code": lang, "model_name": name} for lang, name in MODELS.items()
            ],
            "ner_model_configuration": {
                "model_to_presidio_entity_mapping": {
                    "PER": "PERSON",
                    "PERSON": "PERSON",
                    "LOC": "LOCATION",
                    "GPE": "LOCATION",
                    "GPE_LOC": "LOCATION",
                    "GPE_ORG": "LOCATION",
                    "FAC": "LOCATION",
                    "ORG": "ORGANIZATION",
                    "DATE": "DATE_TIME",
                },
                # Une école compte ici comme une donnée à repérer.
                "labels_to_ignore": [],
            },
        },
    ).create_engine()
    registry = RecognizerRegistry(supported_languages=list(MODELS))
    registry.load_predefined_recognizers(languages=list(MODELS), nlp_engine=engine)
    for lang in MODELS:
        registry.add_recognizer(
            PhoneRecognizer(
                supported_language=lang,
                supported_regions=("FR", "GB", "DE", "NO"),
            ),
        )
    return AnalyzerEngine(
        nlp_engine=engine,
        registry=registry,
        supported_languages=list(MODELS),
    )


def main():
    analyzer = build_analyzer()
    cut_network()
    totals = defaultdict(lambda: defaultdict(lambda: [0, 0]))
    for lang, marked in CORPUS.items():
        text, spans = parse(marked)
        found = analyzer.analyze(text=text, language=lang)
        for kind, start, end in spans:
            miss = missed(text, start, end, found)
            totals[kind][lang][0] += miss
            totals[kind][lang][1] += 1
            if miss and "--details" in sys.argv:
                print(f"oubli {lang} {kind}: {text[start:end]}")
    print("Valeurs oubliées / total")
    print("type".ljust(12) + "".join(lang.rjust(7) for lang in CORPUS))
    for kind, by_lang in totals.items():
        cells = "".join(
            f"{by_lang[lang][0]}/{by_lang[lang][1]}".rjust(7) for lang in CORPUS
        )
        print(kind.ljust(12) + cells)
    misses = sum(cell[0] for row in totals.values() for cell in row.values())
    count = sum(cell[1] for row in totals.values() for cell in row.values())
    print(f"TOTAL {misses}/{count}")


if __name__ == "__main__":
    main()
