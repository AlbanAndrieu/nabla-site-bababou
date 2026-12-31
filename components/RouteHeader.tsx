"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ThemeControl } from "@/components/SiteDisplayControls";
import SiteSearch from "@/components/SiteSearch";
import Container from "@/components/ui/Container";
import Icon from "@/components/ui/Icon";
import { type AppLocale, routing } from "@/i18n/routing";
import { hasMainContentRoute } from "@/lib/mainContentRoute.mjs";
import { canonicalPagePath } from "@/lib/sitePageCatalog";
import styles from "./RouteHeader.module.css";

export const ROUTE_HEADER_LANGUAGE_SWITCHER_ENABLED =
	process.env.NEXT_PUBLIC_ENABLE_LOCALE_SWITCHER !== "false";

const LANGUAGE_NAMES: Record<AppLocale, string> = {
	fr: "Français",
	en: "English",
	de: "Deutsch",
	no: "Norsk",
};

function routeParts(pathname: string) {
	const parts = pathname.split("/").filter(Boolean);
	if (routing.locales.some((locale) => locale === parts[0])) parts.shift();
	// Only the final segment can carry the legacy HTML extension.
	// Preserve parent directory names when constructing localized routes.
	if (parts.length > 0) {
		parts[parts.length - 1] = parts[parts.length - 1].replace(/\.html$/, "");
	}
	return parts;
}

function localizedPath(locale: string, parts: string[]) {
	const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
	const suffix = parts.length ? `/${parts.join("/")}` : "";
	return `${prefix}${suffix}` || "/";
}

function parentLabel(segment: string) {
	return segment
		.replace(/-/g, " ")
		.replace(/^./, (letter) => letter.toUpperCase());
}

export default function RouteHeader() {
	const locale = useLocale() as AppLocale;
	const t = useTranslations("site");
	const pathname = usePathname();
	const parts = routeParts(pathname);
	// The localized public homepage also has a main landmark when cutover is active.
	// Before cutover, locale roots redirect to the legacy HTML page.
	const hasMainContent = hasMainContentRoute(parts) || parts.length === 0;
	const showLanguageSwitcher = ROUTE_HEADER_LANGUAGE_SWITCHER_ENABLED;

	const parentParts = parts.slice(0, -1);
	const parentSegment = parentParts.at(-1);
	const homeHref =
		locale === routing.defaultLocale
			? canonicalPagePath("index", locale)
			: localizedPath(locale, []);
	const parentHref = parentParts.length
		? localizedPath(locale, parentParts)
		: null;

	const targetParts = [...parts];
	if (pathname.endsWith(".html") && targetParts.length) {
		targetParts[targetParts.length - 1] += ".html";
	}

	return (
		<header className={styles.header}>
			{hasMainContent ? (
				<a className="skip-to-main" href="#main-content">
					{t("skipToMainContent")}
				</a>
			) : null}
			<Container className={styles.inner}>
				{parentHref && parentSegment ? (
					<nav className={styles.nav} aria-label={t("breadcrumbLabel")}>
						<Link className={styles.parent} href={parentHref}>
							<Icon name="arrow-left" />
							<span>{parentLabel(parentSegment)}</span>
						</Link>
					</nav>
				) : null}
				<div className={styles.utilities}>
					<SiteSearch key={locale} locale={locale} />
					<a
						className={styles.utility}
						href="/feed.xml"
						aria-label={t("rssFeedAria")}
						title={t("rssFeedAria")}
					>
						<Icon name="rss" />
						<span>RSS</span>
					</a>
					<Link
						className={styles.utility}
						href={homeHref}
						aria-label={t("home")}
						title={t("home")}
						prefetch={false}
						aria-current={parts.length === 0 ? "page" : undefined}
					>
						<Icon name="home" />
						<span>{t("home")}</span>
					</Link>
					{showLanguageSwitcher ? (
						<nav
							id="route-header-locale"
							className={styles.languages}
							aria-label={t("switchLanguage")}
						>
							{routing.locales.map((supportedLocale) => (
								<Link
									key={supportedLocale}
									href={localizedPath(supportedLocale, targetParts)}
									prefetch={false}
									lang={supportedLocale}
									hrefLang={supportedLocale}
									aria-current={locale === supportedLocale ? "true" : undefined}
									className={styles.language}
									title={LANGUAGE_NAMES[supportedLocale]}
								>
									<span aria-hidden="true">
										{supportedLocale.toUpperCase()}
									</span>
									<span className={styles.srOnly}>
										{LANGUAGE_NAMES[supportedLocale]}
									</span>
								</Link>
							))}
						</nav>
					) : null}
					<ThemeControl />
				</div>
			</Container>
		</header>
	);
}
