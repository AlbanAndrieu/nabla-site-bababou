import path from "node:path";
import { fileURLToPath } from "node:url";

import createNextIntlPlugin from "next-intl/plugin";
import { isHomeCutoverEnabled } from "./lib/homeCutoverPolicy.mjs";
import {
  LEGACY_HTML_REDIRECT_SLUGS,
  POLICY_ROUTE_SLUGS,
} from "./lib/mainContentRoute.mjs";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const migratedLegacyRedirects = LEGACY_HTML_REDIRECT_SLUGS.flatMap((slug) => [
  // Legacy root pages were English before the Next locale policy changed.
  { source: `/${slug}.html`, destination: `/en/${slug}`, permanent: true },
  // Legacy French pages lived below /fr; French is now the unprefixed default.
  { source: `/fr/${slug}.html`, destination: `/${slug}`, permanent: true },
]);

const migratedNreRedirects = [
  { source: "/nre-fr.html", destination: "/nre", permanent: true },
  { source: "/nre-en.html", destination: "/en/nre", permanent: true },
];

const migratedCentralAuthorityDocumentHubRedirects = [
  {
    source: "/ca",
    destination: "/en/central-authorities-documents",
    permanent: true,
  },
  {
    source: "/ca/index.html",
    destination: "/en/central-authorities-documents",
    permanent: true,
  },
];

/**
 * Policy HTML files stay in public/ as reviewed filesystem sources for the
 * native policy registry, but their public legacy URLs now converge on the
 * extensionless App Router canonicals.
 */
const migratedPolicyRedirects = POLICY_ROUTE_SLUGS.map((slug) => ({
  source: `/policy/${slug}.html`,
  destination: `/policy/${slug}`,
  permanent: true,
}));

/*
 * Routage des locales sans proxy Next : chaque appel du middleware next-intl
 * coûtait ~37 ms de CPU actif Vercel (mesure du 12/12/2026). Ces règles
 * statiques reproduisent `localePrefix: "as-needed"` (fr par défaut, sans
 * détection) et sont résolues au CDN. La bascule de l'accueil est évaluée au
 * build, comme `headers()` : changer l'approbation exige un redéploiement.
 */
const DEFAULT_LOCALE = "fr";
const OTHER_LOCALES = ["en", "de", "no"];
const localeRoutingRewrites = (homeCutoverEnabled) => [
  // Ancien accueil statique relu tant que la bascule n'est pas approuvée.
  {
    source: "/",
    destination: homeCutoverEnabled ? `/${DEFAULT_LOCALE}` : "/index.html",
  },
  {
    // Exclut les locales, l'API, `/private` (proxy IP), les internes
    // `_next`/`_vercel`/`__legacy-html-not-found__` et tout fichier (point).
    source: `/:path((?!_|api(?:/|$)|private(?:/|$)|(?:${[DEFAULT_LOCALE, ...OTHER_LOCALES].join("|")})(?:/|$))[^.]+)`,
    destination: `/${DEFAULT_LOCALE}/:path`,
  },
];

/** URL canonique sans préfixe pour fr, en 307 comme next-intl. */
const localeRoutingRedirects = (homeCutoverEnabled) => [
  { source: `/${DEFAULT_LOCALE}`, destination: "/", permanent: false },
  {
    source: `/${DEFAULT_LOCALE}/:path*`,
    destination: "/:path*",
    permanent: false,
  },
  // Pas encore d'accueil natif localisé : les racines convergent vers `/`.
  ...(homeCutoverEnabled
    ? []
    : OTHER_LOCALES.map((locale) => ({
        source: `/${locale}`,
        destination: "/",
        permanent: false,
      }))),
];

// Safe, immediately enforceable CSP primitives: deliberately no script-src,
// style-src or default-src enforcement until legacy HTML scripts are audited.
const baselineCsp = [
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

// Strict candidate: explicitly allowlist third-party origins. Keeping this
// REPORT-ONLY preserves legacy inline scripts/styles until Playwright verifies
// nonce/hash migration; no remote CSP reporting or personal data disclosure.
// This removes the wildcard schemes and unsafe-inline tokens previously
// flagged by ZAP 10055 without falsely claiming the policy is enforced.
const candidateCsp = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com https://translate.google.com https://www.googletagmanager.com https://cdnjs.cloudflare.com https://code.jquery.com https://stackpath.bootstrapcdn.com https://uptime.betterstack.com https://analytics.ahrefs.com",
  "style-src 'self' https://cdnjs.cloudflare.com https://fonts.googleapis.com",
  "font-src 'self' data: https://cdnjs.cloudflare.com https://fonts.gstatic.com",
  "img-src 'self' data: https://avatars.githubusercontent.com https://github.com https://www.google.com https://www.gstatic.com https://app.strix.ai",
  "connect-src 'self' https://challenges.cloudflare.com https://translate.google.com https://www.google-analytics.com https://analytics.ahrefs.com https://uptime.betterstack.com",
  "frame-src 'self' https://challenges.cloudflare.com https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

// Pages HTML historiques (hors React) : politique APPLIQUÉE. Elles ne chargent que
// des scripts externes (aucun script inline) ; le widget Google Translate injecte
// des styles inline, d'où 'unsafe-inline' limité à style-src. Les routes Next
// natives restent sur la baseline + Report-Only : leur hydratation exige un
// nonce, donc un rendu dynamique (coût CPU Hobby), décision séparée.
const legacyCsp = candidateCsp
  .split("; ")
  .map((directive) => {
    if (directive.startsWith("script-src ")) {
      // Widget Google Translate et Bootstrap JS (jsDelivr), limités à leur chemin.
      return `${directive} https://translate.googleapis.com/_/translate_http/ https://cdn.jsdelivr.net/npm/bootstrap@5.2.1/dist/js/`;
    }
    if (directive.startsWith("style-src ")) {
      return `${directive} 'unsafe-inline' https://www.gstatic.com https://incidents.betterstack.com`;
    }
    if (directive.startsWith("img-src ")) {
      return `${directive} https://translate.googleapis.com/translate_static/`;
    }
    if (directive.startsWith("connect-src ")) {
      return `${directive} https://translate.googleapis.com https://translate-pa.googleapis.com`;
    }
    return directive;
  })
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: baselineCsp },
  { key: "Content-Security-Policy-Report-Only", value: candidateCsp },
  // Vercel Preview HTML may otherwise expose wildcard CORS from the edge.
  // Never reflect Origin and never grant credentialed cross-origin access.
  { key: "Access-Control-Allow-Origin", value: "https://bababou.com" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // AGENTS.md is canonical and curated; `next dev` must not rewrite it.
  agentRules: false,
  experimental: {
    globalNotFound: true,
  },
  outputFileTracingIncludes: {
    "/__legacy-html-not-found__": ["./public/404.html"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      // Pages HTML historiques : la dernière règle correspondante l'emporte sur
      // la règle globale pour `Content-Security-Policy`.
      ...[...(isHomeCutoverEnabled() ? [] : ["/"]), "/(.*)\\.html"].map(
        (source) => ({
          source,
          headers: [{ key: "Content-Security-Policy", value: legacyCsp }],
        }),
      ),
      // Keep the old physical HTML for rollback, but exclude the duplicate
      // /index.html URL from search only once the SHA-approved React home ships.
      // This decision is evaluated at build time; env changes require redeploy.
      ...(isHomeCutoverEnabled()
        ? [
            {
              source: "/index.html",
              headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
            },
          ]
        : []),
      // The review page can be opened by a human but must not be indexed.
      ...[
        "home-preview",
        "abduction",
        "for-fathers",
        "abduction-norway",
        "abduction-germany",
      ]
        .flatMap((slug) => [`/${slug}`, `/:locale/${slug}`])
        .map((source) => ({
          source,
          headers: [
            { key: "X-Robots-Tag", value: "noindex, nofollow, nosnippet" },
            { key: "Cache-Control", value: "private, no-store" },
          ],
        })),
    ];
  },
  async redirects() {
    return [
      ...migratedLegacyRedirects,
      ...migratedNreRedirects,
      ...migratedCentralAuthorityDocumentHubRedirects,
      ...migratedPolicyRedirects,
      ...localeRoutingRedirects(isHomeCutoverEnabled()),
    ];
  },
  async rewrites() {
    return {
      beforeFiles: localeRoutingRewrites(isHomeCutoverEnabled()),
      afterFiles: [],
      fallback: [],
    };
  },
  turbopack: {
    root: projectRoot,
  },
};

export default withNextIntl(nextConfig);
