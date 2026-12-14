/**
 * Fail closed before the expensive, rate-limited Nuclei scan.
 * Only constant status messages may leave the runner; HTTP headers are never logged.
 */
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_HEADERS_BYTES = 16_384;
const HTTP_STATUS =
  /^HTTP\/(?:1\.[01]|2|3)(?:\.\d+)?[ \t]+([0-9]{3})(?:[ \t]|$)/i;

// CR isolé ou tout caractère de contrôle hors HT, LF et CRLF. Balayage de codes
// plutôt qu'une regex : ESLint (no-control-regex) et Biome refusent \x00-\x1f.
function hasUnsafeControlCharacter(text) {
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    const loneCarriageReturn =
      code === 0x0d && text.charCodeAt(index + 1) !== 0x0a;
    const control =
      code !== 0x0d &&
      code !== 0x09 &&
      code !== 0x0a &&
      (code < 0x20 || code === 0x7f);
    if (loneCarriageReturn || control) {
      return true;
    }
  }
  return false;
}

export function verifyNucleiPreflight(status, rawHeaders) {
  if (
    typeof status !== "string" ||
    !/^[0-9]{3}$/.test(status) ||
    typeof rawHeaders !== "string" ||
    Buffer.byteLength(rawHeaders) > MAX_HEADERS_BYTES
  ) {
    throw new Error("NUCLEI_PREFLIGHT_INVALID_INPUT");
  }

  // A truncated or control-character-bearing header dump is not proof of an
  // accessible HTTPS origin. Fail closed without logging attacker input.
  if (
    !/\r?\n\r?\n$/.test(rawHeaders) ||
    hasUnsafeControlCharacter(rawHeaders)
  ) {
    throw new Error("NUCLEI_PREFLIGHT_INVALID_HEADERS");
  }

  // Proxy CONNECT or interim responses may precede the final HTTPS response.
  // Never accept a 200 from an intermediate block in place of the target response.
  const blocks = rawHeaders
    .replace(/\r\n/g, "\n")
    .split(/\n[ \t]*\n/g)
    .filter(Boolean);
  const last = blocks.at(-1)?.trim();
  const lines = last?.split("\n") ?? [];
  const match = HTTP_STATUS.exec(lines[0] ?? "");
  if (
    !match ||
    match[1] !== status ||
    Number(status) < 200 ||
    Number(status) >= 300
  ) {
    throw new Error("NUCLEI_PREFLIGHT_HTTP_BLOCKED");
  }

  for (const header of lines.slice(1)) {
    if (!header) continue;
    if (
      /^[ \t]/.test(header) ||
      !/^[!#$%&'*+.^_\x60|~0-9A-Za-z-]+[ \t]*:/.test(header)
    ) {
      throw new Error("NUCLEI_PREFLIGHT_INVALID_HEADERS");
    }
    const separator = header.indexOf(":");
    const name = header.slice(0, separator).trim().toLowerCase();
    const value = header
      .slice(separator + 1)
      .trim()
      .toLowerCase();
    if (name === "x-vercel-mitigated" && value !== "none") {
      throw new Error("NUCLEI_PREFLIGHT_WAF_BLOCKED");
    }
    if (name === "www-authenticate" || name === "retry-after") {
      throw new Error("NUCLEI_PREFLIGHT_ACCESS_BLOCKED");
    }
  }
  return true;
}

function main(args) {
  if (args.length !== 2) throw new Error("NUCLEI_PREFLIGHT_USAGE");
  const [status, headersPath] = args;
  const stat = statSync(headersPath);
  if (!stat.isFile() || stat.size > MAX_HEADERS_BYTES) {
    throw new Error("NUCLEI_PREFLIGHT_HEADERS_BUDGET");
  }
  verifyNucleiPreflight(status, readFileSync(headersPath, "utf8"));
  process.stdout.write("NUCLEI_PREFLIGHT_OK\n");
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    main(process.argv.slice(2));
  } catch {
    // No HTTP status detail, user identifiers, headers, URLs or server responses.
    console.error(
      "NUCLEI_PREFLIGHT_BLOCKED: incomplete coverage; scanner NOT_RUN",
    );
    process.exitCode = 1;
  }
}
