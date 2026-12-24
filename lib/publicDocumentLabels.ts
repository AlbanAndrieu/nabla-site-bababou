import type { AppLocale } from "@/i18n/routing";

type Labels = {
  type: string;
  date: string;
  unknownDate: string;
  language: string;
  version: string;
  reference: string;
  redactedNotice: string;
  redacted: string;
  table: string;
  types: Record<string, string>;
};

/** Libellés de l'interface d'un document public ; le contenu garde sa langue d'origine. */
export const publicDocumentLabels: Record<AppLocale, Labels> = {
  fr: {
    type: "Type",
    date: "Date",
    unknownDate: "Date inconnue",
    language: "Langue du document",
    version: "Version",
    reference: "Référence",
    redactedNotice:
      "Certains passages ont été supprimés pour protéger des personnes.",
    redacted: "Passage supprimé",
    table: "Tableau",
    types: {
      attestation: "Attestation",
      autre: "Autre document",
      convention: "Convention",
      courriel: "Courriel",
      courrier: "Courrier",
      decision: "Décision",
      image: "Image",
      licence: "Licence",
      memoire: "Mémoire",
      note: "Note",
      plainte: "Plainte",
      rapport: "Rapport",
      requete: "Requête",
    },
  },
  en: {
    type: "Type",
    date: "Date",
    unknownDate: "Unknown date",
    language: "Document language",
    version: "Version",
    reference: "Reference",
    redactedNotice: "Some passages have been removed to protect people.",
    redacted: "Passage removed",
    table: "Table",
    types: {
      attestation: "Statement",
      autre: "Other document",
      convention: "Convention",
      courriel: "Email",
      courrier: "Letter",
      decision: "Decision",
      image: "Image",
      licence: "Licence",
      memoire: "Written submission",
      note: "Note",
      plainte: "Complaint",
      rapport: "Report",
      requete: "Application",
    },
  },
  de: {
    type: "Art",
    date: "Datum",
    unknownDate: "Datum unbekannt",
    language: "Sprache des Dokuments",
    version: "Version",
    reference: "Referenz",
    redactedNotice: "Einige Passagen wurden zum Schutz von Personen entfernt.",
    redacted: "Passage entfernt",
    table: "Tabelle",
    types: {
      attestation: "Bescheinigung",
      autre: "Anderes Dokument",
      convention: "Übereinkommen",
      courriel: "E-Mail",
      courrier: "Brief",
      decision: "Entscheidung",
      image: "Bild",
      licence: "Lizenz",
      memoire: "Schriftsatz",
      note: "Notiz",
      plainte: "Strafanzeige",
      rapport: "Bericht",
      requete: "Antrag",
    },
  },
  no: {
    type: "Type",
    date: "Dato",
    unknownDate: "Ukjent dato",
    language: "Dokumentets språk",
    version: "Versjon",
    reference: "Referanse",
    redactedNotice: "Noen avsnitt er fjernet for å beskytte personer.",
    redacted: "Avsnitt fjernet",
    table: "Tabell",
    types: {
      attestation: "Bekreftelse",
      autre: "Annet dokument",
      convention: "Konvensjon",
      courriel: "E-post",
      courrier: "Brev",
      decision: "Avgjørelse",
      image: "Bilde",
      licence: "Lisens",
      memoire: "Prosesskriv",
      note: "Notat",
      plainte: "Anmeldelse",
      rapport: "Rapport",
      requete: "Begjæring",
    },
  },
};
