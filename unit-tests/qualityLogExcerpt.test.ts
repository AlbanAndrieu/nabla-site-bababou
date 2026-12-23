import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const source = new URL(
  "../scripts/lib/quality-log-excerpt.awk",
  import.meta.url,
);
const gate = new URL("../scripts/quality-gate.sh", import.meta.url);

function excerpt(max: number, lines: string[]) {
  const args = ["-v", `max=${max}`, "-f", fileURLToPath(source)];
  const result = spawnSync("awk", args, {
    input: lines.join("\n"),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trimEnd().split("\n");
}

test("failure excerpt keeps both ends of the failing hook at a fixed budget", () => {
  assert.deepEqual(
    excerpt(4, [
      "unrelated pre-commit setup",
      "Biome......................................Failed",
      "- hook id: biome",
      ...Array.from({ length: 10000 }, (_, i) => `diagnostic ${i}`),
      "ERROR: real failure at the bottom",
    ]),
    [
      "Biome......................................Failed",
      "- hook id: biome",
      "diagnostic 0",
      "... 9998 lines omitted",
      "diagnostic 9999",
      "ERROR: real failure at the bottom",
    ],
  );
});

test("later hooks never hide the first failure", () => {
  const cause = [
    "Lint shell scripts.........................Failed",
    "- hook id: shell-lint",
    "- exit code: 1",
    "shellcheck command not found",
  ];
  const later = Array.from({ length: 40 }, (_, i) =>
    i % 2 ? `hook ${i}....(no files to check)Skipped` : `hook ${i}....Passed`,
  );
  for (const max of [3, 4, 12]) {
    assert.deepEqual(
      excerpt(max, ["first....Passed", ...cause, "", ...later]),
      cause,
    );
  }
  assert.deepEqual(excerpt(1, cause), [
    cause[0],
    cause[1],
    "... 2 lines omitted",
  ]);
});

test("failure excerpt redacts HTTP credentials and secrets in any case", () => {
  const sensitive = [
    "Authorization: Bearer abc",
    "authorization: Basic abc",
    "Set-Cookie: session=abc",
    "set-cookie: session=abc",
    "url?token=abc",
    "GITHUB_TOKEN=abc",
    '"api_key": "abc"',
    "client-secret = abc",
    "Password: abc",
  ];
  for (const max of [4, 40]) {
    const text = excerpt(max, [
      "Hook......................................Failed",
      ...sensitive,
      "ERROR: kept",
    ]).join("\n");
    assert.doesNotMatch(text, /abc/);
    assert.match(text, /ERROR: kept/);
    assert.match(text, /\[redacted sensitive diagnostic\]/);
  }
});

test("missing failure marker requires caller fallback instead of false success", () => {
  const args = ["-v", "max=4", "-f", fileURLToPath(source)];
  const result = spawnSync("awk", args, {
    input: "All hooks passed\n",
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
});

test("canonical quality gate validates the log budget and executes the helper", async () => {
  const text = await readFile(gate, "utf8");
  assert.match(text, /QUALITY_ERROR_LINES must be a positive integer/);
  assert.match(text, /-f scripts\/lib\/quality-log-excerpt\.awk/);
  assert.doesNotMatch(text, /lines\[\+\+n\]/);
  const fixGate = await readFile(
    new URL("../scripts/agent-quality-gate.sh", import.meta.url),
    "utf8",
  );
  assert.match(fixGate, /-f scripts\/lib\/quality-log-excerpt\.awk/);
});

test("log excerpt helper is maintenance-only in all three scope policies", async () => {
  const [ciScope, preview, baseline] = await Promise.all([
    readFile(new URL("../scripts/ci-scope.sh", import.meta.url), "utf8"),
    readFile(
      new URL("../.github/workflows/vercel-preview.yml", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL(
        "../scripts/lib/production-baseline-classification.sh",
        import.meta.url,
      ),
      "utf8",
    ),
  ]);
  for (const policy of [ciScope, preview, baseline]) {
    assert.ok(policy.includes("scripts/lib/quality-log-excerpt.awk"));
  }
  assert.match(ciScope, /is_maintenance_only_path/);
});
