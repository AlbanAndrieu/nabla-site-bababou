import { expect, test } from "@playwright/test";
import {
	homeAudienceCards,
	homeAudienceCopy,
} from "../lib/homeAudienceCopy.mjs";
import { isHomePreviewPath } from "../lib/homePreviewSeoPolicy.mjs";

const locales = [
	{ code: "fr", home: "/home-preview", fathers: "/abduction" },
	{ code: "en", home: "/en/home-preview", fathers: "/en/abduction" },
	{ code: "de", home: "/de/home-preview", fathers: "/de/abduction" },
	{ code: "no", home: "/no/home-preview", fathers: "/no/abduction" },
] as const;

test("both public review surfaces remain non-indexable and private", async ({
	request,
}) => {
	for (const locale of locales) {
		for (const path of [locale.home, locale.fathers]) {
			const r = await request.get(path);
			expect(r.status(), path).toBe(200);
			expect(r.headers()["x-robots-tag"] ?? "", path).toMatch(
				/noindex.*nofollow.*nosnippet/i,
			);
			// Local `next dev` forces "no-store"; built servers must also send "private".
			const devServer = !process.env.CI && !process.env.BASE_URL?.trim();
			expect(r.headers()["cache-control"] ?? "", path).toMatch(
				devServer ? /no-store/i : /private.*no-store/i,
			);
		}
	}
});

test("sitemap contains no private homepage review routes", async ({
	request,
}) => {
	const res = await request.get("/sitemap.xml");
	expect(res.status()).toBe(200);
	const xml = await res.text();
	for (const loc of [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
		(x) => x[1],
	)) {
		const path = new URL(loc).pathname;
		expect(isHomePreviewPath(path), loc).toBe(false);
		expect(path, loc).not.toMatch(/\/abduction\/?$/);
	}
});

test("explicit French preview alias keeps its canonical redirect", async ({
	request,
}) => {
	const res = await request.get("/fr/home-preview", { maxRedirects: 0 });
	expect(res.status()).toBe(307);
	expect(new URL(res.headers().location, "https://bababou.com").pathname).toBe(
		"/home-preview",
	);
});

for (const { code, home, fathers } of locales) {
	test(`${code} child homepage: native copy, seven cards, no duplicate sections, valid anchors`, async ({
		page,
	}) => {
		const r = await page.goto(home);
		expect(r?.status()).toBe(200);
		const c = homeAudienceCopy(code).child;
		await expect(page.locator("html")).toHaveAttribute("lang", code);
		await expect(page.locator("main#main-content h1")).toHaveText(c.title);
		await expect(page.locator("#preview-opening h3")).toHaveText(c.greeting);
		await expect(page.locator("#preview-opening")).toContainText(c.opening);
		// Les cartes portent le contenu : aucune section ne les double.
		await expect(
			page.locator(
				"#preview-letter, #preview-hope, #preview-journey, #preview-identity",
			),
		).toHaveCount(0);
		await expect(
			page.locator("#preview-people, a[href='#preview-people']"),
		).toHaveCount(0);
		await expect(
			page.locator(
				`#preview-story-gallery a[href="${code === "fr" ? "" : "/" + code}/people-contacted"]`,
			),
		).toHaveCount(1);
		await expect(
			page.locator(
				'#preview-story-gallery img[src$="/assets/people-contacted-europe.avif"]',
			),
		).toHaveCount(1);
		await expect(
			page.locator("#preview-footer, #preview-resources"),
		).toHaveCount(0);
		await expect(page.locator('main a[href$="feed.xml"]')).toHaveCount(0);
		await expect(page.locator("#preview-story-gallery li")).toHaveCount(7);
		await expect(page.locator("#preview-story-gallery img")).toHaveCount(7);
		// Carte ID (approbation du propriétaire, 13/12/2026) : image du passeport + identifiant + texte historique.
		const idCard = page.locator("#preview-story-gallery li").last();
		await expect(
			idCard.locator('img[src$="/assets/passport-fr-bababou-4.png"]'),
		).toHaveCount(1);
		await expect(idCard.locator("h3")).toContainText("14CV32249");
		await expect(idCard).toContainText(
			homeAudienceCards(code, "child")[6].description.split("\n")[0],
		);
		await expect(
			page
				.locator("#preview-story-gallery li")
				.first()
				.locator('a[href="https://en.wikipedia.org/wiki/Child_abduction"]'),
		).toHaveCount(1);
		await expect(page.locator(`a[href="${fathers}"]`).first()).toBeVisible();
		await expect(page.locator('a[href="mailto:aa@bababou.com"]')).toHaveCount(
			1,
		);
		await expect(
			page.locator(
				`main a[href="${code === "fr" ? "" : "/" + code}/people-contacted"]`,
			),
		).toHaveCount(1);
		await expect(page.locator("main#main-content")).not.toContainText(
			/14CV(?!32249)[0-9]+/,
		);
		const broken = await page
			.locator("main [aria-labelledby]")
			.evaluateAll((nodes) =>
				nodes.flatMap((node) =>
					(node.getAttribute("aria-labelledby") ?? "")
						.split(/\s+/)
						.filter((id) => id && !document.getElementById(id)),
				),
			);
		expect(broken).toEqual([]);
		for (const card of homeAudienceCards(code, "child").filter(
			(card) => card.href,
		)) {
			await expect(
				page.locator(`#preview-story-gallery a[href="${card.href}"]`),
			).toHaveCount(1);
		}
	});
	test(`${code} parent page: native resources, seven cards and disclosure`, async ({
		page,
	}) => {
		const r = await page.goto(fathers);
		expect(r?.status()).toBe(200);
		const c = homeAudienceCopy(code).fathers;
		await expect(page.locator("html")).toHaveAttribute("lang", code);
		await expect(page.locator("main#main-content h1")).toHaveText(c.title);
		await expect(page.locator("#child-abduction")).toContainText(
			c.abductionTitle,
		);
		await expect(page.locator("#translators")).toContainText(c.norwegianTitle);
		await expect(page.locator("#translators")).toContainText(c.germanTitle);
		await expect(page.locator("#abduction-cards li")).toHaveCount(7);
		await expect(page.locator("#abduction-cards img")).toHaveCount(7);
		await expect(page.locator("#preview-associations li")).toHaveCount(3);
		await expect(
			page
				.locator('a[href="https://en.wikipedia.org/wiki/Child_abduction"]')
				.first(),
		).toBeVisible();
		await expect(
			page.locator('a[href="mailto:aa@bababou.com"]').first(),
		).toBeVisible();
		await expect(
			page.locator('a[href="/for-fathers.html"]').first(),
		).toBeVisible();
		await expect(page.locator("#identity-notice")).toContainText(
			c.identityTitle,
		);
		const notice = page.locator("#documents-notice details");
		await notice.locator("summary").click();
		await expect(notice).toHaveAttribute("open", "");
		await expect(notice).toContainText(c.noticeText);
	});

	test(`${code} print keeps the review cards together without site controls`, async ({
		page,
	}) => {
		const surfaces = [
			{ path: home, gallery: "#preview-story-gallery", count: 7 },
			{ path: fathers, gallery: "#abduction-cards", count: 7 },
		];

		for (const { path, gallery, count } of surfaces) {
			await page.emulateMedia({ media: "screen", colorScheme: "dark" });
			await page.goto(path);
			await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
			const print = page.locator("[data-site-print-control]");
			const footer = page.getByRole("contentinfo");
			await expect(print).toBeVisible();
			await expect(footer).toBeVisible();

			await page.emulateMedia({ media: "print", colorScheme: "dark" });
			await expect(print).toBeHidden();
			await expect(footer).toBeHidden();
			await expect(page.locator("main h1")).toBeVisible();
			await expect(page.locator("body")).toHaveCSS(
				"background-color",
				"rgb(255, 255, 255)",
			);

			const cards = page.locator(gallery).getByRole("listitem");
			await expect(cards).toHaveCount(count);
			const breakPolicies = await cards.evaluateAll((items) =>
				items.map((item) => getComputedStyle(item).breakInside),
			);
			expect(breakPolicies, path).toEqual(Array(count).fill("avoid"));
		}
	});
}

test("seven child illustrations and seven parent illustrations load from local assets", async ({
	page,
}) => {
	for (const [url, container, count] of [
		["/home-preview", "#preview-story-gallery", 7],
		["/abduction", "#abduction-cards", 7],
	] as const) {
		await page.goto(url);
		const images = page.locator(container + " img");
		await expect(images).toHaveCount(count);
		for (const img of await images.all()) {
			const source = await img.getAttribute("src");
			expect(source).toBeTruthy();
			const resolved = new URL(source!, page.url());
			expect(resolved.origin).toBe(new URL(page.url()).origin);
			expect(resolved.pathname).toMatch(
				/^\/assets\/[a-z0-9._-]+\.(?:svg|png|jpe?g|webp|avif)$/i,
			);
			expect(resolved.search).toBe("");
			await img.scrollIntoViewIfNeeded();
			await expect
				.poll(() =>
					img.evaluate(
						(node) =>
							node instanceof HTMLImageElement &&
							node.complete &&
							node.naturalWidth > 0,
					),
				)
				.toBe(true);
		}
		await expect(
			page.locator(container + " [data-gallery-media-fallback='error']"),
		).toHaveCount(0);
	}
});

test("homepage language switcher preserves the selected audience", async ({
	page,
}) => {
	await page.goto("/home-preview");
	await page.locator('#route-header-locale a[lang="de"]').click();
	await expect(page).toHaveURL(/\/de\/home-preview$/);
	await expect(page.locator("main#main-content h1")).toHaveText(
		homeAudienceCopy("de").child.title,
	);
	await page.goto("/abduction");
	await page.locator('#route-header-locale a[lang="no"]').click();
	await expect(page).toHaveURL(/\/no\/abduction$/);
	await expect(page.locator("main#main-content h1")).toHaveText(
		homeAudienceCopy("no").fathers.title,
	);
});

test("both pages support keyboard focus, responsive widths and print controls", async ({
	page,
}) => {
	for (const path of ["/home-preview", "/abduction"]) {
		await page.goto(path);
		await page.keyboard.press("Tab");
		await expect(
			page.locator('a.skip-to-main[href="#main-content"]'),
		).toBeFocused();
		for (const width of [320, 375, 768, 1280]) {
			await page.setViewportSize({ width, height: 800 });
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth > window.innerWidth + 1,
			);
			expect(overflow, path + " " + width).toBe(false);
		}
		const print = page.getByRole("button", {
			name: "Imprimer / Enregistrer en PDF",
		});
		await expect(print).toBeVisible();
	}
});
