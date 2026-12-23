import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { homeAudienceCards } from "../lib/homeAudienceCopy.mjs";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
const locales = ["fr", "en", "de", "no"];
const sources = {
  child: read("components/home/ChildHomeSections.tsx"),
  fathers: read("components/home/AbductionResources.tsx"),
};
const expectedCount = { child: 7, fathers: 7 };
// Les cartes enfant sans lien (href vide) portent leur contenu : pas de libellé de lien.
const isSelfContained = (card) => card.href === "";

test("BB-03 recette: every in-page card anchor resolves to a rendered id", () => {
  for (const audience of ["child", "fathers"]) {
    for (const locale of locales) {
      for (const card of homeAudienceCards(locale, audience)) {
        if (!card.href.startsWith("#")) continue;
        const id = card.href.slice(1);
        assert.ok(
          sources[audience].includes(`id="${id}"`),
          `${locale}/${audience}: no id="${id}" in component`,
        );
      }
    }
  }
});

test("BB-03 recette: card images exist, are non-empty and media is identical across languages", () => {
  for (const audience of ["child", "fathers"]) {
    const reference = homeAudienceCards("fr", audience).map((c) => c.image);
    for (const locale of locales) {
      const cards = homeAudienceCards(locale, audience);
      assert.equal(cards.length, expectedCount[audience]);
      assert.deepEqual(
        cards.map((c) => c.image),
        reference,
        `${locale}/${audience} media`,
      );
      for (const card of cards) {
        const size = statSync(
          new URL("../public" + card.image, import.meta.url),
        ).size;
        assert.ok(size > 0, card.image);
      }
    }
  }
});

test("BB-03 recette: card texts are complete, unique per page and translated", () => {
  for (const audience of ["child", "fathers"]) {
    const fr = homeAudienceCards("fr", audience);
    for (const locale of locales) {
      const cards = homeAudienceCards(locale, audience);
      for (const field of ["title", "description", "link"]) {
        const values = cards
          .filter((c) => field !== "link" || !isSelfContained(c))
          .map((c) => c[field]);
        assert.ok(
          values.every((v) => typeof v === "string" && v.trim().length > 2),
          `${locale}/${audience} ${field}`,
        );
      }
      const titles = cards.map((c) => c.title);
      assert.equal(new Set(titles).size, titles.length, `${locale} titles`);
      if (locale !== "fr") {
        const same = cards.filter((c, i) => c.title === fr[i].title).length;
        assert.ok(
          same < cards.length,
          `${locale}/${audience} titles are untranslated`,
        );
      }
    }
  }
});

test("BB-03 recette: internal card links keep the locale prefix, external ones are https or mailto", () => {
  for (const audience of ["child", "fathers"]) {
    for (const locale of locales) {
      const prefix = locale === "fr" ? "" : `/${locale}`;
      for (const { href } of homeAudienceCards(locale, audience)) {
        if (href === "" || href.startsWith("#") || href.startsWith("mailto:"))
          continue;
        if (href.startsWith("https://")) continue;
        assert.match(href, /^\/[a-z-]/, href);
        if (href.endsWith(".html")) continue; // published archive, unlocalised
        if (prefix)
          assert.ok(href.startsWith(prefix + "/"), `${locale} ${href}`);
        else assert.doesNotMatch(href, /^\/(en|de|no)\//, href);
      }
    }
  }
});

test("BB-03 accessibility: every gallery link has a unique accessible name and keyboard focus", () => {
  for (const audience of ["child", "fathers"]) {
    const source = sources[audience];
    assert.match(source, /<h3>\{card\.title\}<\/h3>/);
    assert.match(source, /aria-label=.*card\.link.*card\.title/);
    for (const locale of locales) {
      const cards = homeAudienceCards(locale, audience);
      const names = cards.map(({ link, title }) => link + " — " + title);
      assert.equal(new Set(names).size, cards.length, locale + "/" + audience);
      assert.ok(names.every((name, i) => name.startsWith(cards[i].link)));
    }
  }
  const galleryCss = read(
    "components/home/LegacyStoryGallerySection.module.css",
  );
  assert.match(galleryCss, /\.body a:focus-visible\s*\{/);
  assert.match(galleryCss, /min-height:\s*2\.75rem/);
  const media = read("components/home/GalleryCardMedia.tsx");
  assert.match(media, /alt=""/);
  assert.match(media, /aria-hidden="true"/);
  assert.match(
    sources.fathers,
    /rel=\{\s*card\.href\.startsWith\("https:\/\/"\)\s*\?\s*"noopener noreferrer"\s*:\s*undefined\s*\}/,
  );
});

test("BB-03 : une image suivante reste visible après l’échec de la précédente", async () => {
  const { default: ts } = await import("typescript");
  const { runInNewContext } = await import("node:vm");
  let state = null;
  const exports = {};
  const jsx = (type, props) => ({ type, props });
  const source = ts.transpileModule(
    read("components/home/GalleryCardMedia.tsx"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;
  runInNewContext(source, {
    exports,
    require(name) {
      if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
      if (name === "react")
        return {
          useState: (initial) => {
            if (state === null) state = initial;
            return [
              state,
              (value) => {
                state = value;
              },
            ];
          },
        };
      if (name === "next/image") return { default: "image" };
      if (name.endsWith(".module.css")) return { default: {} };
      throw new Error("Import inattendu : " + name);
    },
  });
  const render = (image) => exports.default({ image }).props.children;
  assert.equal(render("/first.png").type, "image");
  render("/first.png").props.onError();
  assert.equal(
    render("/first.png").props["data-gallery-media-fallback"],
    "error",
  );
  assert.equal(render("/next.png").type, "image");
  assert.equal(
    render(null).props["data-gallery-media-fallback"],
    "placeholder",
  );
});
