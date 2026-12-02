import {
  findIdentitySpans,
  type IdentityFingerprintSet,
  PROTECTED_CHILD_IDENTITY_FINGERPRINTS,
} from "./privacy-identities.ts";

// Owner-approved React homepage exception for the privacy gate, kept apart so
// scripts/privacy-gate.ts stays a generic scanner.

type SourceMapRecord = {
  sources?: unknown;
  sourcesContent?: unknown;
  sections?: unknown;
};

// Already-public *given name only* in the reviewed React home-preview
// migration sources. Never allow surname, second given name, spelling variants,
// full identity or unrelated files; this is not homepage cutover approval.
// Keep this allowlist explicit and exact rather than directory-wide.
const APPROVED_PREVIEW_GIVEN_NAME_SURFACES = new Set([
  "app/[locale]/home-preview/page.tsx",
  "components/home/ChildHomeSections.tsx",
  "components/home/FrenchHomeSections.tsx",
  "components/home/LegacyFoundWebsiteSection.tsx",
  "components/home/LegacyMessageSection.tsx",
  "components/home/LegacyOpeningSection.tsx",
  "lib/homeAudienceCopy.mjs",
]);

/**
 * Owner approval of 29/11/2026 extends the same exact accented given name to
 * the generated output of the React homepage review (/home-preview, /abduction).
 * Sources stay limited to the explicit set above.
 */
const APPROVED_REACT_HOME_CHILD_DISPLAY_NAME = "Éléonore";
const APPROVED_REACT_HOME_CHILD_OUTPUT =
  /^\.next\/server\/app\/(?:(?:fr|en|de|no)\/)?(?:home-preview|abduction)(?:[./]|$)/;

/**
 * `next start` caches rendered pages under route-cache/APP_PAGE/<hash>/$/ with
 * the same layout as .next/server/app/: apply the same scoped exceptions.
 */
export function normalizeGeneratedPath(file: string) {
  return file
    .replaceAll("\\", "/")
    .replace(
      /^\.next\/server\/route-cache\/APP_PAGE\/[0-9a-f]+\/\$\//,
      ".next/server/app/",
    );
}

export function isMatchWithinLiteral(
  text: string,
  start: number,
  end: number,
  literal: string,
) {
  let literalStart = text.indexOf(literal);
  while (literalStart >= 0) {
    const literalEnd = literalStart + literal.length;
    if (start >= literalStart && end <= literalEnd) return true;
    literalStart = text.indexOf(literal, literalStart + literal.length);
  }
  return false;
}

export function isApprovedPreviewGivenNameMatch(
  text: string,
  file: string,
  start: number,
  end: number,
): boolean {
  const normalizedFile = file.replaceAll("\\", "/");
  if (!APPROVED_PREVIEW_GIVEN_NAME_SURFACES.has(normalizedFile)) return false;
  // Exact matched span, NOT a substring: any expanded child identity still
  // triggers REWRITE even when it contains the publicly approved given name.
  const detected = text.slice(start, end);
  return (
    detected.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase() ===
    APPROVED_REACT_HOME_CHILD_DISPLAY_NAME.normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
  );
}

/** Normalizes "build.js.map::../../app/%5Blocale%5D/x.tsx" to "app/[locale]/x.tsx". */
function reactHomeSourcePath(file: string) {
  const source = file.includes("::")
    ? file.slice(file.indexOf("::") + 2)
    : file;
  let decoded = source;
  try {
    decoded = decodeURIComponent(source);
  } catch {
    return source;
  }
  return decoded
    .replace(/^[a-z]+:\/\/[^/]*\//i, "")
    .replace(/^(?:\.\.?\/)+/, "");
}

export function isApprovedReactHomeChildSource(file: string) {
  return APPROVED_PREVIEW_GIVEN_NAME_SURFACES.has(
    reactHomeSourcePath(file.replaceAll("\\", "/")),
  );
}

export function isApprovedReactHomeChildIdentityMatch(
  text: string,
  file: string,
  start: number,
  end: number,
  approvedGeneratedFiles: ReadonlySet<string>,
) {
  if (
    !isApprovedReactHomeChildSource(file) &&
    !APPROVED_REACT_HOME_CHILD_OUTPUT.test(normalizeGeneratedPath(file)) &&
    !approvedGeneratedFiles.has(file)
  ) {
    return false;
  }
  return isMatchWithinLiteral(
    text,
    start,
    end,
    APPROVED_REACT_HOME_CHILD_DISPLAY_NAME,
  );
}

/**
 * A generated chunk may carry the approved name only when every source that
 * contributes a child identity to it is an approved React homepage source.
 */
export function isApprovedReactHomeChunkMap(
  mapText: string,
  childIdentityFingerprints: IdentityFingerprintSet = PROTECTED_CHILD_IDENTITY_FINGERPRINTS,
) {
  let parsed: SourceMapRecord;
  try {
    parsed = JSON.parse(mapText) as SourceMapRecord;
  } catch {
    return false;
  }
  const contributors: string[] = [];
  function visit(sourceMap: SourceMapRecord) {
    const sources = Array.isArray(sourceMap.sources) ? sourceMap.sources : [];
    const contents = Array.isArray(sourceMap.sourcesContent)
      ? sourceMap.sourcesContent
      : [];
    sources.forEach((source, index) => {
      const content = contents[index];
      if (typeof source !== "string" || typeof content !== "string") return;
      if (findIdentitySpans(content, childIdentityFingerprints).length > 0) {
        contributors.push(source);
      }
    });
    if (!Array.isArray(sourceMap.sections)) return;
    for (const section of sourceMap.sections) {
      const nested = (section as { map?: unknown } | null)?.map;
      if (nested && typeof nested === "object")
        visit(nested as SourceMapRecord);
    }
  }
  visit(parsed);
  return (
    contributors.length > 0 &&
    contributors.every((source) => isApprovedReactHomeChildSource(source))
  );
}
