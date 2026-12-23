import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { newSourceId } from "../scripts/documents/contracts.mjs";
import { scanPrivateTraces } from "../scripts/private-document-trace.ts";

// Identifiant tiré au hasard et motifs assemblés : ce test est lui-même suivi par Git,
// donc relu par le contrôle qu'il vérifie.
const SOURCE = newSourceId();
const DIGEST = "ab".repeat(32);
const MOUNT = ["/mnt/cpool", "bababou"].join("/");

function withRepository(
  files: Record<string, string | Buffer>,
  check: (root: string) => void,
) {
  const root = mkdtempSync(path.join(os.tmpdir(), "bababou-trace-"));
  try {
    for (const [name, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
      writeFileSync(path.join(root, name), content);
    }
    execFileSync("git", ["init", "-q", "--template="], { cwd: root });
    // -f : un fichier privé ignoré mais ajouté de force doit être vu.
    execFileSync("git", ["add", "-f", "--", ...Object.keys(files)], {
      cwd: root,
    });
    check(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const found = (root: string) =>
  scanPrivateTraces(root).map(({ file, line }) => `${file}:${line}`);

test("a real source reference, registry field or source manifest is blocked anywhere in Git", () => {
  withRepository(
    {
      "docs/note.md": `Titre\n\n[${SOURCE} v0 s1]\n`,
      "docs/majuscules.md": SOURCE.toUpperCase(),
      "data/registre.json": JSON.stringify({ sourcePaths: [] }, null, 2),
      "data/minifie.json": JSON.stringify({ sourceMatch: "retrouvee" }),
      "releve.txt": `${DIGEST}  ${MOUNT}/exemple.pdf\n`,
      "docs/chemin.md": `Voir ${MOUNT}/exemple.pdf`,
    },
    (root) => {
      assert.deepEqual(found(root).sort(), [
        "data/minifie.json:1",
        "data/registre.json:2",
        "docs/chemin.md:1",
        "docs/majuscules.md:1",
        "docs/note.md:3",
        "releve.txt:1",
      ]);
    },
  );
});

test("documentation, placeholders and the synthetic zero reference stay allowed", () => {
  withRepository(
    {
      "docs/recette.md":
        "sudo find /mnt/cpool/bababou -xdev -type f\n--source SRC-… ; SRC-<uuid>\n.redaction-work/documents/",
      "scripts/registre.mjs":
        "const source = { sourceMatch: 'retrouvee', sourcePaths: [] };",
      "tests/fixture.mjs":
        'const id = "SRC-00000000-0000-4000-8000-000000000000";',
      "public/projection.json": '{"publicRef":"DOC-0123456789abcdef"}',
      "public/image.bin": Buffer.from(`\0${SOURCE}`),
    },
    (root) => assert.deepEqual(found(root), []),
  );
});

test("published sources and the built site also reject private paths", () => {
  withRepository(
    {
      "docs/interne.md": ".redaction-work/documents",
      "public/page.html": "<p>.redaction-work/documents</p>",
      "app/page.tsx": "// /mnt/cpool/autre",
      "messages/fr.json": '{"a":".private-publication-source/x"}',
    },
    (root) => {
      // Le build n'est pas suivi par Git : il est lu seulement avec includeBuild.
      mkdirSync(path.join(root, ".next/static"), { recursive: true });
      writeFileSync(path.join(root, ".next/static/a.js"), `"${SOURCE}"`);
      assert.deepEqual(found(root).sort(), [
        "app/page.tsx:1",
        "messages/fr.json:1",
        "public/page.html:1",
      ]);
      assert.ok(
        scanPrivateTraces(root, { buildFiles: [".next/static/a.js"] }).some(
          ({ file }) => file === ".next/static/a.js",
        ),
      );
    },
  );
});

test("a private file forced into Git is blocked without printing its name", () => {
  withRepository(
    {
      ".redaction-work/documents/nom-prive.pdf": Buffer.from("\0binaire"),
      [`docs/${SOURCE}.v0.md`]: "contenu",
    },
    (root) => {
      const findings = scanPrivateTraces(root);
      assert.equal(findings.length, 2);
      assert.ok(findings.every(({ disposition }) => disposition === "BLOCK"));
      const output = JSON.stringify(findings);
      assert.doesNotMatch(output, /nom-prive/);
      assert.ok(!output.includes(SOURCE));
    },
  );
});

test("the current repository carries no private document trace", () => {
  assert.deepEqual(scanPrivateTraces(process.cwd()), []);
});
