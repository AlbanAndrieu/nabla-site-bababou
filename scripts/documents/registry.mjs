/** BB-01 : correspondance privée entre source de départ (v0), copie servie et décision. */
import { readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import {
  documentLinkIdentity,
  publicDocumentLocator,
} from "../../public/document-access-links.mjs";
import { inventoryPublicDocuments } from "../security/public-document-inventory.mjs";
import { assertQualification, newSourceId } from "./contracts.mjs";
import { sha256 } from "./workspace.mjs";

/** Lit la sortie de `sha256sum` (format des manifestes BagIt). */
export function parseSourceManifest(content) {
  return content
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const match = /^([0-9a-f]{64}) [ *](.+)$/.exec(line);
      if (!match) throw new Error("SOURCE_MANIFEST_INVALID");
      return { sha256: match[1], path: match[2] };
    });
}

const nameKey = (path) => basename(path).normalize("NFC").toLowerCase();

function publicAlias(path) {
  const pathname = encodeURI(`/${path.slice("public/".length)}`);
  const identity = documentLinkIdentity(pathname, "https://bababou.com/");
  return identity ? publicDocumentLocator(identity) : null;
}

function matchSource(source, manifest) {
  if (!manifest) return;
  const hashes = new Set(source.copies.map((copy) => copy.sha256));
  const same = manifest.filter((entry) => hashes.has(entry.sha256));
  if (same.length > 0) {
    source.sourceMatch = "retrouvee";
    source.sourcePaths = same.map((entry) => entry.path);
    return;
  }
  const names = new Set(source.copies.map((copy) => nameKey(copy.path)));
  const candidates = manifest.filter((entry) => names.has(nameKey(entry.path)));
  source.sourceMatch = candidates.length > 0 ? "a-verifier" : "introuvable";
  source.sourcePaths = candidates.map((entry) => entry.path);
}

/** Enregistre les fichiers servis. Relancer ne crée aucun doublon et garde les décisions. */
export function registerDocuments(repoRoot, workspace, options = {}) {
  const registry = workspace.loadRegistry();
  const kept = new Set(options.keptPublic ?? []);
  const seen = new Set();
  for (const document of inventoryPublicDocuments(repoRoot).documents) {
    seen.add(document.path);
    const digest = sha256(readFileSync(join(repoRoot, document.path)));
    const copy = {
      path: document.path,
      sha256: digest,
      alias: publicAlias(document.path),
    };
    const samePath = registry.sources.find((source) =>
      source.copies.some((item) => item.path === copy.path),
    );
    const sameContent = registry.sources.find((source) =>
      source.copies.some((item) => item.sha256 === digest),
    );
    if (
      samePath?.copies.find((item) => item.path === copy.path).sha256 === digest
    ) {
      continue;
    }
    if (samePath) {
      // La copie servie a changé : l'ancienne décision ne vaut plus.
      samePath.copies = samePath.copies.filter(
        (item) => item.path !== copy.path,
      );
      samePath.copies.push(copy);
      Object.assign(samePath, {
        classification: "a-qualifier",
        motifs: [],
        decision: "en-attente",
        sourceMatch: "non-cherchee",
        sourcePaths: [],
        pivot: null,
      });
      workspace.log({ event: "copie-modifiee", sourceId: samePath.sourceId });
      continue;
    }
    if (sameContent) {
      sameContent.copies.push(copy);
      continue;
    }
    const source = {
      sourceId: newSourceId(),
      extension: extname(document.path).toLowerCase(),
      bytes: document.bytes,
      copies: [copy],
      sourceMatch: "non-cherchee",
      sourcePaths: [],
      keptPublic: kept.has(document.path),
      classification: "a-qualifier",
      motifs: [],
      decision: "en-attente",
      pivot: null,
      publication: null,
    };
    registry.sources.push(source);
    workspace.log({
      event: "enregistree",
      sourceId: source.sourceId,
      sha256: digest,
    });
  }
  for (const source of registry.sources) {
    source.stillPublic = source.copies.some((copy) => seen.has(copy.path));
    matchSource(source, options.sourceManifest);
  }
  workspace.saveRegistry(registry);
  return registry;
}

export function findSource(registry, sourceId) {
  const source = registry.sources.find((item) => item.sourceId === sourceId);
  if (!source) throw new Error("SOURCE_UNKNOWN");
  return source;
}

/** Décision du propriétaire pour un seul document. */
export function decide(workspace, sourceId, qualification) {
  const registry = workspace.loadRegistry();
  const source = findSource(registry, sourceId);
  const next = {
    classification: qualification.classification,
    motifs: [...new Set(qualification.motifs ?? [])],
    decision: qualification.decision ?? "en-attente",
  };
  assertQualification({ ...next, sourceMatch: source.sourceMatch });
  Object.assign(source, next);
  workspace.saveRegistry(registry);
  workspace.log({ event: "decision", role: "proprietaire", sourceId, ...next });
  return source;
}

/** Compteurs seulement : ni nom, ni chemin, ni identifiant. */
export function summarize(registry) {
  const count = (key) =>
    registry.sources.reduce((totals, source) => {
      const value = key(source);
      totals[value] = (totals[value] ?? 0) + 1;
      return totals;
    }, {});
  return {
    sources: registry.sources.length,
    copies: registry.sources.reduce((n, source) => n + source.copies.length, 0),
    gardesPublics: registry.sources.filter((source) => source.keptPublic)
      .length,
    sourceMatch: count((source) => source.sourceMatch),
    conversion: count((source) => source.pivot?.status ?? "a-faire"),
    classification: count((source) => source.classification),
    decision: count((source) => source.decision),
    sensiblesEncorePublics: registry.sources.filter(
      (source) => source.classification === "sensible" && source.stillPublic,
    ).length,
  };
}
