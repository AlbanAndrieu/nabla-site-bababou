#!/usr/bin/env node
// Contrôle local léger : deux vues du même backlog, références documentaires
// et scripts existants. Aucune connexion réseau, donnée privée ou mutation.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { auditRoadmapIds } from "./roadmap-id-contract.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const files = [
  "README.md",
  "docs/operations.md",
  "docs/roadmap.md",
  "docs/engineering-roadmap.md",
  "docs/script-ownership.md",
  "scripts/README.md",
  "scripts/audit-vercel-runtime.mjs",
  "docs/archive/roadmap-through-2026-11-13.md",
  "docs/archive/roadmap-loop-through-2026-12-02.md",
];
const errors = [];
for (const file of files) {
  if (!existsSync(resolve(root, file))) errors.push(`Fichier absent : ${file}`);
}
if (errors.length === 0) {
  const read = (file) => readFileSync(resolve(root, file), "utf8");
  const roadmap = read("docs/roadmap.md");
  const engineering = read("docs/engineering-roadmap.md");
  const scripts = read("docs/script-ownership.md");
  const readme = read("README.md");
  const operations = read("docs/operations.md");
  const scriptIndex = read("scripts/README.md");
  const just = read("justfile");

  const { priorityIds: ids, errors: idErrors } = auditRoadmapIds(
    roadmap,
    engineering,
  );
  errors.push(...idErrors);
  if (
    !roadmap.includes("archive/roadmap-loop-through-2026-12-02.md") ||
    !engineering.includes("archive/roadmap-loop-through-2026-12-02.md")
  ) {
    errors.push(
      "Archive des anciennes passes non référencée dans les roadmaps",
    );
  }
  if (
    !roadmap.includes("(engineering-roadmap.md)") ||
    !engineering.includes("(roadmap.md)")
  ) {
    errors.push("Liens réciproques des deux roadmaps manquants");
  }
  if (
    !readme.includes("docs/engineering-roadmap.md") ||
    !readme.includes("docs/script-ownership.md")
  ) {
    errors.push("Index README incomplet");
  }
  if (
    !operations.includes("engineering-roadmap.md") ||
    !operations.includes("script-ownership.md")
  ) {
    errors.push("Runbook opérations non relié aux références canoniques");
  }
  if (
    !scriptIndex.includes("../docs/script-ownership.md") ||
    !scriptIndex.includes("scripts/audit-vercel-runtime.mjs")
  ) {
    errors.push(
      "Index scripts non relié à la documentation canonique et à l’audit runtime",
    );
  }
  if (
    !just.includes("vercel-runtime-audit:") ||
    !just.includes("vercel-runtime-test:")
  ) {
    errors.push("Recipes canoniques Vercel runtime manquantes dans justfile");
  }
  const mentioned = [...scripts.matchAll(/`(scripts\/[A-Za-z0-9_./-]+)`/g)].map(
    (m) => m[1],
  );
  for (const path of new Set(mentioned)) {
    if (!existsSync(resolve(root, path)))
      errors.push(`Script documenté absent : ${path}`);
  }
  if (errors.length === 0)
    console.log(
      `DOCS_ROADMAP_OK: ${ids.length} sujets reconciliés, ${new Set(mentioned).size} scripts documentés`,
    );
}
if (errors.length > 0) {
  for (const error of errors) console.error(`DOCS_ROADMAP_FAIL: ${error}`);
  process.exitCode = 1;
}
