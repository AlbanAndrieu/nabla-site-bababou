/** BB-01 : conversion par Docling Serve sur le réseau privé, jamais ailleurs. */
import { Blob } from "node:buffer";
import { readFileSync } from "node:fs";
import { isIPv4 } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { SENTINEL, syntheticDocuments } from "./fixtures.mjs";
import { findSource } from "./registry.mjs";
import { sha256 } from "./workspace.mjs";

const TYPES = new Map([
  [
    ".docx",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  [".pdf", "application/pdf"],
  [".md", "text/markdown"],
  [".txt", "text/plain"],
]);
const POLL_DELAY = 1_000;
const MAX_CONVERSION = 3_600_000;
const optionsFor = (ocr) => ({
  do_ocr: String(Boolean(ocr)),
  image_export_mode: "placeholder",
});
const RECEIPT = "docling-receipt.json";
const MARKER_SPACING = 500;

export function privateEndpoint(value) {
  const url = new URL(value);
  const host = url.hostname;
  const [a, b] = isIPv4(host) ? host.split(".").map(Number) : [];
  const allowed =
    ["localhost", "docling"].includes(host) ||
    host.endsWith(".int.albandrieu.com") ||
    [10, 127].includes(a) ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31);
  if (!allowed || !["http:", "https:"].includes(url.protocol) || url.username) {
    throw new Error("DOCLING_ENDPOINT_NOT_PRIVATE");
  }
  return url.origin;
}

async function request(url, init) {
  const response = await fetch(url, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(300_000),
  });
  if (!response.ok) throw new Error("DOCLING_HTTP_ERROR");
  return response.json();
}

async function versionOf(endpoint) {
  const versions = await request(`${endpoint}/version`);
  if (!versions["docling-serve"]) throw new Error("DOCLING_VERSION_UNKNOWN");
  return `serve ${versions["docling-serve"]} / docling ${versions.docling ?? "?"}`;
}

/** `name` est toujours un identifiant neutre : le nom d'origine ne quitte pas le registre. */
async function convertBytes(endpoint, name, extension, bytes, options) {
  const form = new globalThis.FormData();
  form.append(
    "files",
    new Blob([bytes], { type: TYPES.get(extension) }),
    `${name}${extension}`,
  );
  for (const format of ["json", "md"]) form.append("to_formats", format);
  for (const [key, value] of Object.entries(options)) form.append(key, value);
  // L'appel synchrone s'arrête à 120 s : un long PDF passe par une tâche suivie.
  const task = await request(`${endpoint}/v1/convert/file/async`, {
    method: "POST",
    body: form,
  });
  const id = task.task_id;
  if (!/^[\w-]{1,64}$/.test(id ?? "")) throw new Error("DOCLING_TASK_INVALID");
  const deadline = Date.now() + MAX_CONVERSION;
  let state = task.task_status;
  while (["pending", "started"].includes(state)) {
    if (Date.now() > deadline) throw new Error("CONVERSION_TIMEOUT");
    await delay(POLL_DELAY);
    state = (await request(`${endpoint}/v1/status/poll/${id}`)).task_status;
  }
  if (state !== "success") throw new Error("CONVERSION_NOT_SUCCESSFUL");
  const result = await request(`${endpoint}/v1/result/${id}`);
  const markdown = result.document?.md_content;
  const json = result.document?.json_content;
  if (result.status !== "success") throw new Error("CONVERSION_NOT_SUCCESSFUL");
  if (!json || !markdown?.replace(/<!--.*?-->/g, "").trim()) {
    throw new Error("CONVERSION_EMPTY");
  }
  return { markdown, json };
}

/** Recette fictive obligatoire : son reçu vaut pour une seule version de Docling. */
export async function smokeDocling(workspace, endpointValue) {
  const endpoint = privateEndpoint(endpointValue);
  const version = await versionOf(endpoint);
  for (const [extension, bytes] of syntheticDocuments()) {
    const { markdown } = await convertBytes(
      endpoint,
      "recette",
      extension,
      bytes,
      optionsFor(false),
    );
    if (!markdown.includes(SENTINEL)) throw new Error("SENTINEL_ABSENT");
  }
  workspace.writeJson(RECEIPT, {
    version,
    endpoint,
    at: new Date().toISOString(),
  });
  workspace.log({ event: "recette-docling", version });
  return version;
}

/** Ajoute des repères visibles : un en-tête YAML ou un commentaire serait perdu à l'indexation. */
export function addMarkers(markdown, sourceId, version) {
  const out = [];
  let count = 0;
  let distance = Infinity;
  let fenced = false;
  for (const block of markdown.trimEnd().split(/\n{2,}/)) {
    if (!block.trim()) continue;
    if (!fenced && (/^#{1,6} /.test(block) || distance >= MARKER_SPACING)) {
      count += 1;
      out.push(`[${sourceId} v${version} s${count}]`);
      distance = 0;
    }
    if ((block.match(/^```/gm)?.length ?? 0) % 2 === 1) fenced = !fenced;
    out.push(block);
    distance += block.length;
  }
  return { markdown: `${out.join("\n\n")}\n`, markers: count };
}

const MARKER_LINE = /^\[SRC-[0-9a-f-]{36} v\d+ s\d+\]\n\n/gm;
export const removeMarkers = (markdown) => markdown.replace(MARKER_LINE, "");

export async function convertSources(
  repoRoot,
  workspace,
  endpointValue,
  options = {},
) {
  const endpoint = privateEndpoint(endpointValue);
  const version = await versionOf(endpoint);
  const receipt = workspace.exists(RECEIPT)
    ? JSON.parse(workspace.read(RECEIPT))
    : null;
  if (receipt?.version !== version || receipt.endpoint !== endpoint) {
    throw new Error("DOCLING_SMOKE_REQUIRED");
  }
  const registry = workspace.loadRegistry();
  const conversionOptions = optionsFor(options.ocr);
  const selected = options.sourceId
    ? [findSource(registry, options.sourceId)]
    : registry.sources
        .filter((source) => !source.keptPublic)
        .sort((a, b) => a.bytes - b.bytes);
  const totals = { converties: 0, manuelles: 0, ignorees: 0, echecs: 0 };
  for (const source of selected) {
    if (source.pivot?.status === "convertie") {
      totals.ignorees += 1;
      continue;
    }
    if (!TYPES.has(source.extension)) {
      source.pivot = { status: "manuelle" };
      totals.manuelles += 1;
      continue;
    }
    if (source.sourceMatch !== "retrouvee" && !options.allowPublicCopy) {
      totals.ignorees += 1;
      continue;
    }
    const copy = source.copies[0];
    const bytes = readFileSync(join(repoRoot, copy.path));
    // Copie déjà identique à la source de départ (v0) : le SHA-256 le garantit.
    if (sha256(bytes) !== copy.sha256)
      throw new Error("COPY_CHANGED_REGISTER_AGAIN");
    try {
      const { markdown, json } = await convertBytes(
        endpoint,
        source.sourceId,
        source.extension,
        bytes,
        conversionOptions,
      );
      const folder = `pivots/${source.sourceId}/v0-${copy.sha256.slice(0, 12)}${options.ocr ? "-ocr" : ""}`;
      const marked = addMarkers(markdown, source.sourceId, 0);
      const pivotJson = `${JSON.stringify(json)}\n`;
      const pivot = {
        status: "convertie",
        folder,
        markdown: `${folder}/${source.sourceId}.v0.md`,
        sha256Source: copy.sha256,
        sha256Docling: sha256(pivotJson),
        sha256Markdown: sha256(marked.markdown),
        doclingVersion: version,
        options: conversionOptions,
        markers: marked.markers,
        pages: Object.keys(json.pages ?? {}).length || null,
        // Le texte d'une image n'est pas dans le Markdown : relecture visuelle requise.
        pictures: json.pictures?.length ?? 0,
      };
      if (!workspace.exists(`${folder}/manifest.json`)) {
        workspace.writeOnce(`${folder}/document.docling.json`, pivotJson);
        workspace.writeOnce(pivot.markdown, marked.markdown);
        workspace.writeOnce(
          `${folder}/manifest.json`,
          `${JSON.stringify(pivot, null, 2)}\n`,
        );
      }
      source.pivot = pivot;
      totals.converties += 1;
      workspace.log({ event: "convertie", sourceId: source.sourceId, version });
    } catch (error) {
      source.pivot = { status: "echec" };
      totals.echecs += 1;
      workspace.log({
        event: "conversion-refusee",
        sourceId: source.sourceId,
        code: /^[A-Z_]+$/.test(error.message)
          ? error.message
          : "CONVERSION_ERROR",
      });
    }
    workspace.saveRegistry(registry);
  }
  workspace.saveRegistry(registry);
  return totals;
}
