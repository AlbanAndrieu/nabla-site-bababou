import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the undisclosed February 2026 decision is stated in four languages", () => {
  assert.match(read("app/[locale]/nre/page.tsx"), /<NreGermanDecision /);
  for (const locale of ["fr", "en", "de", "no"]) {
    const { germanDecision } = JSON.parse(
      read(`messages/nre/${locale}.json`),
    ).nrePage;
    assert.match(germanDecision.heading, /2026/, locale);
    assert.match(germanDecision.refusal, /2026/, locale);
    assert.match(germanDecision.lawyer, /4[ ,.\u00a0]000/, locale);
  }
});
