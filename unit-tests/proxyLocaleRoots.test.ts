import assert from "node:assert/strict";
import test from "node:test";

import nextConfig from "../next.config.mjs";

type Rule = { source: string; destination: string; permanent?: boolean };

const APPROVED_ENV = {
  BABABOU_HOME_CUTOVER: "approved",
  BABABOU_HOME_EDITORIAL_APPROVED: "true",
  BABABOU_HOME_BROWSER_GATES_APPROVED: "true",
  BABABOU_HOME_CUTOVER_SHA: "a".repeat(40),
  VERCEL_GIT_COMMIT_SHA: "a".repeat(40),
};

async function routingWith(env: Record<string, string>) {
  const saved = Object.fromEntries(
    Object.keys(APPROVED_ENV).map((k) => [k, process.env[k]]),
  );
  for (const k of Object.keys(APPROVED_ENV)) delete process.env[k];
  Object.assign(process.env, env);
  try {
    const redirects = (await nextConfig.redirects()) as Rule[];
    const { beforeFiles } = (await nextConfig.rewrites()) as {
      beforeFiles: Rule[];
    };
    return { redirects, beforeFiles };
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

const find = (rules: Rule[], source: string) =>
  rules.find((r) => r.source === source);

test("without an approved cutover, / serves the legacy page and locale roots redirect to it", async () => {
  const { redirects, beforeFiles } = await routingWith({});
  assert.equal(find(beforeFiles, "/")?.destination, "/index.html");
  for (const root of ["/en", "/de", "/no", "/fr"]) {
    const rule = find(redirects, root);
    assert.equal(rule?.destination, "/", root);
    assert.equal(rule?.permanent, false, `${root} doit rester en 307`);
  }
});

test("an approved cutover serves / as the French App Router home", async () => {
  const { redirects, beforeFiles } = await routingWith(APPROVED_ENV);
  assert.equal(find(beforeFiles, "/")?.destination, "/fr");
  for (const root of ["/en", "/de", "/no"]) {
    assert.equal(find(redirects, root), undefined, root);
  }
  // /fr reste canonicalisé sans préfixe dans les deux états.
  assert.equal(find(redirects, "/fr")?.destination, "/");
});
