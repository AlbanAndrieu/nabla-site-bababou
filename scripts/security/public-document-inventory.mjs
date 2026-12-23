/**
 * BB-01: read-only metadata inventory of document-like files in public/.
 * Never reads document contents; no filenames are printed or uploaded.
 * Optional review manifest is owner-only and exclusively written to an
 * already ignored private workspace. Classification remains manual.
 */
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DOCUMENT_TYPES = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".odt",
  ".ods",
  ".odp",
  ".rtf",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".csv",
  ".txt",
  ".md",
  ".xcf",
]);
const MAX_ENTRIES = 100_000;
const MAX_DOCUMENTS = 10_000;
const MAX_DEPTH = 24;

export function inventoryPublicDocuments(repoRoot) {
  const base = resolve(repoRoot, "public");
  if (!lstatSync(base).isDirectory()) {
    throw new Error("PUBLIC_DIRECTORY_INVALID");
  }

  let scannedEntries = 0;
  const documents = [];
  const visit = (dir, depth) => {
    if (depth > MAX_DEPTH) throw new Error("PUBLIC_TREE_TOO_DEEP");
    const directoryEntries = readdirSync(dir, { withFileTypes: true }).sort(
      (a, b) => a.name.localeCompare(b.name, "en"),
    );
    for (const entry of directoryEntries) {
      scannedEntries += 1;
      if (scannedEntries > MAX_ENTRIES) {
        throw new Error("PUBLIC_TREE_LIMIT");
      }
      // Never traverse symlinks, including symlinks with document names.
      if (entry.isSymbolicLink()) throw new Error("PUBLIC_SYMLINK_DETECTED");
      const absolute = join(dir, entry.name);
      if (entry.isDirectory()) {
        visit(absolute, depth + 1);
      } else if (entry.isFile()) {
        const extension = extname(entry.name).toLowerCase();
        if (!DOCUMENT_TYPES.has(extension)) continue;
        const stat = lstatSync(absolute);
        if (!stat.isFile()) throw new Error("PUBLIC_DOCUMENT_NOT_REGULAR");
        const safeRelative = relative(base, absolute).split(sep).join("/");
        if (
          !safeRelative ||
          safeRelative.startsWith("../") ||
          safeRelative.includes("\u0000")
        ) {
          throw new Error("PUBLIC_DOCUMENT_OUTSIDE_SCOPE");
        }
        documents.push({
          path: `public/${safeRelative}`,
          extension,
          bytes: stat.size,
          review: "PENDING_MANUAL_APPROVAL",
        });
        if (documents.length > MAX_DOCUMENTS) {
          throw new Error("PUBLIC_DOCUMENT_LIMIT");
        }
      } else {
        throw new Error("PUBLIC_SPECIAL_FILE_DETECTED");
      }
    }
  };

  visit(base, 0);
  // Zero can mean a missing scope or an incorrect checkout, not a clean bill.
  if (documents.length === 0) throw new Error("NO_DOCUMENTS_FOUND");

  const byType = Object.fromEntries(
    [...DOCUMENT_TYPES]
      .sort()
      .map((ext) => [
        ext,
        documents.filter((document) => document.extension === ext).length,
      ])
      .filter(([, count]) => count > 0),
  );
  return {
    summary: {
      count: documents.length,
      bytes: documents.reduce((sum, document) => sum + document.bytes, 0),
      byType,
      allRequireReview: true,
    },
    documents,
  };
}

export function createPrivateReviewManifest(repoRoot, inventory) {
  const privateDir = resolve(repoRoot, ".redaction-work");
  if (!existsSync(privateDir)) {
    mkdirSync(privateDir, { mode: 0o700 });
  }
  const stat = lstatSync(privateDir);
  if (!stat.isDirectory() || (stat.mode & 0o077) !== 0) {
    throw new Error("PRIVATE_WORKSPACE_NOT_OWNER_ONLY");
  }
  // This path is ignored by Git and must never be published or overwritten.
  const destination = join(privateDir, "public-document-inventory.json");
  const document = {
    schemaVersion: 1,
    scope: "public/",
    status: "REVIEW_REQUIRED",
    ...inventory,
  };
  writeFileSync(destination, JSON.stringify(document, null, 2) + "\n", {
    mode: 0o600,
    flag: "wx",
  });
}

function main(argv) {
  if (
    argv.length > 1 ||
    (argv.length === 1 && argv[0] !== "--review-manifest")
  ) {
    throw new Error("UNSUPPORTED_ARGUMENTS");
  }
  const inventory = inventoryPublicDocuments(root);
  if (argv[0] === "--review-manifest") {
    createPrivateReviewManifest(root, inventory);
  }
  // Deliberately never print paths, names, contents, URLs or document titles.
  console.log(
    `PUBLIC_DOCUMENT_INVENTORY: count=${inventory.summary.count} bytes=${inventory.summary.bytes} review=REQUIRED`,
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    main(process.argv.slice(2));
  } catch {
    // Filesystem errors can contain private paths: suppress details.
    console.error("PUBLIC_DOCUMENT_INVENTORY_REJECTED");
    process.exitCode = 1;
  }
}
