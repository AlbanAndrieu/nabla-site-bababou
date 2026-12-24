import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const load = (path) => readFileSync(join(root, path), "utf8");

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), "bababou-loop-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  mkdirSync(join(directory, "scripts/lib"), { recursive: true });
  for (const path of [
    "scripts/agent-local-loop.sh",
    "scripts/lib/agent-quality-support.sh",
  ]) {
    cpSync(join(root, path), join(directory, path));
  }
  // Faux pre-commit : note ses arguments, un par ligne.
  mkdirSync(join(directory, "bin"));
  writeFileSync(
    join(directory, "bin/pre-commit"),
    '#!/usr/bin/env bash\nprintf "%s\\n" "$@" >"$HOOK_ARGS"\nexit "${HOOK_RC:-0}"\n',
  );
  chmodSync(join(directory, "bin/pre-commit"), 0o755);
  const git = (...args) =>
    execFileSync("git", args, { cwd: directory, encoding: "utf8" }).trim();
  git("init", "--quiet");
  git("config", "user.name", "Loop Test");
  git("config", "user.email", "loop@example.invalid");
  git("add", ".");
  git("commit", "--quiet", "-m", "base");
  const args = join(directory, ".git/hook-args");
  const run = (env = {}) =>
    spawnSync("bash", ["scripts/agent-local-loop.sh"], {
      cwd: directory,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${join(directory, "bin")}:${process.env.PATH}`,
        QUALITY_BASE_REF: git("rev-parse", "HEAD"),
        HOOK_ARGS: args,
        ...env,
      },
    });
  return { directory, args, run };
}

test("la boucle passe aux hooks les seuls fichiers modifiés", (t) => {
  const { directory, args, run } = fixture(t);
  assert.match(run().stdout, /QG_LOOP_NO_CHANGES/);

  writeFileSync(join(directory, "avec espace.txt"), "x\n");
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /QG_LOOP_L2_PASS/);
  const received = readFileSync(args, "utf8").split("\n");
  assert.ok(received.includes("avec espace.txt"));
  assert.ok(!received.includes("scripts/agent-local-loop.sh"));
});

test("un hook en échec ou une base absente ne donne jamais PASS", (t) => {
  const { directory, run } = fixture(t);
  writeFileSync(join(directory, "a.txt"), "x\n");
  for (const env of [{ HOOK_RC: "1" }, { QUALITY_BASE_REF: "absente" }]) {
    const result = run(env);
    assert.notEqual(result.status, 0);
    assert.doesNotMatch(result.stdout, /QG_LOOP_L2_PASS/);
  }
});

test("just et mise exposent la même boucle", () => {
  assert.match(
    load("justfile"),
    /\nagent-loop:\n\s+bash scripts\/agent-local-loop\.sh/,
  );
  assert.match(
    load("mise.toml"),
    /\[tasks\.agent-loop\][\s\S]*?run = "bash scripts\/agent-local-loop\.sh"/,
  );
});
