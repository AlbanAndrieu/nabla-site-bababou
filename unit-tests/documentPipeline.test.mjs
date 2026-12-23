import assert from "node:assert/strict";
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  assertPublicProjection,
  assertQualification,
  isPublicFileName,
  publicFileName,
} from "../scripts/documents/contracts.mjs";
import {
  addMarkers,
  convertSources,
  privateEndpoint,
  removeMarkers,
  smokeDocling,
} from "../scripts/documents/docling.mjs";
import {
  createDraft,
  exportDraft,
  markdownToSections,
} from "../scripts/documents/export.mjs";
import { SENTINEL } from "../scripts/documents/fixtures.mjs";
import {
  decide,
  parseSourceManifest,
  registerDocuments,
  summarize,
} from "../scripts/documents/registry.mjs";
import { openWorkspace, sha256 } from "../scripts/documents/workspace.mjs";

const POLICY = ".cursor/mem/privacy-address-phone.md";
const BODY = "# Objet\n\nTexte fictif relu.\n";

async function fixture(fn) {
  const root = mkdtempSync(join(tmpdir(), "bababou-documents-"));
  try {
    mkdirSync(join(root, "public", "ca"), { recursive: true });
    mkdirSync(join(root, ".cursor", "mem"), { recursive: true });
    copyFileSync(POLICY, join(root, POLICY));
    writeFileSync(join(root, "public", "ca", "Pièce A.md"), BODY);
    writeFileSync(join(root, "public", "ca", "plan.xcf"), "IMAGE");
    await fn(root, openWorkspace(root));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** Faux Docling : version, réponse et noms reçus sont observables. */
async function fakeDocling(options, fn) {
  const names = [];
  let result;
  const server = createServer(async (request, response) => {
    if (request.url === "/version") {
      return response.end(JSON.stringify({ "docling-serve": options.version }));
    }
    if (request.url.startsWith("/v1/status/poll/")) {
      return response.end(JSON.stringify({ task_status: "success" }));
    }
    if (request.url.startsWith("/v1/result/")) {
      return response.end(JSON.stringify(result));
    }
    let body = "";
    for await (const chunk of request) body += chunk.toString("latin1");
    names.push(/filename="([^"]+)"/.exec(body)[1]);
    result = {
      status: options.status ?? "success",
      document: {
        md_content: body.includes(SENTINEL) ? SENTINEL : BODY,
        json_content: { version: "1.13.0", pages: {}, pictures: [] },
      },
    };
    response.end(
      JSON.stringify({
        task_id: "t1",
        task_status: options.state ?? "success",
      }),
    );
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  try {
    await fn(`http://127.0.0.1:${server.address().port}`, names);
  } finally {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
}

const sourcesFor = (path) => [{ sha256: sha256(BODY), path }];
const document = (registry) =>
  registry.sources.find((source) => source.extension === ".md");

test("le nom public suit un format fermé et daté", () => {
  const meta = {
    date: "2024-02",
    type: "courrier",
    lang: "fr",
    publicRef: "DOC-0123456789abcdef",
    revision: 1,
    extension: "json",
  };
  const name = publicFileName(meta);
  assert.equal(name, "2024-02_courrier_fr_doc-0123456789abcdef_v01.json");
  assert.ok(isPublicFileName(name));
  assert.ok(isPublicFileName(publicFileName({ ...meta, date: null })));
  for (const bad of [
    "Courrier de Dupont.pdf",
    name.replace("courrier", "dupont"),
    name.replace("2024-02", "2024-13"),
    name.replace("v01", "v00"),
  ]) {
    assert.equal(isPublicFileName(bad), false);
  }
  assert.throws(() => publicFileName({ ...meta, date: "2023-02-30" }), /DATE/);
});

test("l'étiquette et la décision restent cohérentes", () => {
  const base = { motifs: [], decision: "en-attente", sourceMatch: "retrouvee" };
  assertQualification({ ...base, classification: "a-qualifier" });
  for (const [change, code] of [
    [{ classification: "public" }, /CLASSIFICATION_INVALID/],
    [{ classification: "sensible" }, /SENSITIVE_WITHOUT_REASON/],
    [{ classification: "a-qualifier", decision: "publier" }, /NOT_QUALIFIED/],
    [
      { classification: "sensible", motifs: ["mineur"], decision: "publier" },
      /SENSITIVE_FULL_PUBLICATION/,
    ],
    [
      {
        classification: "non-sensible",
        decision: "publier",
        sourceMatch: "introuvable",
      },
      /SOURCE_NOT_FOUND/,
    ],
  ]) {
    assert.throws(() => assertQualification({ ...base, ...change }), code);
  }
});

test("le registre est privé, stable et relié aux sources", () =>
  fixture((root, workspace) => {
    const manifest = parseSourceManifest(
      `${sha256(BODY)}  /prive/original.md\n`,
    );
    const first = document(
      registerDocuments(root, workspace, { sourceManifest: manifest }),
    );
    assert.equal(first.sourceMatch, "retrouvee");
    assert.equal(first.classification, "a-qualifier");
    const again = registerDocuments(root, workspace, {
      sourceManifest: [{ sha256: "0".repeat(64), path: "/prive/PIÈCE A.md" }],
    });
    assert.equal(again.sources.length, 2);
    assert.equal(document(again).sourceId, first.sourceId);
    assert.equal(document(again).sourceMatch, "a-verifier");
    assert.doesNotMatch(JSON.stringify(summarize(again)), /SRC-|Pièce|prive/i);
    const file = join(root, ".redaction-work/documents/registry.json");
    assert.equal(lstatSync(file).mode & 0o777, 0o600);
    assert.throws(() => parseSourceManifest("chemin seul"), /MANIFEST_INVALID/);
  }));

test("une copie modifiée perd sa décision", () =>
  fixture((root, workspace) => {
    const options = { sourceManifest: sourcesFor("/prive/a.md") };
    const { sourceId } = document(registerDocuments(root, workspace, options));
    decide(workspace, sourceId, {
      classification: "non-sensible",
      decision: "publier",
    });
    writeFileSync(join(root, "public", "ca", "Pièce A.md"), "Autre contenu");
    const source = document(registerDocuments(root, workspace, options));
    assert.equal(source.sourceId, sourceId);
    assert.equal(source.classification, "a-qualifier");
    assert.equal(source.decision, "en-attente");
  }));

test("Docling doit être privé", () => {
  assert.equal(
    privateEndpoint("http://172.17.0.24:5001"),
    "http://172.17.0.24:5001",
  );
  for (const url of [
    "https://api.example.com",
    "http://172.32.0.1",
    "http://10.0.0.1.example.com",
    "https://evil-int.albandrieu.com",
    "file:///etc/passwd",
  ]) {
    assert.throws(() => privateEndpoint(url), /NOT_PRIVATE/);
  }
});

test("aucune conversion sans recette de la même version", () =>
  fixture(async (root, workspace) => {
    registerDocuments(root, workspace, {
      sourceManifest: sourcesFor("/prive/a.md"),
    });
    const state = { version: "1" };
    await fakeDocling(state, async (url, names) => {
      await assert.rejects(
        convertSources(root, workspace, url),
        /SMOKE_REQUIRED/,
      );
      await smokeDocling(workspace, url);
      state.version = "2";
      await assert.rejects(
        convertSources(root, workspace, url),
        /SMOKE_REQUIRED/,
      );
      await smokeDocling(workspace, url);
      names.length = 0;
      assert.deepEqual(await convertSources(root, workspace, url), {
        converties: 1,
        manuelles: 1,
        ignorees: 0,
        echecs: 0,
      });
      assert.match(names[0], /^SRC-[0-9a-f-]{36}\.md$/);
      assert.equal((await convertSources(root, workspace, url)).ignorees, 1);
    });
  }));

test("une conversion partielle n'est jamais retenue", () =>
  fixture(async (root, workspace) => {
    registerDocuments(root, workspace, {
      sourceManifest: sourcesFor("/prive/a.md"),
    });
    const state = { version: "1" };
    await fakeDocling(state, async (url) => {
      state.state = "started";
      await smokeDocling(workspace, url);
      state.status = "partial_success";
      assert.equal((await convertSources(root, workspace, url)).echecs, 1);
      assert.equal(document(workspace.loadRegistry()).pivot.status, "echec");
    });
  }));

test("les repères sont ajoutés puis retirés sans perte", () => {
  const id = "SRC-00000000-0000-4000-8000-000000000000";
  const markdown = `# A\n\n${"x".repeat(600)}\n\nB\n\n\`\`\`\n# code\n\n# code\n\`\`\`\n`;
  const marked = addMarkers(markdown, id, 0);
  assert.equal(marked.markers, 2);
  assert.ok(marked.markdown.includes(`[${id} v0 s2]\n\nB`));
  assert.equal(removeMarkers(marked.markdown), markdown);
});

test("du registre à l'export : versions conservées, données protégées refusées", () =>
  fixture(async (root, workspace) => {
    registerDocuments(root, workspace, {
      sourceManifest: sourcesFor("/prive/a.md"),
    });
    const { sourceId } = document(workspace.loadRegistry());
    await fakeDocling({ version: "1" }, async (url) => {
      await smokeDocling(workspace, url);
      await convertSources(root, workspace, url);
    });
    const meta = {
      title: "Titre neutre",
      type: "note",
      lang: "fr",
      date: "2024",
    };
    assert.throws(() => createDraft(workspace, sourceId, meta), /NOT_APPROVED/);
    decide(workspace, sourceId, {
      classification: "sensible",
      motifs: ["identite"],
      decision: "caviarder",
    });
    const { publicRef } = createDraft(workspace, sourceId, meta);
    const draft = join(
      root,
      `.redaction-work/documents/brouillons/${publicRef}.v01.md`,
    );
    assert.equal(readFileSync(draft, "utf8"), BODY);
    writeFileSync(
      draft,
      "# Objet\n\nIBAN: FR76 0000 0000 0000 0000 0000 000\n",
    );
    assert.throws(
      () => exportDraft(root, workspace, publicRef),
      /PROTECTED_DATA/,
    );
    writeFileSync(draft, `# Objet\n\n${sourceId}\n`);
    assert.throws(
      () => exportDraft(root, workspace, publicRef),
      /PRIVATE_TRACE/,
    );
    writeFileSync(
      draft,
      "# Objet\n\nMme B écrit.\n\n[████ — information essentielle caviardée ; révélation sur demande]\n",
    );
    const name = exportDraft(root, workspace, publicRef);
    assert.ok(isPublicFileName(name));
    const file = join(root, ".redaction-work/documents/exports", name);
    const projection = assertPublicProjection(
      JSON.parse(readFileSync(file, "utf8")),
    );
    assert.equal(projection.rendition, "caviardee");
    assert.equal(projection.sections[0].blocks[1].type, "redaction");
    assert.equal(createDraft(workspace, sourceId, meta).revision, 2);
    decide(workspace, sourceId, {
      classification: "sensible",
      motifs: ["identite"],
      decision: "garder-prive",
    });
    assert.throws(
      () => exportDraft(root, workspace, publicRef),
      /NOT_APPROVED/,
    );
    assert.ok(readFileSync(file, "utf8"));
  }));

test("la projection refuse toute clé inconnue et garde les tableaux", () => {
  const sections = markdownToSections(
    "Intro\n\n## T\n\n| A | B |\n|---|---|\n| 1 | <b> |\n\n- un\n- deux",
  );
  const value = {
    schemaVersion: 1,
    publicRef: "DOC-0123456789abcdef",
    lang: "fr",
    title: "T",
    documentType: "note",
    documentDate: null,
    datePrecision: "unknown",
    rendition: "integrale",
    revision: 1,
    sections,
  };
  assertPublicProjection(value);
  assert.deepEqual(sections[1].blocks[0].rows, [["1", "<b>"]]);
  assert.deepEqual(sections[1].blocks[1].items, ["un", "deux"]);
  assert.throws(() => assertPublicProjection({ ...value, motif: "x" }), /KEYS/);
  assert.throws(
    () => assertPublicProjection({ ...value, datePrecision: "day" }),
    /PRECISION/,
  );
});
