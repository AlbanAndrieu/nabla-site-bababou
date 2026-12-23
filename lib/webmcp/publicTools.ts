import type { AppLocale } from "@/i18n/routing";
import { publicPageCatalog } from "@/lib/webmcp/catalog";

export type PublicWebMcpTool = {
  name: string;
  naturalLanguageProperties: {
    title: string;
    description: string;
    inputSchema: object;
    outputSchema: object;
  };
  execute: (input: Record<string, unknown>) => Promise<unknown>;
};

type FetchJson = () => Promise<unknown>;

/** Lecture fixe et anonyme ; aucune redirection vers une origine tierce. */
export const fetchPublicJson: FetchJson = async () => {
  try {
    const response = await fetch("/webmcp-pages.json", {
      method: "GET",
      credentials: "omit",
      mode: "same-origin",
      redirect: "error",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
};

/** Champs et valeurs sont bornés : même une source altérée ne les élargit pas. */
export function projectPublicPages(payload: unknown, locale: AppLocale) {
  if (
    !payload ||
    typeof payload !== "object" ||
    !("pages" in payload) ||
    !Array.isArray(payload.pages)
  )
    return [];
  const rows = payload.pages;
  return publicPageCatalog().filter(
    (page) =>
      page.locale === locale &&
      rows.some(
        (row: unknown) =>
          row !== null &&
          typeof row === "object" &&
          "locale" in row &&
          "path" in row &&
          row.locale === page.locale &&
          row.path === page.path,
      ),
  );
}

export function buildPublicTools(
  locale: AppLocale,
  read: FetchJson = fetchPublicJson,
): PublicWebMcpTool[] {
  return [
    {
      name: "list_public_pages",
      naturalLanguageProperties: {
        title: "Pages publiques",
        description:
          "Liste les chemins canoniques publics approuvés, sans contenu personnel ni documents.",
        inputSchema: {
          type: "object",
          properties: {},
          additionalProperties: false,
        },
        outputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["available", "pages"],
          properties: {
            available: { type: "boolean" },
            pages: {
              type: "array",
              maxItems: 3,
              items: {
                type: "object",
                additionalProperties: false,
                required: ["locale", "path"],
                properties: {
                  locale: { type: "string" },
                  path: { type: "string" },
                },
              },
            },
          },
        },
      },
      async execute(input) {
        const unavailable = { available: false, pages: [] };
        if (
          !input ||
          typeof input !== "object" ||
          Array.isArray(input) ||
          Object.keys(input).length
        )
          return unavailable;
        try {
          const pages = projectPublicPages(await read(), locale);
          return pages.length ? { available: true, pages } : unavailable;
        } catch {
          return unavailable;
        }
      },
    },
  ];
}
