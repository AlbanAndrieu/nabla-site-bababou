import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const LEGACY_STYLES = [
  "wireframe.css",
  "landing-sections.css",
  "theme.css",
  "style.css",
];

function sourceFiles(directory) {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(
    (entry) => {
      const current = join(directory, entry.name);
      if (entry.isDirectory()) return sourceFiles(current);
      if (
        entry.isFile() &&
        (current.endsWith(".tsx") || current.endsWith(".module.css"))
      ) {
        return [current];
      }
      return [];
    },
  );
}

test("native React components must not import or link historical CSS", () => {
  for (const source of [...sourceFiles("app"), ...sourceFiles("components")]) {
    const content = readFileSync(join(root, source), "utf8");
    for (const legacy of LEGACY_STYLES) {
      // Static stylesheet imports and CSS URLs are forbidden in React sources.
      const escaped = legacy.replaceAll(".", "\\.");
      assert.doesNotMatch(
        content,
        new RegExp(
          `(?:@import|<link|href=|from\\s*['"\\x60])[^\\n]*${escaped}`,
          "i",
        ),
        `Legacy stylesheet linkage detected: ${source}`,
      );
    }
  }
});

test("legacy HTML still retains its own stylesheet for rollback", () => {
  const historical = readFileSync(join(root, "public", "index.html"), "utf8");
  assert.match(historical, /wireframe\.css/);
  assert.match(historical, /theme\.css/);
});
