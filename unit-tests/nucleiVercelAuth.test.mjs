import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("../scripts/security/nuclei-vercel-auth.mjs", import.meta.url),
);

test("Nuclei auth writes a private exact-domain config and refuses overwrite", () => {
  const dir = mkdtempSync(join(tmpdir(), "nuclei-auth-test-"));
  const file = join(dir, "auth.json");
  const token = "fixture-only-not-a-real-credential";
  const run = (value) =>
    spawnSync(process.execPath, [script, file], {
      encoding: "utf8",
      env: { ...process.env, VERCEL_AUTOMATION_BYPASS_SECRET: value },
    });
  try {
    for (const invalid of ["", " padded ", "line\nbreak"]) {
      const result = run(invalid);
      assert.equal(result.status, 1);
      assert.throws(() => statSync(file), { code: "ENOENT" });
    }
    const result = run(token);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), {
      static: [
        {
          type: "Header",
          domains: ["www.bababou.com"],
          headers: [{ key: "x-vercel-protection-bypass", value: token }],
        },
      ],
    });
    const overwrite = run(token);
    assert.equal(overwrite.status, 1);
    assert.doesNotMatch(result.stdout + result.stderr, /fixture-only/);
    assert.doesNotMatch(overwrite.stdout + overwrite.stderr, /fixture-only/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
