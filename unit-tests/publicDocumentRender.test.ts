import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { routing } from "../i18n/routing.ts";
import { publicDocumentLabels } from "../lib/publicDocumentLabels.ts";
import {
  DOCUMENT_TYPES,
  newSourceId,
} from "../scripts/documents/contracts.mjs";

// Node ne lit pas les modules CSS : chaque classe garde ici son propre nom.
registerHooks({
  load: (url, context, next) =>
    url.endsWith(".module.css")
      ? {
          format: "module",
          shortCircuit: true,
          source: "export default new Proxy({}, { get: (_, name) => name });",
        }
      : next(url, context),
});
const { default: PublicDocument } = await import(
  "../components/documents/PublicDocument.tsx"
);

const projection = {
  schemaVersion: 1,
  publicRef: "DOC-0123456789abcdef",
  lang: "de",
  title: "Synthetisches Dokument <b>",
  documentType: "courrier",
  documentDate: "2024-02",
  datePrecision: "month",
  rendition: "caviardee",
  revision: 2,
  sections: [
    {
      id: "s1",
      level: 4,
      heading: "Betreff",
      blocks: [
        {
          type: "paragraph",
          text: "<script>alert(1)</script> & [████ — Name] Ende",
        },
        { type: "redaction", text: "[████]" },
        { type: "quote", text: "Zitat" },
        { type: "list", ordered: true, items: ["eins", "zwei"] },
        { type: "table", header: ["A", "B"], rows: [["1", "[████ — Ort]"]] },
      ],
    },
  ],
};
const render = (locale: string, value: unknown = projection) =>
  renderToStaticMarkup(
    createElement(PublicDocument, { projection: value, locale } as never),
  );

test("les libellés suivent la page, le contenu garde sa langue", () => {
  const dates = {
    fr: "février 2024",
    en: "February 2024",
    de: "Februar 2024",
    no: "februar 2024",
  };
  for (const locale of routing.locales) {
    const labels = publicDocumentLabels[locale];
    const html = render(locale);
    assert.match(html, new RegExp(`^<article[^>]* lang="${locale}"`));
    assert.match(html, /<h1[^>]* lang="de"/);
    assert.match(html, /<div lang="de"/);
    for (const text of [
      labels.types.courrier,
      labels.redactedNotice,
      dates[locale],
    ])
      assert.ok(html.includes(text), `${locale}: ${text}`);
    assert.deepEqual(
      Object.keys(labels.types).sort(),
      [...DOCUMENT_TYPES].sort(),
    );
  }
});

test("le texte est échappé, sans HTML venu du document", () => {
  const html = render("fr");
  assert.doesNotMatch(html, /<script|<b>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp;/);
});

test("un passage caviardé est annoncé dans la langue du document", () => {
  const html = render("fr");
  assert.equal(html.match(/>Passage entfernt/g)?.length, 3);
  assert.match(html, /aria-hidden="true">████ — <\/span>.*?Name<\/span> Ende/);
  assert.doesNotMatch(
    render("fr", { ...projection, rendition: "integrale" }),
    /class="notice"/,
  );
});

test("le tableau a des en-têtes et défile au clavier ; aucun titre n'est sauté", () => {
  const html = render("no");
  assert.match(html, /<section[^>]*aria-label="Tabelle"[^>]*tabindex="0"/i);
  assert.equal(html.match(/<th scope="col">/g)?.length, 2);
  assert.match(html, /<h2[^>]*>Betreff/);
  assert.match(html, /<ol><li>eins/);
});

test("une date inconnue est dite, une projection non conforme fait échouer le rendu", () => {
  const undated = {
    ...projection,
    documentDate: null,
    datePrecision: "unknown",
  };
  assert.match(render("en", undated), /Unknown date/);
  assert.throws(
    () => render("fr", { ...projection, sourceId: "x" }),
    /PROJECTION_KEYS/,
  );
  assert.throws(
    () => render("fr", { ...projection, title: newSourceId() }),
    /PROJECTION_PRIVATE_TRACE/,
  );
});
