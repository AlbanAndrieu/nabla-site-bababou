import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
	buildSiteSearchIndex,
	PUBLIC_SEARCH_ROUTES,
} from "../lib/siteSearch.ts";
import { searchSitePages } from "../lib/siteSearchQuery.ts";

test("search projects the same fixed public navigation routes in all four locales", async () => {
	assert.deepEqual(PUBLIC_SEARCH_ROUTES, [
		"contact",
		"link",
		"email",
		"central-authorities",
		"nre",
	]);
	for (const locale of ["fr", "en", "de", "no"] as const) {
		const messages = JSON.parse(
			await readFile(
				new URL(`../messages/site/${locale}.json`, import.meta.url),
				"utf8",
			),
		);
		const pages = messages.site.search.pages;
		assert.deepEqual(Object.keys(pages), [...PUBLIC_SEARCH_ROUTES]);
		const index = buildSiteSearchIndex(
			locale,
			(slug, field) => pages[slug][field],
		);
		for (const page of index) {
			assert.ok(page.title && page.description);
			assert.deepEqual(page.sections, []);
			assert.equal(
				page.href,
				`${locale === "fr" ? "" : `/${locale}`}/${page.slug}`,
			);
		}
		assert.ok(
			searchSitePages(index, pages.contact.title).some(({ href }) =>
				href.endsWith("/contact"),
			),
		);
	}
});

test("Alban search matching handles accents, multi-word queries and empty input", () => {
	const index = [
		{
			slug: "contact" as const,
			href: "/contact",
			title: "Coordonnées",
			description: "Contact public",
			sections: [],
		},
	];
	assert.equal(
		searchSitePages(index, "  COORDONNEES public ")[0]?.href,
		"/contact",
	);
	assert.deepEqual(searchSitePages(index, "coordonnees unavailable"), []);
	assert.deepEqual(searchSitePages(index, " "), []);
});

test("search is local-only, bounded and closes with the first Escape", async () => {
	const source = await readFile(
		new URL("../components/SiteSearch.tsx", import.meta.url),
		"utf8",
	);
	assert.match(source, /event\.key !== "Escape"/);
	assert.match(source, /dialog\.current\?\.close\(\)/);
	assert.match(source, /opener\.current\?\.focus\(\)/);
	assert.match(source, /maxLength=\{200\}/);
	assert.match(source, /prefetch=\{false\}/);
	assert.doesNotMatch(source, /\bfetch\(|localStorage|sendBeacon|\/api\//);
});

test("search pointer activation restores focus to its explicit trigger", async () => {
	const source = await readFile(
		new URL("../components/SiteSearch.tsx", import.meta.url),
		"utf8",
	);
	assert.match(source, /open\(event\.currentTarget\)/);
	assert.match(source, /trigger \?\?/);
	assert.match(source, /opener\.current\?\.focus\(\)/);
});
