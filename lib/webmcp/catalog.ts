import { type AppLocale, routing } from "@/i18n/routing";
import { canonicalPagePath } from "@/lib/sitePageCatalog";

// Liste volontairement plus étroite que le sitemap : aucune pièce ni archive.
const PUBLIC_SLUGS = ["index", "contact", "link"] as const;

export function publicPageCatalog() {
  return routing.locales.flatMap((locale) =>
    PUBLIC_SLUGS.map((slug) => ({
      locale,
      path: canonicalPagePath(slug, locale),
    })),
  );
}

export function isPublicToolRoute(pathname: string) {
  // Les chemins internes localisés peuvent précéder la réécriture Next.
  return routing.locales.some((locale: AppLocale) =>
    PUBLIC_SLUGS.some(
      (slug) =>
        pathname === canonicalPagePath(slug, locale) ||
        pathname ===
          `/${locale}/${slug === "index" ? "" : slug}`.replace(/\/$/, ""),
    ),
  );
}
