#!/usr/bin/env node
/**
 * BB-01 : chaîne privée des documents, sur un poste de confiance.
 * La console n'affiche que des compteurs et des identifiants neutres.
 * Mode d'emploi : docs/recettes/bb01-documents.md
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { convertSources, smokeDocling } from "./docling.mjs";
import { createDraft, exportDraft, proposeMotifs } from "./export.mjs";
import { checkPublicPdf } from "./pdf-check.mjs";
import {
  decide,
  parseSourceManifest,
  registerDocuments,
  summarize,
} from "./registry.mjs";
import { openWorkspace } from "./workspace.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const string = { type: "string" };
const flag = { type: "boolean", default: false };

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      apply: flag,
      ocr: flag,
      "allow-public-copy": flag,
      "review-accepted": flag,
      sources: string,
      docling: string,
      source: string,
      classification: string,
      motifs: string,
      decision: string,
      title: string,
      type: string,
      lang: string,
      date: string,
      ref: string,
      file: string,
    },
  });
  if (positionals.length !== 1) throw new Error("COMMAND_REQUIRED");
  const [command] = positionals;
  if (["smoke", "convert"].includes(command) && !values.apply) {
    console.log("CHECK: aucun envoi. Ajouter --apply pour appeler Docling.");
    return;
  }
  const workspace = openWorkspace(root);
  const print = (value) => console.log(JSON.stringify(value, null, 2));
  switch (command) {
    case "register": {
      const kept = JSON.parse(
        readFileSync(
          resolve(root, "config/documents-kept-public.json"),
          "utf8",
        ),
      );
      const registry = registerDocuments(root, workspace, {
        keptPublic: kept.paths,
        sourceManifest: values.sources
          ? parseSourceManifest(readFileSync(values.sources, "utf8"))
          : undefined,
      });
      return print(summarize(registry));
    }
    case "status":
      return print(summarize(workspace.loadRegistry()));
    case "smoke":
      return print({
        recette: "PASS",
        version: await smokeDocling(workspace, values.docling),
      });
    case "convert":
      return print(
        await convertSources(root, workspace, values.docling, {
          sourceId: values.source,
          ocr: values.ocr,
          allowPublicCopy: values["allow-public-copy"],
        }),
      );
    case "propose":
      return print(proposeMotifs(root, workspace));
    case "decide": {
      const source = decide(workspace, values.source, {
        classification: values.classification,
        motifs: values.motifs?.split(",").filter(Boolean),
        decision: values.decision,
      });
      return print({ sourceId: source.sourceId, decision: source.decision });
    }
    case "draft": {
      const { publicRef, revision } = createDraft(
        workspace,
        values.source,
        values,
      );
      return print({ publicRef, revision });
    }
    case "export":
      return print({
        fichier: exportDraft(root, workspace, values.ref, {
          reviewAccepted: values["review-accepted"],
        }),
      });
    case "check-pdf": {
      const result = checkPublicPdf(root, values.file, {
        reviewAccepted: values["review-accepted"],
      });
      if (result.resultat !== "PASS") process.exitCode = 1;
      return print(result);
    }
    default:
      throw new Error("COMMAND_UNKNOWN");
  }
}

try {
  await main();
} catch (error) {
  // Une erreur système peut contenir un chemin privé : seul un code connu est affiché.
  const code = /^[A-Z0-9_]+$/.test(error.message)
    ? error.message
    : "UNEXPECTED_ERROR";
  console.error(`DOCUMENTS_REJECTED: ${code}`);
  process.exitCode = 1;
}
