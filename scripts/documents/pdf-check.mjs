/**
 * BB-01 3.7 : contrôle d'un PDF destiné au public. Lecture seule, aucun réseau,
 * aucun fichier temporaire ; seuls des codes sortent, jamais une valeur ni un nom.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { hasPrivateTrace } from "./contracts.mjs";
import { scanDocument } from "./export.mjs";

// veraPDF 1.30.4, image officielle figée par empreinte.
const VERAPDF_IMAGE =
  "verapdf/cli@sha256:63368707c56282f201d51c04b6697e0f25ba80fae48a855955cecb31512f2d88";
const LIMITS = { maxBuffer: 256 * 1024 * 1024, timeout: 120_000 };

const FORBIDDEN_KEYS = {
  "/EF": "PIECE_JOINTE",
  "/EmbeddedFiles": "PIECE_JOINTE",
  "/AF": "PIECE_JOINTE",
  "/JS": "SCRIPT",
  "/JavaScript": "SCRIPT",
  "/AcroForm": "FORMULAIRE",
  "/OCProperties": "CALQUES",
  "/PieceInfo": "DONNEES_APPLICATION",
  "/Author": "METADONNEE_PERSONNELLE",
  "/Subject": "METADONNEE_PERSONNELLE",
  "/Keywords": "METADONNEE_PERSONNELLE",
};
const FORBIDDEN_NAMES = {
  "/EmbeddedFile": "PIECE_JOINTE",
  "/Launch": "SCRIPT",
  "/SubmitForm": "SCRIPT",
};

function tool(name, args, options = {}) {
  try {
    return execFileSync(name, args, {
      ...LIMITS,
      stdio: ["pipe", "pipe", "ignore"],
      ...options,
    });
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("PDF_TOOL_MISSING");
    throw new Error("PDF_UNREADABLE");
  }
}

/** Parcourt le JSON de qpdf : structures interdites et toutes les chaînes lisibles. */
export function inspectStructure(json) {
  const codes = new Set();
  const strings = [];
  const visit = (value) => {
    if (typeof value === "string") {
      if (Object.hasOwn(FORBIDDEN_NAMES, value))
        codes.add(FORBIDDEN_NAMES[value]);
      if (value.startsWith("u:")) strings.push(value.slice(2));
    } else if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        if (Object.hasOwn(FORBIDDEN_KEYS, key)) codes.add(FORBIDDEN_KEYS[key]);
        visit(child);
      }
      // Seul un lien est admis : une note ou un caviardage non appliqué garde son contenu.
      if (value["/Rect"] && value["/Subtype"] !== "/Link")
        codes.add("ANNOTATION");
      // Une image peut porter ses propres métadonnées (auteur, lieu).
      if (value["/Metadata"] && value["/Type"] !== "/Catalog")
        codes.add("METADONNEES_IMAGE");
    }
  };
  // `qpdf[1]` contient les objets du fichier ; le reste du JSON en est un résumé.
  visit(json.qpdf[1]);
  return { codes: [...codes], strings };
}

const normalize = (text) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "");

function closeEnough(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length] <= limit;
}

/** Mots présents dans le texte du PDF mais absents de la page affichée (OCR). */
export function countHiddenWords(textLayer, visibleText) {
  const visible = normalize(visibleText);
  const joined = visible.replace(/\s/g, "");
  const words = [...new Set(visible.split(/\s+/))];
  // Une lettre mal lue sur quatre est tolérée : au-delà, le mot n'est pas visible.
  return [...new Set(normalize(textLayer).split(/\s+/))].filter(
    (word) =>
      word.length >= 3 &&
      !joined.includes(word) &&
      !words.some((seen) =>
        closeEnough(word, seen, Math.floor(word.length / 4)),
      ),
  ).length;
}

function verapdf(file) {
  const run = spawnSync(
    "docker",
    [
      "run",
      "--rm",
      "--network=none",
      "--read-only",
      "--cap-drop=ALL",
      "--security-opt=no-new-privileges",
      `--user=${process.getuid()}:${process.getgid()}`,
      "--tmpfs=/tmp",
      "--env=HOME=/tmp",
      `--mount=type=bind,source=${file},target=/data/document.pdf,readonly`,
      VERAPDF_IMAGE,
      "--format",
      "text",
      "/data/document.pdf",
    ],
    { ...LIMITS, encoding: "utf8" },
  );
  const match = /^(PASS|FAIL) \/data\/document\.pdf (\w+)/m.exec(
    run.stdout ?? "",
  );
  if (!match) return "NOT_RUN";
  // PDF/A-2u, ou 2b pour un scan ; PDF/A-3 accepte des pièces jointes.
  return match[1] === "PASS" && ["2u", "2b"].includes(match[2])
    ? "PASS"
    : "FAIL";
}

export function checkPublicPdf(repoRoot, path, options = {}) {
  if (!path) throw new Error("FILE_REQUIRED");
  const file = resolve(path);
  const bytes = readFileSync(file);
  if (!bytes.subarray(0, 1024).includes("%PDF-"))
    throw new Error("PDF_UNREADABLE");

  const structure = JSON.parse(
    tool("qpdf", ["--json=2", "--json-stream-data=none", file]),
  );
  const { codes, strings } = inspectStructure(structure);
  const found = new Set(codes);
  if (structure.encrypt.encrypted) found.add("CHIFFREMENT");
  // Une mise à jour ajoutée à la fin laisse l'ancienne version lisible.
  const linearized = bytes.subarray(0, 1024).includes("/Linearized");
  const revisions = bytes.toString("latin1").split("startxref").length - 1;
  if (revisions > (linearized ? 2 : 1)) found.add("ANCIENNE_VERSION");
  if (bytes.includes("Exif\0\0")) found.add("METADONNEES_IMAGE");

  const text = tool("pdftotext", ["-enc", "UTF-8", file, "-"]).toString();
  const xmp = tool("pdfinfo", ["-meta", file]).toString();
  if (/<(?:dc:creator|dc:description|pdf:Keywords)\b/.test(xmp))
    found.add("METADONNEE_PERSONNELLE");

  let visible = "";
  for (let page = 1; page <= structure.pages.length; page += 1) {
    const image = tool("pdftoppm", [
      "-r",
      "200",
      "-png",
      "-f",
      String(page),
      "-l",
      String(page),
      file,
    ]);
    visible += tool("tesseract", ["stdin", "stdout", "-l", "fra+eng+deu+nor"], {
      input: image,
    }).toString();
  }
  if (countHiddenWords(text, visible) > 0) found.add("TEXTE_CACHE");

  // Le détecteur lit séparément le texte, l'image et les métadonnées.
  for (const part of [text, visible, [...strings, xmp].join("\n")]) {
    if (hasPrivateTrace(part)) found.add("TRACE_PRIVEE");
    for (const { category, disposition } of scanDocument(repoRoot, part)) {
      if (disposition !== "REVIEW") found.add("DONNEE_PROTEGEE");
      else if (!options.reviewAccepted)
        found.add(`A_RELIRE_${category.toUpperCase().replaceAll("-", "_")}`);
    }
  }

  const conformity = (options.verapdf ?? verapdf)(file);
  if (conformity === "FAIL") found.add("PDFA_NON_CONFORME");
  return {
    resultat:
      found.size > 0
        ? "REFUSE"
        : conformity === "NOT_RUN"
          ? "INCOMPLET"
          : "PASS",
    constats: [...found].sort(),
    pages: structure.pages.length,
    verapdf: conformity,
  };
}
