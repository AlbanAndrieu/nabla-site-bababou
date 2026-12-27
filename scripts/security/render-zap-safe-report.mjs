/**
 * Turn producer-minimized Bababou ZAP SARIF into an offline, safe HTML report.
 * Never read raw ZAP JSON; never print HTTP evidence or untrusted descriptions.
 * Retain HIGH and MEDIUM findings for safe aggregate triage.
 */
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseSafeZapSarif } from "./zap-safe-evidence.mjs";

const MAX_BYTES = 1_000_000;
export function renderSafeZapSarif(report) {
  const { high, medium, groups } = parseSafeZapSarif(report);
  const rows = groups
    .map(
      (x) =>
        `<tr><td><code>${x.ruleId}</code></td><td>${x.level === "error" ? "HIGH" : "MEDIUM"}</td><td>${x.count}</td></tr>`,
    )
    .join("\n");
  const html = [
    '<!doctype html><html lang="fr"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\">",
    "<title>Bababou — ZAP rapport expurgé</title>",
    "<style>body{max-width:800px;margin:2rem auto;padding:1rem;font:1rem/1.5 system-ui,sans-serif}table{border-collapse:collapse;width:100%}td,th{padding:0.7rem;border-bottom:1px solid #aaa;text-align:left}</style>",
    "</head><body><h1>OWASP ZAP · Bababou · rapport expurgé</h1>",
    `<p>Constats HIGH : <strong>${high}</strong> ; MEDIUM : <strong>${medium}</strong>.</p>`,
    "<table><thead><tr><th>Règle ZAP</th><th>Sévérité</th><th>Constats</th></tr></thead><tbody>",
    rows,
    "</tbody></table>",
    "<p>Les chemins, réponses HTTP, cookies, personnes et preuves brutes sont exclus. Zéro finding conservé ne prouve pas l'absence de vulnérabilités.</p>",
    "</body></html>\n",
  ].join("\n");
  const summary = [
    "### ZAP Bababou — rapport expurgé",
    "",
    `- HIGH : **${high}**`,
    `- MEDIUM : **${medium}**`,
    "",
    "| Règle | Sévérité | Constats |",
    "| --- | --- | ---: |",
    ...groups.map(
      (x) =>
        `| ${x.ruleId} | ${x.level === "error" ? "HIGH" : "MEDIUM"} | ${x.count} |`,
    ),
    "",
    "- Rapport HTML et SARIF dans l’artefact privé du run (rétention définie par le workflow).",
    "- Aucune URL détaillée, requête, réponse HTTP, cookie ni preuve brute n'est conservée.",
    "- Ce tableau ne certifie pas l'absence de vulnérabilités.",
    "",
  ].join("\n");
  return { html, summary, high, medium };
}

function main(args) {
  if (args.length !== 3) throw new Error("ZAP_REPORT_PATHS_REQUIRED");
  const [source, htmlPath, summaryPath] = args;
  const stat = statSync(source);
  if (!stat.isFile() || stat.size > MAX_BYTES)
    throw new Error("ZAP_REPORT_INPUT_INVALID");
  const output = renderSafeZapSarif(JSON.parse(readFileSync(source, "utf8")));
  if (
    Buffer.byteLength(output.html) > MAX_BYTES ||
    Buffer.byteLength(output.summary) > MAX_BYTES
  ) {
    throw new Error("ZAP_REPORT_OUTPUT_INVALID");
  }
  writeFileSync(htmlPath, output.html, { mode: 0o600, flag: "wx" });
  writeFileSync(summaryPath, output.summary, { mode: 0o600, flag: "wx" });
  console.log(`ZAP_SANITIZED_REPORT_READY: H${output.high} M${output.medium}`);
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    main(process.argv.slice(2));
  } catch {
    console.error(
      "ZAP_PRESENTATION_REJECTED: invalid or unsafe minimized evidence",
    );
    process.exitCode = 1;
  }
}
