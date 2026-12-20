import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const configUrl = new URL("../next.config.mjs", import.meta.url);

test("Next applies baseline response hardening to native and legacy routes", async () => {
  const config = await readFile(configUrl, "utf8");

  assert.match(config, /poweredByHeader:\s*false/);
  assert.match(config, /source:\s*"\/:path\*"/);
  assert.match(config, /key:\s*"X-Frame-Options",\s*value:\s*"DENY"/);
  assert.match(config, /key:\s*"X-Content-Type-Options",\s*value:\s*"nosniff"/);
  assert.match(
    config,
    /key:\s*"Referrer-Policy",\s*value:\s*"strict-origin-when-cross-origin"/,
  );
  assert.match(config, /key:\s*"Permissions-Policy"/);
  assert.match(config, /camera=\(\), microphone=\(\), geolocation=\(\)/);
});

test("CSP enforces safe primitives and only observes legacy script restrictions", async () => {
  const config = await readFile(configUrl, "utf8");
  assert.match(config, /key: "Content-Security-Policy", value: baselineCsp/);
  assert.match(
    config,
    /key: "Content-Security-Policy-Report-Only", value: candidateCsp/,
  );
  const baseline = config.split("const baselineCsp = [")[1]?.split("].join")[0];
  assert.ok(baseline);
  assert.match(baseline, /object-src 'none'/);
  assert.match(baseline, /base-uri 'self'/);
  assert.match(baseline, /frame-ancestors 'none'/);
  assert.match(baseline, /form-action 'self'/);
  assert.doesNotMatch(baseline, /script-src|style-src|unsafe-inline|https:/);
  assert.match(config, /script-src 'self'/);
  const reportOnly = config
    .split("const candidateCsp = [")[1]
    ?.split("].join")[0];
  assert.ok(reportOnly);
  assert.doesNotMatch(reportOnly, /report-uri|report-to/);
});

test("ZAP 10055: report-only candidate never approves unsafe-inline or wildcard schemes", async () => {
  const config = await readFile(configUrl, "utf8");
  const baseline =
    config.split("const baselineCsp = [")[1]?.split("].join")[0] ?? "";
  const candidate =
    config.split("const candidateCsp = [")[1]?.split("].join")[0] ?? "";
  assert.ok(candidate);
  assert.match(config, /Content-Security-Policy-Report-Only/);
  assert.match(baseline, /object-src 'none'/);
  // Even the enforced baseline must remain safe for legacy JS/CSS during migration.
  assert.doesNotMatch(baseline, /script-src|style-src|default-src/);
  assert.match(candidate, /default-src 'self'/);
  assert.match(candidate, /form-action 'self'/);
  assert.match(candidate, /connect-src 'self'/);
  assert.match(candidate, /img-src 'self' data:/);
  // Badge Strix du pied de page : seul ce domaine est ajouté à img-src.
  assert.match(candidate, /"img-src [^"]* https:\/\/app\.strix\.ai"/);
  assert.doesNotMatch(candidate, /unsafe-inline|unsafe-eval|unsafe-hashes/);
  assert.doesNotMatch(candidate, /https:("|'|\s|$)/);
  assert.doesNotMatch(candidate, /report-uri|report-to/);
});

test("pages HTML historiques : CSP appliquée sans script inline ni schéma ouvert", async () => {
  const { default: nextConfig } = await import("../next.config.mjs");
  const rules = await nextConfig.headers();
  const legacy = rules.filter((rule: { headers: { key: string }[] }) =>
    rule.headers.some((header) => header.key === "Content-Security-Policy"),
  );
  const sources = legacy.map((rule: { source: string }) => rule.source);
  assert.ok(sources.includes("/(.*)\\.html"), "les pages .html sont couvertes");
  // La règle globale reste la baseline : seules les pages historiques durcissent.
  assert.equal(sources.includes("/:path*"), true);
  const rule = legacy.find(
    (item: { source: string }) => item.source === "/(.*)\\.html",
  );
  const csp: string = rule.headers.find(
    (header: { key: string }) => header.key === "Content-Security-Policy",
  ).value;
  const directive = (name: string) =>
    csp.split("; ").find((item) => item.startsWith(`${name} `)) ?? "";

  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  // Négatifs : aucun script inline/eval, aucun schéma ou joker ouvert.
  assert.doesNotMatch(
    directive("script-src"),
    /unsafe-inline|unsafe-eval|unsafe-hashes/,
  );
  assert.doesNotMatch(csp, /(^|\s)\*(\s|;|$)|https:(\s|;|$)|http:(\s|;|$)/);
  // 'unsafe-inline' reste cantonné à style-src (widget Google Translate).
  assert.match(directive("style-src"), /'unsafe-inline'/);
  assert.equal(csp.match(/unsafe-inline/g)?.length, 1);
  // jsDelivr n'est autorisé que sur le chemin de Bootstrap, pas sur toute l'origine.
  assert.match(
    directive("script-src"),
    /https:\/\/cdn\.jsdelivr\.net\/npm\/bootstrap@5\.2\.1\/dist\/js\//,
  );
  assert.doesNotMatch(directive("script-src"), /cdn\.jsdelivr\.net(\s|;|$)/);
  assert.doesNotMatch(csp, /report-uri|report-to/);
});

test("CORS remains fail-closed on Next config and the public sample API", async () => {
  const [config, api, notFound] = await Promise.all([
    readFile(configUrl, "utf8"),
    readFile(new URL("../api/hello.js", import.meta.url), "utf8"),
    readFile(
      new URL("../app/__legacy-html-not-found__/route.ts", import.meta.url),
      "utf8",
    ),
  ]);
  // Explicit fixed public-site origin overrides Vercel's wildcard edge header
  // on Preview. Unlike reflection or '*', it never grants an untrusted origin.
  assert.ok(
    config.includes(
      'key: "Access-Control-Allow-Origin", value: "https://bababou.com"',
    ),
  );
  assert.ok(!config.includes('key: "Access-Control-Allow-Origin", value: "*"'));
  for (const source of [config, api, notFound]) {
    assert.doesNotMatch(source, /Access-Control-Allow-Credentials/i);
  }
  for (const source of [api, notFound]) {
    assert.doesNotMatch(source, /Access-Control-Allow-Origin/i);
  }
});
