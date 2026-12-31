import type { AppLocale } from "@/i18n/routing";
import { canonicalPagePath, type SeoPageSlug } from "@/lib/sitePageCatalog";

type SearchCopy = { title: string; description: string };
export type SiteSearchSection = SearchCopy & { anchor: string; href: string };
export type SiteSearchPage = SearchCopy & {
	slug: SeoPageSlug;
	href: string;
	sections: SiteSearchSection[];
};

// Explicit public navigation metadata only. Never enumerate document stores,
// case records, homepage exceptions, previews, access routes or submissions.
export const PUBLIC_SEARCH_ROUTES = [
	"contact",
	"link",
	"email",
	"central-authorities",
	"nre",
] as const satisfies readonly SeoPageSlug[];

type SearchRoute = (typeof PUBLIC_SEARCH_ROUTES)[number];

export function buildSiteSearchIndex(
	locale: AppLocale,
	copy: (slug: SearchRoute, field: keyof SearchCopy) => string,
): SiteSearchPage[] {
	return PUBLIC_SEARCH_ROUTES.map((slug) => ({
		slug,
		href: canonicalPagePath(slug, locale),
		title: copy(slug, "title"),
		description: copy(slug, "description"),
		sections: [],
	}));
}
