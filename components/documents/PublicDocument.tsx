import type { AppLocale } from "@/i18n/routing";
import { publicDocumentLabels } from "@/lib/publicDocumentLabels";
import { assertPublicProjection } from "@/scripts/documents/contracts.mjs";
import styles from "./PublicDocument.module.css";

type Block =
  | { type: "paragraph" | "quote" | "redaction"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; header: string[]; rows: string[][] };

type Projection = {
  publicRef: string;
  lang: AppLocale;
  title: string;
  documentType: string;
  documentDate: string | null;
  datePrecision: "day" | "month" | "year" | "unknown";
  rendition: "integrale" | "caviardee";
  revision: number;
  sections: {
    id: string;
    level: number;
    heading: string | null;
    blocks: Block[];
  }[];
};

const DATE_FORMATS = {
  day: { year: "numeric", month: "long", day: "numeric" },
  month: { year: "numeric", month: "long" },
  year: { year: "numeric" },
} as const;

/** Texte échappé par React ; `[████ — motif]` devient un marqueur lisible à voix haute. */
function Inline({ text, redacted }: { text: string; redacted: string }) {
  return text.split(/(\[█+[^\]]*\])/).map((part, index) => {
    const marker = /^\[█+(?:\s*—\s*)?([^\]]*)\]$/.exec(part);
    if (!marker) return part;
    const reason = marker[1].trim();
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: texte figé, jamais réordonné.
      <span key={index} className={styles.redaction}>
        <span aria-hidden="true">████{reason && " — "}</span>
        <span className={styles.visuallyHidden}>
          {redacted}
          {reason && " : "}
        </span>
        {reason}
      </span>
    );
  });
}

function DocumentBlock({ block, lang }: { block: Block; lang: AppLocale }) {
  const labels = publicDocumentLabels[lang];
  const inline = (text: string) => (
    <Inline text={text} redacted={labels.redacted} />
  );
  switch (block.type) {
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List>
          {block.items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: contenu figé.
            <li key={index}>{inline(item)}</li>
          ))}
        </List>
      );
    }
    case "table":
      return (
        // Zone défilante accessible au clavier sur petit écran.
        <section
          className={styles.tableScroll}
          aria-label={labels.table}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: défilement au clavier, WCAG 2.1.1.
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                {block.header.map((cell, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: contenu figé.
                  <th key={index} scope="col">
                    {inline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: contenu figé.
                <tr key={rowIndex}>
                  {row.map((cell, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: contenu figé.
                    <td key={index}>{inline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      );
    case "quote":
      return (
        <blockquote className={styles.quote}>{inline(block.text)}</blockquote>
      );
    default:
      return <p>{inline(block.text)}</p>;
  }
}

/**
 * BB-01 3.4 : affiche une projection publique validée. Une projection non conforme
 * fait échouer le rendu, donc la construction du site.
 */
export default function PublicDocument({
  projection,
  locale,
}: {
  projection: unknown;
  locale: AppLocale;
}) {
  const document = assertPublicProjection(projection) as Projection;
  const labels = publicDocumentLabels[locale];
  const date =
    document.documentDate && document.datePrecision !== "unknown"
      ? new Intl.DateTimeFormat(locale, {
          ...DATE_FORMATS[document.datePrecision],
          timeZone: "UTC",
        }).format(new Date(document.documentDate))
      : null;
  let level = 1;
  const headingId = (id: string) => `${document.publicRef}-${id}`;

  return (
    <article
      className={styles.document}
      lang={locale}
      aria-labelledby={headingId("title")}
    >
      <h1 id={headingId("title")} lang={document.lang}>
        {document.title}
      </h1>
      <dl className={styles.facts}>
        <dt>{labels.type}</dt>
        <dd>{labels.types[document.documentType]}</dd>
        <dt>{labels.date}</dt>
        <dd>
          {date ? (
            <time dateTime={document.documentDate ?? undefined}>{date}</time>
          ) : (
            labels.unknownDate
          )}
        </dd>
        <dt>{labels.language}</dt>
        <dd>
          {new Intl.DisplayNames(locale, { type: "language" }).of(
            document.lang,
          )}
        </dd>
        <dt>{labels.version}</dt>
        <dd>{document.revision}</dd>
        <dt>{labels.reference}</dt>
        <dd>{document.publicRef}</dd>
      </dl>
      {document.rendition === "caviardee" && (
        <p className={styles.notice}>{labels.redactedNotice}</p>
      )}
      <div lang={document.lang}>
        {document.sections.map((section) => {
          // Un titre ne saute jamais un niveau, même si la source le faisait.
          if (section.heading) level = Math.min(section.level, level + 1);
          const Heading = `h${level}` as "h2" | "h3" | "h4" | "h5" | "h6";
          return (
            <div key={section.id}>
              {section.heading && (
                <Heading id={headingId(section.id)}>
                  <Inline
                    text={section.heading}
                    redacted={publicDocumentLabels[document.lang].redacted}
                  />
                </Heading>
              )}
              {section.blocks.map((block, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: contenu figé.
                <DocumentBlock key={index} block={block} lang={document.lang} />
              ))}
            </div>
          );
        })}
      </div>
    </article>
  );
}
