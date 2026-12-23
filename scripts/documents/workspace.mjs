/** BB-01 : espace privé .redaction-work/documents (0700, fichiers 0600, ignoré par Git). */
import { createHash, randomUUID } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";

export const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function ownerOnlyDirectory(directory) {
  if (!existsSync(directory)) mkdirSync(directory, { mode: 0o700 });
  const stat = lstatSync(directory);
  if (!stat.isDirectory() || (stat.mode & 0o077) !== 0) {
    throw new Error("PRIVATE_WORKSPACE_NOT_OWNER_ONLY");
  }
}

export function openWorkspace(repoRoot) {
  const base = resolve(repoRoot, ".redaction-work");
  const root = join(base, "documents");
  for (const directory of [base, root]) ownerOnlyDirectory(directory);
  const target = (path) => {
    const file = resolve(root, path);
    if (!file.startsWith(`${root}/`)) throw new Error("OUTSIDE_WORKSPACE");
    return file;
  };

  return {
    exists: (path) => existsSync(target(path)),
    read: (path) => readFileSync(target(path), "utf8"),
    /** Écriture unique : une version déjà produite n'est jamais remplacée. */
    writeOnce(path, content) {
      const file = target(path);
      let directory = root;
      for (const part of dirname(path).split("/")) {
        if (part === ".") continue;
        directory = join(directory, part);
        ownerOnlyDirectory(directory);
      }
      writeFileSync(file, content, { mode: 0o600, flag: "wx" });
    },
    writeJson(path, value) {
      const file = target(path);
      const temporary = `${file}.${randomUUID()}.tmp`;
      writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, {
        mode: 0o600,
        flag: "wx",
      });
      renameSync(temporary, file);
    },
    /** Journal en ajout seul : aucune entrée n'est réécrite. */
    log(event) {
      appendFileSync(
        target("journal.jsonl"),
        `${JSON.stringify({ at: new Date().toISOString(), ...event })}\n`,
        { mode: 0o600 },
      );
    },
    loadRegistry() {
      if (!existsSync(target("registry.json"))) {
        return { schemaVersion: 1, sources: [] };
      }
      const registry = JSON.parse(
        readFileSync(target("registry.json"), "utf8"),
      );
      if (registry.schemaVersion !== 1 || !Array.isArray(registry.sources)) {
        throw new Error("REGISTRY_INVALID");
      }
      return registry;
    },
    saveRegistry(registry) {
      this.writeJson("registry.json", registry);
    },
  };
}
