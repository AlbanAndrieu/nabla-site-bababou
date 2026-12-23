/** BB-01 : vocabulaires, identifiants, nommage et schéma public. Aucun accès réseau ou fichier. */
import { randomBytes, randomUUID } from "node:crypto";

export const CLASSIFICATIONS = ["a-qualifier", "sensible", "non-sensible"];
export const DECISIONS = [
  "en-attente",
  "publier",
  "caviarder",
  "garder-prive",
  "retirer",
];
export const MOTIFS = [
  "mineur",
  "identite",
  "coordonnees-privees",
  "categorie-particuliere",
  "financier",
  "procedure-risque",
  "tiers",
  "secret",
  "droits-auteur",
  "doute",
];
export const DOCUMENT_TYPES = [
  "attestation",
  "autre",
  "convention",
  "courriel",
  "courrier",
  "decision",
  "image",
  "licence",
  "memoire",
  "note",
  "plainte",
  "rapport",
  "requete",
];
export const LANGUAGES = ["fr", "en", "de", "no"];

const SOURCE_ID =
  /^SRC-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const PUBLIC_REF = /^DOC-[0-9a-f]{16}$/;
// Tout ce qui relierait une copie publique à sa source privée.
const PRIVATE_TRACE =
  /SRC-[0-9a-f]{8}|\/mnt\/|\.redaction-work|\.private-publication-source|\b[0-9a-f]{64}\b/i;

export const newSourceId = () => `SRC-${randomUUID()}`;
export const newPublicRef = () => `DOC-${randomBytes(8).toString("hex")}`;
export const isSourceId = (value) => SOURCE_ID.test(value ?? "");
export const isPublicRef = (value) => PUBLIC_REF.test(value ?? "");
export const hasPrivateTrace = (text) => PRIVATE_TRACE.test(text);

/** Précision d'une date ISO 8601 réduite ; null si inconnue ; erreur si invalide. */
export function datePrecision(value) {
  if (value === null) return "unknown";
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value ?? "");
  if (!match) throw new Error("DOCUMENT_DATE_INVALID");
  const [, year, month, day] = match;
  const date = new Date(`${year}-${month ?? "01"}-${day ?? "01"}T00:00:00Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, value.length) !== value
  ) {
    throw new Error("DOCUMENT_DATE_INVALID");
  }
  return day ? "day" : month ? "month" : "year";
}

const revisionLabel = (revision) => {
  if (!Number.isInteger(revision) || revision < 1 || revision > 99) {
    throw new Error("DOCUMENT_REVISION_INVALID");
  }
  return `v${String(revision).padStart(2, "0")}`;
};

const oneOf = (list, value, code) => {
  if (!list.includes(value)) throw new Error(code);
};

/** Nom public : <date>_<type>_<langue>_<doc-ref>_<révision>.<ext>. Jamais de nom de personne. */
export function publicFileName(meta) {
  datePrecision(meta.date);
  oneOf(DOCUMENT_TYPES, meta.type, "DOCUMENT_TYPE_INVALID");
  oneOf(LANGUAGES, meta.lang, "DOCUMENT_LANGUAGE_INVALID");
  oneOf(["json", "pdf", "html"], meta.extension, "DOCUMENT_EXTENSION_INVALID");
  if (!isPublicRef(meta.publicRef)) throw new Error("PUBLIC_REF_INVALID");
  return `${meta.date ?? "sans-date"}_${meta.type}_${meta.lang}_${meta.publicRef.toLowerCase()}_${revisionLabel(meta.revision)}.${meta.extension}`;
}

export function isPublicFileName(name) {
  const match =
    /^(sans-date|\d{4}(?:-\d{2}){0,2})_([a-z]+)_([a-z]{2})_doc-([0-9a-f]{16})_v(\d{2})\.([a-z]+)$/.exec(
      name ?? "",
    );
  if (!match) return false;
  try {
    return (
      publicFileName({
        date: match[1] === "sans-date" ? null : match[1],
        type: match[2],
        lang: match[3],
        publicRef: `DOC-${match[4]}`,
        revision: Number(match[5]),
        extension: match[6],
      }) === name
    );
  } catch {
    return false;
  }
}

/** Règles entre étiquette, motifs, décision et présence de la source. */
export function assertQualification(item) {
  oneOf(CLASSIFICATIONS, item.classification, "CLASSIFICATION_INVALID");
  oneOf(DECISIONS, item.decision, "DECISION_INVALID");
  for (const motif of item.motifs) oneOf(MOTIFS, motif, "MOTIF_INVALID");
  if (item.classification === "sensible" && item.motifs.length === 0) {
    throw new Error("SENSITIVE_WITHOUT_REASON");
  }
  if (item.classification === "non-sensible" && item.motifs.length > 0) {
    throw new Error("NON_SENSITIVE_WITH_REASON");
  }
  if (["publier", "caviarder"].includes(item.decision)) {
    if (item.classification === "a-qualifier") throw new Error("NOT_QUALIFIED");
    if (item.sourceMatch !== "retrouvee") throw new Error("SOURCE_NOT_FOUND");
  }
  if (item.decision === "publier" && item.classification === "sensible") {
    throw new Error("SENSITIVE_FULL_PUBLICATION");
  }
}

const exactKeys = (value, keys, code) => {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).sort().join() !== [...keys].sort().join()
  ) {
    throw new Error(code);
  }
};
const text = (value, code) => {
  if (typeof value !== "string" || !value.trim() || value.length > 20_000) {
    throw new Error(code);
  }
};
const strings = (value, code) => {
  if (!Array.isArray(value) || value.length === 0) throw new Error(code);
  for (const item of value) {
    if (typeof item !== "string") throw new Error(code);
  }
};

function assertBlock(block) {
  const code = "PROJECTION_BLOCK_INVALID";
  if (["paragraph", "quote", "redaction"].includes(block?.type)) {
    exactKeys(block, ["type", "text"], code);
    text(block.text, code);
  } else if (block?.type === "list") {
    exactKeys(block, ["type", "ordered", "items"], code);
    if (typeof block.ordered !== "boolean") throw new Error(code);
    strings(block.items, code);
  } else if (block?.type === "table") {
    exactKeys(block, ["type", "header", "rows"], code);
    strings(block.header, code);
    if (!Array.isArray(block.rows)) throw new Error(code);
    for (const row of block.rows) {
      strings(row, code);
      if (row.length !== block.header.length) throw new Error(code);
    }
  } else {
    throw new Error(code);
  }
}

/** Schéma strict de la copie destinée au site : toute clé inconnue est refusée. */
export function assertPublicProjection(value) {
  exactKeys(
    value,
    [
      "schemaVersion",
      "publicRef",
      "lang",
      "title",
      "documentType",
      "documentDate",
      "datePrecision",
      "rendition",
      "revision",
      "sections",
    ],
    "PROJECTION_KEYS_INVALID",
  );
  if (value.schemaVersion !== 1) throw new Error("PROJECTION_VERSION_INVALID");
  publicFileName({
    date: value.documentDate,
    type: value.documentType,
    lang: value.lang,
    publicRef: value.publicRef,
    revision: value.revision,
    extension: "json",
  });
  if (value.datePrecision !== datePrecision(value.documentDate)) {
    throw new Error("DATE_PRECISION_INVALID");
  }
  oneOf(["integrale", "caviardee"], value.rendition, "RENDITION_INVALID");
  text(value.title, "PROJECTION_TITLE_INVALID");
  if (!Array.isArray(value.sections) || value.sections.length === 0) {
    throw new Error("PROJECTION_EMPTY");
  }
  value.sections.forEach((section, index) => {
    const code = "PROJECTION_SECTION_INVALID";
    exactKeys(section, ["id", "level", "heading", "blocks"], code);
    if (section.id !== `s${index + 1}` || !Array.isArray(section.blocks)) {
      throw new Error(code);
    }
    if (![2, 3, 4, 5, 6].includes(section.level)) throw new Error(code);
    if (section.heading !== null) text(section.heading, code);
    section.blocks.forEach(assertBlock);
  });
  if (hasPrivateTrace(JSON.stringify(value))) {
    throw new Error("PROJECTION_PRIVATE_TRACE");
  }
  return value;
}
