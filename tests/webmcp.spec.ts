import { expect, type Page, type Request, test } from "@playwright/test";

/**
 * BB-12 reception with a synthetic `window.toolManager`: no browser ships the
 * API by default, so this proves our side of the contract, not the browser's.
 * The endpoint exists on Preview builds only; it decides which half applies.
 */
type Registered = {
  name: string;
  aborted: () => boolean;
  execute: (input: object) => Promise<unknown>;
};
type ToolWindow = Window & { registeredTools: Registered[] };

const ENDPOINT = "/webmcp-pages.json";
const EXCLUDED = ["/home-preview", "/abduction", "/nre", "/en/nre"];

async function installToolManager(page: Page) {
  await page.addInitScript(() => {
    const tools: Registered[] = [];
    Object.assign(window, {
      registeredTools: tools,
      toolManager: {
        registerTool(
          tool: Pick<Registered, "name" | "execute">,
          { signal }: { signal: AbortSignal },
        ) {
          tools.push({
            name: tool.name,
            aborted: () => signal.aborted,
            execute: (input) => tool.execute(input),
          });
        },
      },
    });
  });
}

const activeTools = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as ToolWindow).registeredTools
      .filter((tool) => !tool.aborted())
      .map((tool) => tool.name),
  );

const callTool = (page: Page, input: object = {}) =>
  page.evaluate((value) => {
    const tool = (window as unknown as ToolWindow).registeredTools.find(
      (candidate) => !candidate.aborted(),
    );
    return tool?.execute(value);
  }, input);

function captureEndpoint(page: Page) {
  const requests: Request[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === ENDPOINT) requests.push(request);
  });
  return requests;
}

/** Effects have run and any dynamic import has settled. */
async function openHydrated(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

test.describe("WebMCP public tools", () => {
  let preview = false;
  test.beforeAll(async ({ request }) => {
    preview = (await request.get(ENDPOINT)).status() === 200;
  });

  // No localized home yet: "/" stays canonical in every language.
  for (const [path, locale, pages] of [
    ["/contact", "fr", ["/", "/contact", "/link"]],
    ["/en/contact", "en", ["/", "/en/contact", "/en/link"]],
  ] as const) {
    test(`${path} exposes one anonymous read-only tool on Preview`, async ({
      page,
      context,
      baseURL,
    }) => {
      test.skip(!preview, "Preview build only");
      await context.addCookies([
        { name: "synthetic", value: "1", url: baseURL ?? "" },
      ]);
      await installToolManager(page);
      const requests = captureEndpoint(page);
      await openHydrated(page, path);

      await expect.poll(() => activeTools(page)).toEqual(["list_public_pages"]);
      expect(requests).toHaveLength(0);

      expect(await callTool(page, { path: "/nre" })).toEqual({
        available: false,
        pages: [],
      });
      expect(requests).toHaveLength(0);

      expect(await callTool(page)).toEqual({
        available: true,
        pages: pages.map((target) => ({ locale, path: target })),
      });
      expect(requests).toHaveLength(1);
      const headers = await requests[0].allHeaders();
      expect(requests[0].method()).toBe("GET");
      expect(Object.keys(headers)).not.toContain("cookie");
      expect(Object.keys(headers)).not.toContain("authorization");
    });
  }

  test("a blocked or refused read stays unavailable", async ({ page }) => {
    test.skip(!preview, "Preview build only");
    await installToolManager(page);
    await openHydrated(page, "/contact");
    await expect.poll(() => activeTools(page)).toHaveLength(1);
    const unavailable = { available: false, pages: [] };
    for (const status of [401, 403, 404]) {
      await page.route(`**${ENDPOINT}`, (route) => route.fulfill({ status }));
      expect(await callTool(page)).toEqual(unavailable);
      await page.unroute(`**${ENDPOINT}`);
    }
    await page.route(`**${ENDPOINT}`, (route) => route.abort());
    expect(await callTool(page)).toEqual(unavailable);
  });

  test("client navigation to an excluded route withdraws the tool", async ({
    page,
  }) => {
    test.skip(!preview, "Preview build only");
    await installToolManager(page);
    await openHydrated(page, "/contact");
    await expect.poll(() => activeTools(page)).toHaveLength(1);
    // Next synchronises usePathname with the native History API.
    await page.evaluate(() => window.history.pushState(null, "", "/nre"));
    await expect.poll(() => activeTools(page)).toEqual([]);
  });

  test("excluded routes never register a tool", async ({ page }) => {
    await installToolManager(page);
    const requests = captureEndpoint(page);
    for (const path of EXCLUDED) {
      await openHydrated(page, path);
      expect(await activeTools(page), path).toEqual([]);
    }
    expect(requests).toHaveLength(0);
  });

  test("outside Preview the endpoint and the tool stay closed", async ({
    page,
    request,
  }) => {
    test.skip(preview, "Production build only");
    expect((await request.get(ENDPOINT)).status()).toBe(404);
    await installToolManager(page);
    await openHydrated(page, "/contact");
    expect(await activeTools(page)).toEqual([]);
  });

  test("a browser without the API is unaffected", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const requests = captureEndpoint(page);
    await openHydrated(page, "/contact");
    expect(requests).toHaveLength(0);
    expect(errors).toEqual([]);
  });
});
