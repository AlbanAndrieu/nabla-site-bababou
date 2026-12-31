import path from "node:path";
import { fileURLToPath } from "node:url";
import { routing } from "../i18n/routing";
import { LEGACY_HTML_REDIRECT_SLUGS } from "../lib/mainContentRoute.mjs";
import { POLICY_PAGE_SLUGS } from "../lib/policyPages";
import {
	localizedPolicyIndexPath,
	localizedPolicyPath,
} from "../lib/policyRoutePaths";
import { canonicalPagePath, SEO_PAGE_SLUGS } from "../lib/sitePageCatalog";
import {
	buildUxRouteInventory,
	type RouteVariant,
} from "./lib/uxRouteInventory";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

export function bababouUxRouteInventory(root = ROOT) {
	const publicPaths = new Map<string, RouteVariant[]>();
	// These public information pages lead toward controlled evidence/document flows.
	// Keep them in the inventory, but never expand them into an unattended visit list.
	const accessBoundaries = new Set([
		"evidence-access",
		"central-authorities-documents",
	]);
	for (const slug of SEO_PAGE_SLUGS) {
		if (accessBoundaries.has(slug)) continue;
		publicPaths.set(
			`/[locale]/${slug}`,
			routing.locales.map((locale) => ({
				locale,
				path: canonicalPagePath(slug, locale),
			})),
		);
	}
	publicPaths.set(
		"/[locale]/policy",
		routing.locales.map((locale) => ({
			locale,
			path: localizedPolicyIndexPath(locale),
		})),
	);
	publicPaths.set(
		"/[locale]/policy/[policy]",
		POLICY_PAGE_SLUGS.flatMap((slug) =>
			routing.locales.map((locale) => ({
				locale,
				path: localizedPolicyPath(slug, locale),
			})),
		),
	);
	return buildUxRouteInventory({
		root,
		locales: routing.locales,
		publicPaths,
		manualReasons: {
			"/": "approved-legacy-home-preserved",
			"/[locale]": "react-home-cutover-not-assumed",
			"/[locale]/home-preview": "review-only",
			"/[locale]/central-authorities-documents": "document-access-boundary",
			"/[locale]/evidence-access": "document-access-boundary",
			"/[locale]/success": "transaction-flow",
			"/[locale]/cancel": "transaction-flow",
			"/[locale]/test": "test-flow",
		},
		legacyRedirectAliases: LEGACY_HTML_REDIRECT_SLUGS.map(
			(slug) => `/${slug}.html`,
		),
	});
}

if (
	process.argv[1] &&
	path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	process.stdout.write(
		`${JSON.stringify(bababouUxRouteInventory(), null, 2)}\n`,
	);
}
