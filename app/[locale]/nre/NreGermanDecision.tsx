import { getTranslations } from "next-intl/server";

import type { AppLocale } from "@/i18n/routing";
import styles from "./page.module.css";

/** Owner's statement of 23 December 2026; no document is linked or verified. */
export default async function NreGermanDecision({
  locale,
}: {
  locale: AppLocale;
}) {
  const t = await getTranslations({
    locale,
    namespace: "nrePage.germanDecision",
  });
  return (
    <section
      className={styles.section}
      aria-labelledby="german-decision-heading"
    >
      <h2 id="german-decision-heading">{t("heading")}</h2>
      <p>{t("refusal")}</p>
      <p>{t("lawyer")}</p>
    </section>
  );
}
