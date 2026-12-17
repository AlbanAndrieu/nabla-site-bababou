import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const policy = readFileSync(new URL("../AGENTS.md", import.meta.url), "utf8");
const claude = readFileSync(new URL("../CLAUDE.md", import.meta.url), "utf8");
const skill = readFileSync(
  new URL("../.agents/skills/local-first-quality/SKILL.md", import.meta.url),
  "utf8",
);

// Les contrôles portent sur les invariants de la politique, pas sur la mise en
// forme : les retours à la ligne de AGENTS.md sont absorbés par \s+.
test("PRs reuse existing scope, stay in sync with master and ship one coherent batch", () => {
  assert.match(policy, /reprendre la PR\s+compatible en priorité/);
  assert.match(policy, /synchronisée avec\s+`master`/);
  assert.match(policy, /lot cohérent/);
  for (const marker of ["CODED", "TESTED", "DEPLOYED", "ACCEPTED", "NOT_RUN"]) {
    assert.ok(policy.includes(marker), marker);
  }
  assert.match(claude, /\*\*Draft\*\*, jamais de merge/);
  assert.match(skill, /PR Draft, aucune fusion/);
});

test("publication rules never disable Bababou security gates", () => {
  assert.match(
    policy,
    /Jamais de push direct\s+sur\s+`master`, jamais de merge/,
  );
  assert.match(policy, /Aucun `\[skip ci\]`/);
  assert.ok(policy.includes("`--no-verify`"));
  assert.match(policy, /BetterLeaks, privacy, pre-commit, SAST\/SCA\/DAST/);
  assert.match(policy, /protect-family-privacy\/SKILL\.md/);
  assert.match(policy, /deux derniers runs Quality\s+`master`/);
});
