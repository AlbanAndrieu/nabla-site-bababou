import assert from "node:assert/strict";
import {
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
	buildUxRouteInventory,
	scanPageTemplates,
} from "../scripts/lib/uxRouteInventory";
import { bababouUxRouteInventory } from "../scripts/ux-route-inventory";

test("inventory covers every native template and four locales without assuming receipt", () => {
	const inventory = bababouUxRouteInventory();
	assert.deepEqual(inventory.locales, ["fr", "en", "de", "no"]);
	assert.deepEqual(
		inventory.routes.map((route) => route.template),
		scanPageTemplates(process.cwd()),
	);
	const contact = inventory.routes.find(
		(route) => route.template === "/[locale]/contact",
	);
	assert.deepEqual(
		contact?.variants.map((row) => row.path),
		["/contact", "/en/contact", "/de/contact", "/no/contact"],
	);
	assert.equal(inventory.reception, "NOT_RUN");
	assert.ok(
		inventory.routes.every((route) =>
			route.variants.every((row) => row.status === "NOT_RUN"),
		),
	);
	assert.equal(inventory.legacy.pathsFromDiskExposed, false);
});

test("home cutover, access boundaries and noncanonical review pages are manual", () => {
	const inventory = bababouUxRouteInventory();
	for (const template of [
		"/",
		"/[locale]",
		"/[locale]/home-preview",
		"/[locale]/evidence-access",
		"/[locale]/central-authorities-documents",
		"/[locale]/success",
		"/[locale]/test",
	]) {
		const row = inventory.routes.find((route) => route.template === template);
		assert.ok(row, template);
		assert.equal(row.review, "manual", template);
		assert.ok(row.variants.every((variant) => variant.path === null));
	}
	const detail = inventory.routes.find(
		(route) => route.template === "/[locale]/policy/[policy]",
	);
	assert.ok(
		detail?.variants.some(
			(variant) => variant.path === "/de/policy/privacy_policy",
		),
	);
});

test("new dynamic routes and unknown templates remain manual, legacy file names are not exported", () => {
	const root = mkdtempSync(path.join(os.tmpdir(), "ux-inventory-"));
	try {
		for (const file of [
			"app/[locale]/approved/page.tsx",
			"app/[locale]/new/[key]/page.tsx",
			"public/sample-sensitive-name.html",
			"public/private/hidden-synthetic.html",
		]) {
			const target = path.join(root, file);
			mkdirSync(path.dirname(target), { recursive: true });
			writeFileSync(target, "synthetic-only");
		}
		symlinkSync(path.join(root, "public"), path.join(root, "app/link"));
		const inventory = buildUxRouteInventory({
			root,
			locales: ["fr", "en"],
			publicPaths: new Map([
				[
					"/[locale]/approved",
					[
						{ locale: "fr", path: "/approved" },
						{ locale: "en", path: "/en/approved" },
					],
				],
			]),
		});
		assert.equal(inventory.routes.length, 2);
		assert.equal(inventory.legacy.htmlFileCount, 1);
		assert.doesNotMatch(
			JSON.stringify(inventory),
			/sample-sensitive-name|synthetic-only/,
		);
		assert.ok(
			inventory.routes
				.find((row) => row.template === "/[locale]/new/[key]")
				?.variants.every((row) => row.path === null),
		);
		assert.throws(
			() =>
				buildUxRouteInventory({
					root,
					locales: ["fr"],
					publicPaths: new Map([
						["/[locale]/missing", [{ locale: "fr", path: "/missing" }]],
					]),
				}),
			/template missing/,
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
