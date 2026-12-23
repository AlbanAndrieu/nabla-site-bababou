/** BB-01 : propositions de motifs, brouillon public et export contrôlé pour le site. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsePrivacyPolicy, scanText } from "../privacy-gate.ts";
import {
  findIdentitySpans,
  PROTECTED_FATHER_IDENTITY_FINGERPRINTS,
  PROTECTED_MOTHER_IDENTITY_FINGERPRINTS,
} from "../privacy-identities.ts";
import {
  assertPublicProjection,
  assertQualification,
  datePrecision,
  isPublicRef,
  newPublicRef,
  publicFileName,
} from "./contracts.mjs";
import { removeMarkers } from "./docling.mjs";
import { findSource } from "./registry.mjs";
import { sha256 } from "./workspace.mjs";

const MOTIF_BY_CATEGORY = {
  "protected-child-identity": "mineur",
  "private-phone": "coordonnees-privees",
  "official-document-identifier": "identite",
  "official-document-artifact": "identite",
  "medical-or-psychological": "categorie-particuliere",
  "special-category-personal-data": "categorie-particuliere",
  "father-financial": "financier",
  "parent-identity": "identite",
};

/** Catégories trouvées, sans la valeur ni la ligne. */
export function scanDocument(repoRoot, text) {
  const policy = parsePrivacyPolicy(
    readFileSync(
      join(repoRoot, ".cursor/mem/privacy-address-phone.md"),
      "utf8",
    ),
  );
  const found = new Map(
    scanText(text, "public/ca/document.md", policy).map((finding) => [
      finding.category,
      finding.disposition,
    ]),
  );
  for (const fingerprints of [
    PROTECTED_FATHER_IDENTITY_FINGERPRINTS,
    PROTECTED_MOTHER_IDENTITY_FINGERPRINTS,
  ]) {
    if (findIdentitySpans(text, fingerprints).length) {
      found.set("parent-identity", "REWRITE");
    }
  }
  return [...found].map(([category, disposition]) => ({
    category,
    disposition,
  }));
}

/** Suggestion locale : l'étiquette reste `a-qualifier`. Aucun motif ne veut pas dire non sensible. */
export function proposeMotifs(repoRoot, workspace) {
  const registry = workspace.loadRegistry();
  const totals = {};
  for (const source of registry.sources) {
    if (source.pivot?.status !== "convertie") continue;
    const findings = scanDocument(
      repoRoot,
      workspace.read(source.pivot.markdown),
    );
    source.proposedMotifs = [
      ...new Set(
        findings.map(({ category }) => MOTIF_BY_CATEGORY[category] ?? "doute"),
      ),
    ].sort();
    for (const motif of source.proposedMotifs)
      totals[motif] = (totals[motif] ?? 0) + 1;
    if (source.proposedMotifs.length === 0)
      totals.aucun = (totals.aucun ?? 0) + 1;
  }
  workspace.saveRegistry(registry);
  return totals;
}

const draftPath = ({ publicRef, revision }) =>
  `brouillons/${publicRef}.v${String(revision).padStart(2, "0")}.md`;

/** Crée une version modifiable. La source de départ (v0) et les versions exportées ne changent pas. */
export function createDraft(workspace, sourceId, meta) {
  const registry = workspace.loadRegistry();
  const source = findSource(registry, sourceId);
  assertQualification(source);
  if (!["publier", "caviarder"].includes(source.decision)) {
    throw new Error("PUBLICATION_NOT_APPROVED");
  }
  if (source.pivot?.status !== "convertie") throw new Error("PIVOT_MISSING");
  const versions = source.publication?.versions ?? [];
  if (versions.length > 0 && versions.at(-1).status !== "exportee") {
    throw new Error("DRAFT_ALREADY_OPEN");
  }
  const version = {
    publicRef: source.publication?.publicRef ?? newPublicRef(),
    revision: versions.length + 1,
    title: meta.title,
    type: meta.type,
    lang: meta.lang,
    date: meta.date ?? null,
    status: "brouillon",
  };
  publicFileName({ ...version, extension: "json" });
  if (!version.title?.trim()) throw new Error("PROJECTION_TITLE_INVALID");
  const text = removeMarkers(workspace.read(source.pivot.markdown)).replace(
    /<!--.*?-->\n*/gs,
    "",
  );
  workspace.writeOnce(draftPath(version), text);
  source.publication = {
    publicRef: version.publicRef,
    versions: [...versions, version],
  };
  workspace.saveRegistry(registry);
  workspace.log({ event: "brouillon", sourceId, revision: version.revision });
  return version;
}

const plain = (value) =>
  value
    .replace(/\*\*|__/g, "")
    .replace(/\\([_*#|])/g, "$1")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .trim();
const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map(plain);

function parseBlock(block) {
  const lines = block.split("\n");
  if (lines.length >= 2 && lines.every((line) => line.trim().startsWith("|"))) {
    return {
      type: "table",
      header: cells(lines[0]),
      rows: lines.slice(2).map(cells),
    };
  }
  const item = /^\s*(?:[-*]|\d+[.)]) +/;
  if (lines.every((line) => item.test(line))) {
    return {
      type: "list",
      ordered: /^\s*\d/.test(lines[0]),
      items: lines.map((line) => plain(line.replace(item, ""))),
    };
  }
  if (lines.every((line) => line.startsWith(">"))) {
    return {
      type: "quote",
      text: plain(lines.map((l) => l.replace(/^> ?/, "")).join(" ")),
    };
  }
  const text = plain(lines.join(" "));
  return {
    type: /^\[████[^\]]*\]$/.test(text) ? "redaction" : "paragraph",
    text,
  };
}

export function markdownToSections(markdown) {
  const sections = [];
  const open = (level, heading) =>
    sections.push({
      id: `s${sections.length + 1}`,
      level,
      heading,
      blocks: [],
    });
  for (const block of markdown.trim().split(/\n{2,}/)) {
    const [first, ...rest] = block.split("\n");
    const heading = /^(#{1,6}) +(.+)$/.exec(first);
    if (heading) open(Math.max(2, heading[1].length), plain(heading[2]));
    const body = heading ? rest.join("\n") : block;
    if (!body.trim()) continue;
    if (sections.length === 0) open(2, null);
    sections.at(-1).blocks.push(parseBlock(body));
  }
  return sections;
}

/** Exporte une version relue ; refuse toute donnée protégée restante. */
export function exportDraft(repoRoot, workspace, publicRef, options = {}) {
  if (!isPublicRef(publicRef)) throw new Error("PUBLIC_REF_INVALID");
  const registry = workspace.loadRegistry();
  const source = registry.sources.find(
    (item) => item.publication?.publicRef === publicRef,
  );
  const version = source?.publication.versions.at(-1);
  if (version?.status !== "brouillon") throw new Error("DRAFT_NOT_FOUND");
  assertQualification(source);
  if (!["publier", "caviarder"].includes(source.decision)) {
    throw new Error("PUBLICATION_NOT_APPROVED");
  }
  const draft = workspace.read(draftPath(version));
  const projection = assertPublicProjection({
    schemaVersion: 1,
    publicRef,
    lang: version.lang,
    title: version.title,
    documentType: version.type,
    documentDate: version.date,
    datePrecision: datePrecision(version.date),
    rendition: source.decision === "caviarder" ? "caviardee" : "integrale",
    revision: version.revision,
    sections: markdownToSections(draft),
  });
  const findings = scanDocument(repoRoot, `${version.title}\n${draft}`);
  if (findings.some(({ disposition }) => disposition !== "REVIEW")) {
    throw new Error("PROTECTED_DATA_REMAINING");
  }
  if (findings.length > 0 && !options.reviewAccepted) {
    throw new Error("OWNER_REVIEW_REQUIRED");
  }
  const name = publicFileName({ ...version, extension: "json" });
  const content = `${JSON.stringify(projection, null, 2)}\n`;
  workspace.writeOnce(`exports/${name}`, content);
  Object.assign(version, {
    status: "exportee",
    file: name,
    sha256: sha256(content),
  });
  workspace.saveRegistry(registry);
  workspace.log({
    event: "exportee",
    role: "proprietaire",
    sourceId: source.sourceId,
    revision: version.revision,
    sha256: version.sha256,
    revueAcceptee: findings.length > 0,
  });
  return name;
}
