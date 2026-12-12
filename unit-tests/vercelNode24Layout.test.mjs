import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (path) => readFileSync(join(root, path), "utf8");

test("Next.js 16.5 has a root layout for its unprefixed homepage route", () => {
  assert.equal(existsSync(join(root, "app/page.tsx")), false);
  assert.equal(existsSync(join(root, "app/layout.tsx")), false);
  const layout = read("app/(legacy-home)/layout.tsx");
  assert.match(layout, /<html\s+lang="en">/);
  assert.match(layout, /<body>\{children\}<\/body>/);
  const placeholder = read("app/(legacy-home)/page.tsx");
  assert.match(placeholder, /return null;/);
});

test("localized routes retain independent HTML root and Next global 404", () => {
  const localized = read("app/[locale]/layout.tsx");
  assert.match(localized, /<html\s+lang=\{locale\}/);
  assert.match(localized, /<body>/);
  assert.match(read("app/global-not-found.tsx"), /<html/);
  assert.match(read("next.config.mjs"), /globalNotFound: true/);
});

test("unlisted locale segments never create dynamic SSR pages", () => {
  const layout = read("app/[locale]/layout.tsx");
  const policy = read("app/[locale]/policy/[policy]/page.tsx");
  const nre = read("app/[locale]/nre/page.tsx");
  assert.match(layout, /export const dynamicParams = false/);
  assert.match(layout, /routing\.locales\.map/);
  assert.match(policy, /export const dynamicParams = false/);
  assert.match(nre, /export const dynamicParams = false/);
  // The IP allowlist stays in the proxy; the fail-closed editorial cutover is
  // a build-time static rewrite.
  assert.match(read("proxy.ts"), /isTrustedHomelabIpv4/);
  assert.match(
    read("next.config.mjs"),
    /localeRoutingRewrites\(isHomeCutoverEnabled\(\)\)/,
  );
});

test("public legal and NRE pages prerender without disabling browser counters", () => {
  const layout = read("app/[locale]/layout.tsx");
  assert.match(layout, /export const dynamicParams = false/);
  assert.match(layout, /generateStaticParams/);
  for (const path of [
    "app/[locale]/central-authorities/page.tsx",
    "app/[locale]/central-authorities-documents/page.tsx",
    "app/[locale]/central-authorities-failures/page.tsx",
    "app/[locale]/nre/page.tsx",
    "app/[locale]/policy/[policy]/page.tsx",
    "app/[locale]/home-preview/page.tsx",
  ]) {
    const page = read(path);
    assert.match(page, /export const dynamic = "force-static"/, path);
    assert.match(page, /setRequestLocale/, path);
  }
  assert.match(read("app/[locale]/nre/NreLiveHours.tsx"), /window.setInterval/);
  assert.match(
    read("app/[locale]/policy/[policy]/page.tsx"),
    /export const dynamicParams = false/,
  );

  // The cutover homepage is SSG by design (#266, docs/homepage-react-cutover.md):
  // its lock is evaluated at build time, so it must stay gated by static rules.
  const root = read("app/[locale]/page.tsx");
  const config = read("next.config.mjs");
  assert.match(root, /export const dynamic = "force-static"/);
  assert.match(root, /if \(!isHomeCutoverEnabled\(\)\) redirect\("\/"\)/);
  assert.match(config, /localeRoutingRedirects\(isHomeCutoverEnabled\(\)\)/);
});

test("legacy homepage remains a static rewrite rather than an unreviewed Next page", () => {
  const config = read("next.config.mjs");
  assert.match(
    config,
    /destination: homeCutoverEnabled \?[^:]+: "\/index\.html"/,
  );
  const vercel = JSON.parse(read("vercel.json"));
  assert.equal(vercel.framework, "nextjs");
  assert.equal(vercel.git.deploymentEnabled.master, true);
  assert.equal(vercel.git.deploymentEnabled["*"], false);
  assert.equal(vercel.git.deploymentEnabled["**"], false);
  const ignore = read(".vercelignore");
  assert.doesNotMatch(ignore, /^\s*\/?app\/?\s*$/m);
});

test("production is on Vercel-supported Node 24; local Node 26 remains separate", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.match(read(".nvmrc-production").trim(), /^v24\./);
  assert.match(read(".nvmrc").trim(), /^v26\./);
  assert.match(read("mise.toml"), /^node = "24"$/m);
  assert.match(pkg.engines.node, /24/);
  assert.match(pkg.engines.node, /27/);
});

test("Vercel installs the same pinned npm 12 as mise before npm ci", () => {
  const vercel = JSON.parse(read("vercel.json"));
  const pinnedNpm = read("mise.toml").match(/^npm = "([0-9.]+)"$/m)?.[1];
  assert.ok(pinnedNpm, "mise npm version required");
  assert.equal(
    vercel.installCommand,
    `npm install --global npm@${pinnedNpm} --no-audit --no-fund && npm --version && npm ci --no-audit --no-fund`,
  );
  assert.match(
    JSON.parse(read("package.json")).engines.npm,
    /^>=12\.2\.0 <13$/,
  );
});

test("production prerender manifest audit detects missing or ISR legal routes", async () => {
  const { auditPrerenderManifest, STATIC_LOCALES, STATIC_SLUGS } = await import(
    "../scripts/verify-next-prerender.mjs"
  );
  const routes = {};
  for (const locale of STATIC_LOCALES) {
    for (const slug of STATIC_SLUGS) {
      const route = locale === "fr" ? "/" + slug : "/" + locale + "/" + slug;
      routes[route] = { initialRevalidateSeconds: false };
    }
  }
  const manifest = { version: 4, routes };
  assert.equal(auditPrerenderManifest(manifest).passed, true);
  manifest.routes["/fr/nre"] = manifest.routes["/nre"];
  delete manifest.routes["/nre"];
  assert.equal(auditPrerenderManifest(manifest).passed, true);
  delete manifest.routes["/en/nre"];
  manifest.routes["/de/policy/privacy_policy"].initialRevalidateSeconds = 60;
  const invalid = auditPrerenderManifest(manifest);
  assert.equal(invalid.passed, false);
  assert.deepEqual(invalid.missing, ["en:nre"]);
  assert.deepEqual(invalid.notStatic, ["/de/policy/privacy_policy"]);
  assert.throws(() => auditPrerenderManifest({}), /prerender-manifest/);
});
