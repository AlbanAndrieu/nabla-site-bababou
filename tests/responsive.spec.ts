import { expect, test } from "@playwright/test";

test.describe("Responsive Design Tests", () => {
	test("keeps the homepage usable across mobile, tablet and desktop", async ({
		page,
	}) => {
		const viewports = [
			{ width: 320, height: 568, name: "small-mobile" },
			{ width: 375, height: 667, name: "mobile" },
			{ width: 768, height: 1024, name: "tablet" },
			{ width: 1024, height: 768, name: "tablet-landscape" },
			{ width: 1920, height: 1080, name: "desktop" },
		] as const;
		let mobileBodyWidth = 0;
		let desktopBodyWidth = 0;

		for (const viewport of viewports) {
			await test.step(viewport.name, async () => {
				await page.setViewportSize({
					width: viewport.width,
					height: viewport.height,
				});
				await page.goto("/");

				await expect(page.locator("body")).toBeVisible();
				await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
					"content",
					/width=device-width/,
				);

				const { bodyWidth, fontSize, hasHorizontalScroll } =
					await page.evaluate(() => ({
						bodyWidth: document.body.offsetWidth,
						fontSize: Number.parseFloat(
							window.getComputedStyle(document.body).fontSize,
						),
						hasHorizontalScroll:
							document.documentElement.scrollWidth >
							document.documentElement.clientWidth,
					}));

				expect(fontSize).toBeGreaterThanOrEqual(12);
				expect(hasHorizontalScroll).toBeFalsy();

				if (viewport.name === "mobile") {
					mobileBodyWidth = bodyWidth;
				}

				if (viewport.name === "desktop") {
					desktopBodyWidth = bodyWidth;
				}
			});
		}

		expect(desktopBodyWidth).toBeGreaterThan(mobileBodyWidth);
	});
});

test.describe("Native Next chrome", () => {
	const viewports = [
		{ width: 320, height: 568, name: "small-mobile" },
		{ width: 375, height: 667, name: "mobile" },
		{ width: 768, height: 1024, name: "tablet" },
		{ width: 1024, height: 768, name: "tablet-landscape" },
		{ width: 1440, height: 900, name: "desktop" },
	] as const;
	const paths = ["/contact", "/de/contact", "/policy"] as const;

	for (const viewport of viewports) {
		test(`keeps controls and content usable on ${viewport.name}`, async ({
			page,
		}) => {
			await page.setViewportSize({
				width: viewport.width,
				height: viewport.height,
			});

			for (const path of paths) {
				await page.goto(path);
				await expect(page.locator("body")).toBeVisible();

				const viewportMetrics = await page.evaluate(() => ({
					clientWidth: document.documentElement.clientWidth,
					hasHorizontalScroll:
						document.documentElement.scrollWidth >
						document.documentElement.clientWidth,
				}));
				expect(
					viewportMetrics.hasHorizontalScroll,
					`${path} should not overflow horizontally on ${viewport.name}`,
				).toBe(false);

				const mainBox = await page.locator("main").first().boundingBox();
				expect(
					mainBox?.width ?? 0,
					`${path} main content should stay inside ${viewport.name}`,
				).toBeLessThanOrEqual(viewportMetrics.clientWidth);

				const languages = page.locator("#route-header-locale a");
				await expect(languages).toHaveCount(4);
				const controls = page.locator(
					// A closed native dialog contains controls that must not be visible.
					"header a:not(.skip-to-main):not(dialog *), header button:not(dialog *)",
				);
				for (const control of await controls.all()) {
					await expect(control).toBeVisible();
					const box = await control.boundingBox();
					expect(
						Math.min(box?.height ?? 0, box?.width ?? 0),
					).toBeGreaterThanOrEqual(44);
					expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
					expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
						viewportMetrics.clientWidth + 1,
					);
				}

				// Do not hide unexpected header regressions with a :visible filter.
				// Exercise the modal in its own state, including focus restoration.
				const searchTrigger = page.locator('header button[aria-haspopup="dialog"]');
				await expect(searchTrigger).toHaveCount(1);
				const searchDialog = page.locator("header dialog");
				await expect(searchDialog).toHaveCount(1);
				await expect(searchDialog).not.toBeVisible();
				await searchTrigger.click();
				await expect(searchDialog).toBeVisible();
				const searchInput = searchDialog.getByRole("searchbox");
				const closeSearch = searchDialog.getByRole("button");
				await expect(searchInput).toBeFocused();
				for (const control of [searchInput, closeSearch]) {
					await expect(control).toBeVisible();
					const box = await control.boundingBox();
					expect(Math.min(box?.height ?? 0, box?.width ?? 0)).toBeGreaterThanOrEqual(44);
					expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
					expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewportMetrics.clientWidth + 1);
				}
				await closeSearch.click();
				await expect(searchDialog).not.toBeVisible();
				await expect(searchTrigger).toBeFocused();

				const socialLinks = page.locator(
					'footer[role="contentinfo"] a.social-link',
				);
				const socialCount = await socialLinks.count();
				expect(socialCount).toBeGreaterThanOrEqual(2);
				for (let index = 0; index < socialCount; index += 1) {
					const link = socialLinks.nth(index);
					if (!(await link.isVisible())) continue;
					const box = await link.boundingBox();
					expect(
						Math.min(box?.width ?? 0, box?.height ?? 0),
						`${path} footer social control should be at least 44x44px`,
					).toBeGreaterThanOrEqual(44);
				}

				if (viewport.width <= 575.98) {
					const legalLink = page.locator("footer .footer-links a").first();
					await expect(legalLink).toBeVisible();
					const legalBox = await legalLink.boundingBox();
					expect(legalBox?.height ?? 0).toBeGreaterThanOrEqual(44);
				}

				if (path.endsWith("/contact")) {
					const contactCta = page.locator('a[href="#contact-details"]').first();
					await expect(contactCta).toBeVisible();
					const ctaBox = await contactCta.boundingBox();
					expect(
						ctaBox?.height ?? 0,
						`${path} contact CTA should be at least 44px high`,
					).toBeGreaterThanOrEqual(44);
					expect(ctaBox?.width ?? 0).toBeLessThanOrEqual(
						viewportMetrics.clientWidth,
					);

					const map = page.locator(".map-container iframe");
					await expect(map).toBeVisible();
					const mapBox = await map.boundingBox();
					expect(mapBox?.width ?? 0).toBeLessThanOrEqual(
						viewportMetrics.clientWidth,
					);
					expect(mapBox?.height ?? 0).toBeGreaterThanOrEqual(240);
				}
			}
		});
	}

	test("reflows at 200% text and honors reduced motion on small mobile", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 568 });
		await page.emulateMedia({ reducedMotion: "reduce" });

		for (const path of paths) {
			await page.goto(path);
			await page.locator("html").evaluate((element) => {
				element.style.setProperty("font-size", "200%", "important");
			});
			await expect(page.locator("body")).toBeVisible();
			await expect
				.poll(
					() =>
						page.evaluate(() =>
							Number.parseFloat(
								window.getComputedStyle(document.documentElement).fontSize,
							),
						),
					{ message: `${path} should honor 200% text sizing` },
				)
				.toBeGreaterThanOrEqual(32);

			const metrics = await page.evaluate(() => {
				const maxCssTimeMs = (value: string): number =>
					Math.max(
						0,
						...value.split(",").map((part) => {
							const trimmed = part.trim();
							if (trimmed.endsWith("ms")) return Number.parseFloat(trimmed);
							if (trimmed.endsWith("s")) {
								return Number.parseFloat(trimmed) * 1000;
							}
							return 0;
						}),
					);
				const motionTarget = document.querySelector(
					'a[href="#contact-details"], footer a.social-link',
				);
				const motionStyles = motionTarget
					? window.getComputedStyle(motionTarget)
					: null;
				return {
					clientWidth: document.documentElement.clientWidth,
					hasHorizontalScroll:
						document.documentElement.scrollWidth >
						document.documentElement.clientWidth,
					rootFontSize: Number.parseFloat(
						window.getComputedStyle(document.documentElement).fontSize,
					),
					scrollBehavior: window.getComputedStyle(document.documentElement)
						.scrollBehavior,
					transitionDurationMs: motionStyles
						? maxCssTimeMs(motionStyles.transitionDuration)
						: 0,
					animationDurationMs: motionStyles
						? maxCssTimeMs(motionStyles.animationDuration)
						: 0,
				};
			});

			expect(metrics.rootFontSize).toBeGreaterThanOrEqual(32);
			expect(
				metrics.hasHorizontalScroll,
				`${path} should reflow without horizontal scrolling at 200% text`,
			).toBe(false);
			expect(metrics.scrollBehavior).toBe("auto");
			expect(metrics.transitionDurationMs).toBeLessThanOrEqual(0.02);
			expect(metrics.animationDurationMs).toBeLessThanOrEqual(0.02);

			const mainBox = await page.locator("main").first().boundingBox();
			expect(mainBox?.width ?? 0).toBeLessThanOrEqual(metrics.clientWidth);
			await expect(page.locator("#route-header-locale")).toBeVisible();
		}
	});
});
