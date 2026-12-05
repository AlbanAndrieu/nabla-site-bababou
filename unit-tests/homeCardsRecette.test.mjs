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
const expectedCount = { child: 6, fathers: 7 };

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
        const values = cards.map((c) => c[field]);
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
        if (href.startsWith("#") || href.startsWith("mailto:")) continue;
        if (href.startsWith("https://")) continue;
        assert.match(href, /^\/[a-z-]/, href);
        if (href.endsWith(".html")) continue; // published archive, unlocalised
        if (prefix) assert.ok(href.startsWith(prefix + "/"), `${locale} ${href}`);
        else assert.doesNotMatch(href, /^\/(en|de|no)\//, href);
      }
    }
  }
});
