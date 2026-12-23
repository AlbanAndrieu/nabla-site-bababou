/** BB-01 3.3 : refuse dans Git et dans le site ce qui relie une copie à sa source privée. */
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";

export type PrivateTraceFinding = {
  category: "private-document-trace";
  disposition: "BLOCK";
  file: string;
  line: number;
};

// La référence à zéro est la donnée fictive des tests : jamais tirée au hasard.
const SOURCE_REFERENCE =
  "SRC-(?!0{8}-0{4}-40{3}-80{3}-0{12})[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
// Écrit en deux morceaux pour que ce fichier ne se bloque pas lui-même.
const SOURCE_MOUNT = ["/mnt/cpool", "bababou"].join("/");
// Partout dans Git : référence réelle, champ du registre (clé JSON) ou fichier source.
const TRACE_IN_GIT = new RegExp(
  `${SOURCE_REFERENCE}|"(?:sourceId|sourcePaths|sourceMatch|sha256Source|keptPublic)"\\s*:|${SOURCE_MOUNT}/[^\\s"'\`)]`,
  "i",
);
// Dans le site, aucun chemin privé n'a de raison d'être, même en commentaire.
const TRACE_IN_SITE = new RegExp(
  `${TRACE_IN_GIT.source}|/mnt/|\\.redaction-work|\\.private-publication-source`,
  "i",
);
const SITE_FILE =
  /^(?:app|components|i18n|lib|messages|public|\.next)\/|^(?:proxy\.ts|next\.config\.mjs)$/;
const PRIVATE_FILE = new RegExp(
  `^(?:\\.redaction-work|\\.private-publication-source)/|${SOURCE_REFERENCE}`,
  "i",
);

function isBinary(content: Buffer) {
  return content.subarray(0, 8000).includes(0);
}

export function scanPrivateTraces(
  root: string,
  { buildFiles = [] }: { buildFiles?: string[] } = {},
): PrivateTraceFinding[] {
  const tracked = execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
    .split("\0")
    .filter(Boolean);
  const findings: PrivateTraceFinding[] = [];
  const block = (file: string, line: number) =>
    findings.push({
      category: "private-document-trace",
      disposition: "BLOCK",
      file,
      line,
    });

  for (const file of [...tracked, ...buildFiles]) {
    if (PRIVATE_FILE.test(file)) {
      // Le nom d'un fichier privé peut contenir une identité : ne pas l'imprimer.
      block(`${file.split("/")[0]}/<nom masqué>`, 1);
      continue;
    }
    const absolute = path.join(root, file);
    // Fichier supprimé mais encore indexé, lien symbolique ou sous-module.
    if (!lstatSync(absolute, { throwIfNoEntry: false })?.isFile()) continue;
    const content = readFileSync(absolute);
    // Le contenu des PDF et des images relève du contrôle 3.7.
    if (isBinary(content)) continue;
    const pattern = SITE_FILE.test(file) ? TRACE_IN_SITE : TRACE_IN_GIT;
    const text = content.toString("utf8");
    if (!pattern.test(text)) continue;
    text.split("\n").forEach((line, index) => {
      if (pattern.test(line)) block(file, index + 1);
    });
  }
  return findings;
}
