import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  homeAudienceCards,
  homeAudienceCopy,
} from "../lib/homeAudienceCopy.mjs";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
const locales = ["fr", "en", "de", "no"];

test("P1: classic Dear Daughter letter and original love-quote layout are retained", () => {
  const home = read("components/home/ChildHomeSections.tsx");
  const gallery = read("components/home/LegacyStoryGallerySection.module.css");
  const media = read("components/home/GalleryCardMedia.tsx");
  const letter = read("components/home/ChildHomeSections.module.css");
  assert.match(home, /homeStyles\.opening/);
  assert.match(letter, /\.opening h3::before/);
  assert.match(letter, /border-inline-start: 5px solid/);
  assert.match(media, /data-gallery-variant=\{variant\}/);
  assert.match(gallery, /data-gallery-variant="quote"/);
  assert.match(gallery, /data-gallery-variant="translator"/);
  assert.match(gallery, /object-fit: contain/);
  assert.match(gallery, /249 \/ 203/);
});

test("P2: picture ratios, keyboard focus, responsive grid and forced colors", () => {
  const css = read("components/home/LegacyStoryGallerySection.module.css");
  const letter = read("components/home/ChildHomeSections.module.css");
  assert.match(css, /@media \(max-width: 40rem\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /forced-colors: active/);
  assert.match(letter, /forced-colors: active/);
  assert.doesNotMatch(letter, /outline:\s*none|transition:\s*all/);
});

test("P3: the restored journey and private notice have native FR EN DE NO copy", () => {
  const home = read("components/home/ChildHomeSections.tsx");
  const parents = read("components/home/AbductionResources.tsx");
  // Les cartes portent le contenu : plus de sections qui les doublent.
  assert.doesNotMatch(home, /id="preview-(?:letter|hope|journey|identity)"/);
  assert.match(parents, /id="identity-notice"/);
  assert.doesNotMatch(home, /id="preview-people"|peopleStyles\.mapFigure/);
  assert.match(
    read("lib/homeAudienceCardMedia.mjs"),
    /people-contacted-europe\.avif/,
  );
  assert.equal(homeAudienceCards("fr", "child")[5].href, "/people-contacted");
  assert.match(
    parents,
    /childAudiencePath\(locale, !isHomeCutoverEnabled\(\)\)/,
  );
  assert.match(
    read("app/[locale]/abduction/page.tsx"),
    /childAudiencePath\(locale, !isHomeCutoverEnabled\(\)\)/,
  );
  for (const locale of locales) {
    const { child, fathers } = homeAudienceCopy(locale);
    const [, , patience, search] = homeAudienceCards(locale, "child");
    assert.ok(patience.description.length >= 35, locale);
    assert.ok(search.title.length > 8, locale);
    assert.ok(search.description.length > 45, locale);
    assert.ok(fathers.identityTitle.length > 20, locale);
    assert.equal(child.journeyText, undefined);
    assert.equal(homeAudienceCards(locale, "fathers").length, 7);
  }
});

test("P4: public review exposes only the owner-approved ID card and keeps outbound links safe", () => {
  const data = read("lib/homeAudienceCopy.mjs");
  const parents = read("components/home/AbductionResources.tsx");
  const review = read("app/[locale]/home-preview/page.tsx");
  assert.doesNotMatch(data, /goo\.gl\/maps/i);
  // Approbation du propriétaire (13/12/2026) : un seul identifiant, une seule image, dans la carte ID enfant.
  assert.deepEqual(data.match(/14CV[0-9]+/g), Array(4).fill("14CV32249"));
  assert.equal(
    read("lib/homeAudienceCardMedia.mjs").match(/passport-fr-bababou[\w.-]*/gi)
      ?.length,
    1,
  );
  assert.doesNotMatch(data, /passport-fr-/i); // l'image vit dans le module des médias
  for (const locale of locales)
    assert.doesNotMatch(
      JSON.stringify(homeAudienceCopy(locale).fathers),
      /14CV[0-9]+/,
    );
  assert.match(parents, /noopener noreferrer/);
  assert.match(review, /robots: \{ index: false, follow: false \}/);
  assert.match(
    read("app/[locale]/abduction/page.tsx"),
    /robots: \{ index: false, follow: false \}/,
  );
});
