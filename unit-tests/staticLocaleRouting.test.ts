import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import nextConfig from "../next.config.mjs";

type Rule = { source: string; destination: string; permanent?: boolean };

// Le proxy ne couvre plus que /private : le préfixe `as-needed` vit dans des
// règles CDN statiques, pas dans une fonction exécutée à chaque page vue.
test("the proxy matcher covers only the private paths", async () => {
  const proxy = await readFile(new URL("../proxy.ts", import.meta.url), "utf8");
  const matcher = proxy.match(/matcher:\s*\[([^\]]*)\]/)?.[1] ?? "";
  const entries = [...matcher.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(entries, ["/private/:path*", "/api/private/:path*"]);
  assert.doesNotMatch(proxy, /next-intl\/middleware|createMiddleware/);
});

test("unprefixed paths rewrite to /fr, without touching internals or files", async () => {
  const { beforeFiles } = (await nextConfig.rewrites()) as {
    beforeFiles: Rule[];
  };
  const rule = beforeFiles.find((r) => r.source.startsWith("/:path("));
  assert.ok(rule);
  assert.equal(rule.destination, "/fr/:path");
  const pattern = new RegExp(`^/${rule.source.slice("/:path".length)}$`);
  for (const path of [
    "/home-preview",
    "/nre",
    "/policy/legal",
    "/contact",
    "/x",
    "/english",
    "/frame",
    "/norway",
    "/apiary",
    "/privately",
  ]) {
    assert.ok(pattern.test(path), `${path} doit être servi par /fr`);
  }
  for (const path of [
    "/fr",
    "/fr/nre",
    "/en",
    "/en/nre",
    "/de/x",
    "/no",
    "/api/x",
    "/private",
    "/private/x",
    "/_next/static/x",
    "/_vercel/insights",
    "/__legacy-html-not-found__",
    "/sitemap.xml",
    "/x.html",
  ]) {
    assert.ok(!pattern.test(path), `${path} ne doit pas être réécrit`);
  }

  const redirects = (await nextConfig.redirects()) as Rule[];
  const fr = redirects.find((r) => r.source === "/fr/:path*");
  assert.equal(fr?.destination, "/:path*");
  assert.equal(fr?.permanent, false);
  // Les redirections historiques (ex. /fr/<slug>.html en 308) passent avant.
  const legacy = redirects.findIndex((r) => /^\/fr\/.+\.html$/.test(r.source));
  assert.ok(legacy >= 0 && legacy < redirects.indexOf(fr));
});
