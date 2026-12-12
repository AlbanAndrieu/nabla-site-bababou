import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const DOMAIN_CATALOGS = [
  ["site", "site"],
  ["policy-index", "policyIndexPage"],
  ["contact", "contactPage"],
  ["email", "email"],
  ["link", "linkPage"],
  ["test", "testSurface"],
] as const;

const MIGRATED_LEGACY_NAMESPACES = [
  "contactPage",
  "email",
  "linkPage",
  "home",
] as const;

test("root install stays free of the retired dist-copy postinstall", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  ) as {
    scripts?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  assert.equal("postinstall" in (packageJson.scripts ?? {}), false);
  assert.equal("copyfiles" in (packageJson.devDependencies ?? {}), false);
  assert.equal("d3" in (packageJson.devDependencies ?? {}), false);
});

test("Git-integrated Vercel deployment does not require a local Vercel CLI", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  ) as {
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
  };

  assert.equal("vercel" in (packageJson.dependencies ?? {}), false);
  for (const script of ["dev:v", "build:v", "start:v"]) {
    assert.equal(script in (packageJson.scripts ?? {}), false);
  }
  await assert.rejects(access(new URL("../build.sh", import.meta.url)));
});

test("analytics and devtools use external/platform integration instead of unused npm SDKs", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  ) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const retiredDirectDependencies = [
    "@datadog/browser-rum",
    "@opentelemetry/api",
    "@opentelemetry/api-logs",
    "@opentelemetry/instrumentation",
    "@opentelemetry/sdk-logs",
    "@vercel/analytics",
    "@vercel/otel",
    "@vercel/speed-insights",
    "@vercel/toolbar",
    "next-devtools-mcp",
  ];

  for (const dependency of retiredDirectDependencies) {
    assert.equal(dependency in (packageJson.dependencies ?? {}), false);
  }
  assert.equal("lodash-es" in (packageJson.dependencies ?? {}), false);
  assert.ok(packageJson.devDependencies?.["lodash-es"]);

  const [analytics, legacyTestScript, nextInstructions] = await Promise.all([
    readFile(new URL("../public/site-analytics.js", import.meta.url), "utf8"),
    readFile(new URL("../public/index.js", import.meta.url), "utf8"),
    readFile(
      new URL("../.github/copilot-instructions-nextjs.md", import.meta.url),
      "utf8",
    ),
  ]);

  assert.match(analytics, /\/_vercel\/insights\/script\.js/);
  assert.match(analytics, /\/_vercel\/speed-insights\/script\.js/);
  assert.match(analytics, /datadoghq-browser-agent\.com/);
  assert.doesNotMatch(
    legacyTestScript,
    /@vercel\/(?:analytics|speed-insights)/,
  );
  assert.match(nextInstructions, /Next\.js[^\n]*16\.5\.0/);
  assert.doesNotMatch(
    nextInstructions,
    /cd app|vercel deploy|app\/package\.json/,
  );

  const mcpConfig = await readFile(
    new URL("../.mcp.json", import.meta.url),
    "utf8",
  );
  assert.match(mcpConfig, /next-devtools-mcp@latest/);
  await assert.rejects(
    access(new URL("../instrumentation.ts", import.meta.url)),
  );
});

test("operations docs consolidate deployment, analytics and incident diagnostics", async () => {
  const [vercelGuide, operationsGuide, roadmapGuide] = await Promise.all([
    readFile(
      new URL("../.github/vercel-deployment-instructions.md", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../docs/operations.md", import.meta.url), "utf8"),
    readFile(new URL("../docs/roadmap.md", import.meta.url), "utf8"),
  ]);

  for (const guide of [vercelGuide, operationsGuide]) {
    assert.match(guide, /Vercel Git integration|Git integration Vercel/i);
    assert.doesNotMatch(guide, /rootDirectory["`:\s]+app|cd app|VERCEL_TOKEN/);
  }

  assert.match(operationsGuide, /runner_id=0/);
  assert.match(operationsGuide, /steps=\[\]|steps=null/);
  assert.match(operationsGuide, /x-vercel-mitigated: challenge/);
  assert.match(operationsGuide, /\/_vercel\/speed-insights\/script\.js/);
  assert.match(operationsGuide, /bash scripts\/agent-p0-check\.sh/);
  assert.match(operationsGuide, /\.github\/workflows\//);
  assert.match(operationsGuide, /SHA exact/);
  assert.match(vercelGuide, /ci\.yml.*automatically publishes/is);
  assert.match(vercelGuide, /On Demand.*fallback/is);
  assert.doesNotMatch(
    vercelGuide,
    /normal deployment workflow[\s\S]*dispatch \*\*Vercel Preview \(On Demand\)\*\*/i,
  );
  assert.doesNotMatch(
    operationsGuide,
    /agent-quality-gate\.sh --preflight\s+\n\s*bash scripts\/agent-p0-check\.sh/,
  );

  assert.match(roadmapGuide, /just docs-audit|roadmap-id-contract/);
  assert.doesNotMatch(roadmapGuide, /npm run test:p0|#209 \/ P0/);

  await assert.rejects(
    access(new URL("../docs/GITHUB_ACTIONS_SETUP.md", import.meta.url)),
  );
  await assert.rejects(
    access(
      new URL("../docs/getting-started-speed-insights.md", import.meta.url),
    ),
  );
});

test("OpenCommit stays available as local commit tooling", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  ) as {
    scripts?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  assert.ok(packageJson.devDependencies?.opencommit);
  assert.equal(packageJson.scripts?.oco, "node scripts/run-opencommit.mjs");
  assert.equal(
    packageJson.scripts?.opencommit,
    "node scripts/run-opencommit.mjs",
  );
  await access(new URL("../scripts/run-opencommit.mjs", import.meta.url));
  await access(new URL("../.opencommit-commitlint", import.meta.url));
});

test("Wrangler stays retired from the root deployment graph", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  ) as {
    scripts?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  assert.equal(packageJson.devDependencies?.wrangler, undefined);
  for (const script of ["dev:wrangler", "start:wrangler", "deploy:wrangler"]) {
    assert.equal(packageJson.scripts?.[script], undefined);
  }
  await assert.rejects(access(new URL("../wrangler.jsonc", import.meta.url)));
});

test("protected 404 loader does not retain the retired sanitize-html package", async () => {
  const [packageSource, loader] = await Promise.all([
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../lib/htmlFromPublic.ts", import.meta.url), "utf8"),
  ]);
  const packageJson = JSON.parse(packageSource) as {
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
  };

  assert.equal(packageJson.dependencies?.["sanitize-html"], undefined);
  assert.equal(packageJson.scripts?.["check:sanitize-html"], undefined);
  assert.doesNotMatch(loader, /sanitize-html|sanitizeHtml/);
});

test("private root manifest does not advertise the legacy homepage as an npm entrypoint", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  ) as {
    private?: boolean;
    main?: string;
    scripts?: Record<string, string>;
  };

  assert.equal(packageJson.private, true);
  assert.equal(packageJson.main, undefined);
  assert.equal(
    packageJson.scripts?.build,
    "bash scripts/run-next-clean.sh build",
  );
  assert.equal(packageJson.scripts?.start, "next start");
  assert.equal(
    packageJson.scripts?.["dev:test"],
    "bash scripts/run-next-clean.sh dev --hostname 127.0.0.1",
  );
  assert.equal(
    packageJson.scripts?.["start:test"],
    "next start --hostname 127.0.0.1",
  );
  assert.equal(
    packageJson.scripts?.["start-python"],
    "python3 -m http.server 8001 --directory public",
  );

  for (const retiredRuntimeScript of [
    "dev:v",
    "build:v",
    "start:v",
    "dev:wrangler",
    "start:wrangler",
    "deploy:wrangler",
  ]) {
    assert.equal(packageJson.scripts?.[retiredRuntimeScript], undefined);
  }
});

test("public does not carry a second package/runtime manifest", async () => {
  await assert.rejects(
    access(new URL("../public/package.json", import.meta.url)),
  );
});

test("hosted payment result routes do not require Stripe SDK packages", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  ) as { dependencies?: Record<string, string> };

  for (const dependency of [
    "@stripe/react-stripe-js",
    "@stripe/stripe-js",
    "stripe",
  ]) {
    assert.equal(dependency in (packageJson.dependencies ?? {}), false);
  }
});

test("keeps legacy base catalogs versioned but does not load them at runtime", async () => {
  const [requestConfig, messageLoader, englishMessages, frenchMessages] =
    await Promise.all([
      readFile(new URL("../i18n/request.ts", import.meta.url), "utf8"),
      readFile(new URL("../i18n/messages.ts", import.meta.url), "utf8"),
      readFile(new URL("../messages/en.json", import.meta.url), "utf8"),
      readFile(new URL("../messages/fr.json", import.meta.url), "utf8"),
    ]);

  assert.match(requestConfig, /loadMessages/);
  assert.match(messageLoader, /SITE_LOADERS/);
  assert.match(messageLoader, /CONTACT_LOADERS/);
  assert.match(messageLoader, /EMAIL_LOADERS/);
  assert.match(messageLoader, /LINK_LOADERS/);
  assert.match(messageLoader, /TEST_LOADERS/);
  assert.doesNotMatch(messageLoader, /BASE_LOADERS/);
  assert.doesNotMatch(messageLoader, /@\/messages\/(?:en|fr)\.json/);
  assert.doesNotMatch(
    `${requestConfig}\n${messageLoader}`,
    /messages\/migration/,
  );
  assert.doesNotThrow(() => JSON.parse(englishMessages));
  assert.doesNotThrow(() => JSON.parse(frenchMessages));
});

test("legacy homepage stays authoritative without orphaned Next scaffolds", async () => {
  const [config, routeHeader] = await Promise.all([
    readFile(new URL("../next.config.mjs", import.meta.url), "utf8"),
    readFile(new URL("../components/RouteHeader.tsx", import.meta.url), "utf8"),
  ]);

  for (const retiredPath of [
    "../app/components/Hero.tsx",
    "../app/components/LocaleSwitcher.tsx",
    "../components/LocaleSwitcher.tsx",
    "../i18n/navigation.ts",
  ]) {
    await assert.rejects(access(new URL(retiredPath, import.meta.url)));
  }

  assert.match(
    config,
    /source: "\/",\s*destination: homeCutoverEnabled \?[^:]+: "\/index\.html"/,
  );
  assert.match(routeHeader, /id="route-header-locale"/);
  assert.match(routeHeader, /routing\.locales\.map/);
  assert.doesNotMatch(routeHeader, /startup\.html|expertise\.html/);
});

test("legacy base catalogs do not duplicate migrated namespace ownership", async () => {
  const catalogs = await Promise.all(
    ["en", "fr"].map(
      async (locale) =>
        JSON.parse(
          await readFile(
            new URL(`../messages/${locale}.json`, import.meta.url),
            "utf8",
          ),
        ) as Record<string, unknown>,
    ),
  );

  for (const catalog of catalogs) {
    for (const namespace of MIGRATED_LEGACY_NAMESPACES) {
      assert.equal(namespace in catalog, false);
    }
  }
});

test("migration skill uses domain-owned catalogs instead of retired root registries", async () => {
  const skill = await readFile(
    new URL(
      "../.agents/skills/next-migrate-locale-pages/SKILL.md",
      import.meta.url,
    ),
    "utf8",
  );

  assert.match(skill, /messages\/<domain>\/\{fr,en,de,no\}\.json/);
  assert.match(skill, /i18n\/messages\.ts/);
  assert.match(
    skill,
    /legacy root `messages\/en\.json` or `messages\/fr\.json`/,
  );
  assert.doesNotMatch(skill, /global registries/);
  assert.doesNotMatch(skill, /merge-i18n-message\.js messages\/en\.json/);
});

for (const [directory, namespace] of DOMAIN_CATALOGS) {
  test(`${directory} catalogs have matching top-level namespace ownership`, async () => {
    const [englishCatalog, frenchCatalog] = await Promise.all([
      readFile(
        new URL(`../messages/${directory}/en.json`, import.meta.url),
        "utf8",
      ),
      readFile(
        new URL(`../messages/${directory}/fr.json`, import.meta.url),
        "utf8",
      ),
    ]);

    const en = JSON.parse(englishCatalog) as Record<string, unknown>;
    const fr = JSON.parse(frenchCatalog) as Record<string, unknown>;

    assert.deepEqual(Object.keys(en), [namespace]);
    assert.deepEqual(Object.keys(fr), [namespace]);
  });
}
