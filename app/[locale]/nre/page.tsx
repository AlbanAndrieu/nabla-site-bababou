import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import TopAnchor from "@/components/TopAnchor";
import Container from "@/components/ui/Container";
import { type AppLocale, routing } from "@/i18n/routing";
import { loadNreLegacyRows } from "@/lib/nreLegacyData";
import { localizedPageMetadata } from "@/lib/siteSocialMetadata";
import NreEvidenceRegister from "./NreEvidenceRegister";
import NreGermanDecision from "./NreGermanDecision";
import NreHistory from "./NreHistory";
import styles from "./page.module.css";
import { NreAdvocacy, NreHero, type NrePageCopy } from "./sections";

// Public editorial data is versioned with the deployment; no request-time SSR required.
export const dynamic = "force-static";

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/nre">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "nrePage" });
  return localizedPageMetadata(
    "nre",
    locale,
    t("meta.title"),
    t("meta.description"),
  );
}

export default async function NrePage({ params }: PageProps<"/[locale]/nre">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const [messages, rows] = await Promise.all([
    getMessages({ locale }),
    loadNreLegacyRows(locale as AppLocale),
  ]);
  const copy = messages.nrePage as unknown as NrePageCopy;

  return (
    <>
      <TopAnchor />
      <main id="main-content" className={styles.page}>
        <Container>
          <NreHero copy={copy} />
          <NreAdvocacy copy={copy} />
          <NreGermanDecision locale={locale as AppLocale} />
          <NreEvidenceRegister copy={copy} locale={locale as AppLocale} />
          <NreHistory
            copy={copy}
            legacyRows={rows}
            locale={locale as AppLocale}
            buildDate={new Date().toISOString()}
          />
        </Container>
      </main>
    </>
  );
}
