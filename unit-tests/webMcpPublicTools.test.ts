import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { publicPageCatalog } from "../lib/webmcp/catalog.ts";
import { startPublicTools } from "../lib/webmcp/lifecycle.ts";
import {
  buildPublicTools,
  fetchPublicJson,
  projectPublicPages,
} from "../lib/webmcp/publicTools.ts";

test("catalogue limité aux chemins canoniques publics dans les quatre langues", () => {
  const pages = publicPageCatalog();
  assert.equal(pages.length, 12);
  assert.ok(
    pages.some((page) => page.path === "/contact" && page.locale === "fr"),
  );
  assert.ok(pages.some((page) => page.path === "/no/contact"));
  assert.doesNotMatch(
    JSON.stringify(pages),
    /nre|documents|home-preview|abduction|archive/,
  );
});

test("projection fermée : aucun champ, chemin ou locale arbitraire ne ressort", () => {
  assert.deepEqual(
    projectPublicPages(
      {
        pages: [
          {
            locale: "fr",
            path: "/contact",
            secret: "interdit",
            title: "non approuvé",
          },
          { locale: "fr", path: "/nre" },
          { locale: "en", path: "https://example.com/contact" },
          { locale: "xx", path: "/contact" },
          null,
        ],
      },
      "fr",
    ),
    [{ locale: "fr", path: "/contact" }],
  );
  for (const payload of [null, {}, { pages: "incorrect" }]) {
    assert.deepEqual(projectPublicPages(payload, "fr"), []);
  }
});

test("lecture fixe anonyme, sans redirection et sans nouvelle tentative", async (t) => {
  const calls: Array<[unknown, unknown]> = [];
  t.mock.method(globalThis, "fetch", async (path, options) => {
    calls.push([path, options]);
    return Response.json({ pages: [] });
  });
  await fetchPublicJson();
  assert.deepEqual(calls, [
    [
      "/webmcp-pages.json",
      {
        method: "GET",
        credentials: "omit",
        mode: "same-origin",
        redirect: "error",
        cache: "no-store",
        headers: { Accept: "application/json" },
      },
    ],
  ]);
});

for (const status of [401, 403, 404, 500]) {
  test(`HTTP ${status} : indisponible, sans corps ni nouvel essai`, async (t) => {
    let calls = 0;
    t.mock.method(globalThis, "fetch", async () => {
      calls += 1;
      return new Response("contenu interdit", { status });
    });
    assert.deepEqual(await buildPublicTools("fr")[0].execute({}), {
      available: false,
      pages: [],
    });
    assert.equal(calls, 1);
  });
}

test("erreurs réseau et JSON invalides : indisponible", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("privé");
  });
  assert.equal(await fetchPublicJson(), null);
  mock.mock.mockImplementation(async () => new Response("pas du JSON"));
  assert.equal(await fetchPublicJson(), null);
});

test("un seul outil sans paramètre : une demande hors périmètre ne lit rien", async () => {
  let calls = 0;
  const tools = buildPublicTools("en", async () => {
    calls += 1;
    return { pages: publicPageCatalog() };
  });
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ["list_public_pages"],
  );
  assert.deepEqual(await tools[0].execute({ url: "/nre" }), {
    available: false,
    pages: [],
  });
  assert.equal(calls, 0);
  const result = await tools[0].execute({});
  assert.deepEqual(result, {
    available: true,
    pages: publicPageCatalog().filter((page) => page.locale === "en"),
  });
});

test("sans API, hors Preview ou sur route non autorisée : aucun chargement", async () => {
  for (const [enabled, pathname, manager] of [
    [true, "/contact", undefined],
    [false, "/contact", { registerTool() {} }],
    [true, "/fr/home-preview", { registerTool() {} }],
    [true, "/abduction", { registerTool() {} }],
    [true, "/nre", { registerTool() {} }],
  ] as const) {
    let loaded = false;
    startPublicTools({
      enabled,
      pathname,
      locale: "fr",
      manager,
      load: async () => {
        loaded = true;
        return { buildPublicTools };
      },
    });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(loaded, false);
  }
});

test("enregistrement et nettoyage à la navigation ; import tardif annulé", async () => {
  const signals: AbortSignal[] = [];
  const manager = {
    registerTool(_tool: unknown, options: { signal: AbortSignal }) {
      signals.push(options.signal);
    },
  };
  const stop = startPublicTools({
    enabled: true,
    pathname: "/en/contact",
    locale: "en",
    manager,
    load: async () => ({ buildPublicTools }),
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(signals.length, 1);
  stop();
  assert.equal(signals[0].aborted, true);
  const stopEarly = startPublicTools({
    enabled: true,
    pathname: "/contact",
    locale: "fr",
    manager,
    load: async () => ({ buildPublicTools }),
  });
  stopEarly();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(signals.length, 1);
});

test("erreurs de chargement et d'enregistrement contenues", async () => {
  for (const load of [
    async () => {
      throw new Error("chargement");
    },
    async () => ({ buildPublicTools }),
  ]) {
    startPublicTools({
      enabled: true,
      pathname: "/contact",
      locale: "fr",
      manager: {
        registerTool() {
          throw new Error("API incompatible");
        },
      },
      load,
    });
  }
  await new Promise((resolve) => setImmediate(resolve));
});

test("intégration Preview uniquement, import dynamique et endpoint fermé en production", () => {
  const layout = readFileSync("app/[locale]/layout.tsx", "utf8");
  assert.match(
    layout,
    /<WebMcpTools enabled=\{process.env.VERCEL_ENV === "preview"\}/,
  );
  assert.match(
    readFileSync("components/WebMcpTools.tsx", "utf8"),
    /import\("@\/lib\/webmcp\/publicTools"\)/,
  );
  assert.match(
    readFileSync("app/webmcp-pages.json/route.ts", "utf8"),
    /process.env.VERCEL_ENV !== "preview"/,
  );
});

test("endpoint Preview déterministe et fermé hors Preview", async () => {
  const { GET } = await import("../app/webmcp-pages.json/route.ts");
  const previous = process.env.VERCEL_ENV;
  try {
    for (const environment of ["production", "development", "preview"]) {
      process.env.VERCEL_ENV = environment;
      const response = GET();
      assert.equal(response.status, environment === "preview" ? 200 : 404);
      if (environment === "preview") {
        assert.deepEqual(await response.json(), { pages: publicPageCatalog() });
      } else {
        assert.equal(await response.text(), "");
      }
    }
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previous;
  }
});
