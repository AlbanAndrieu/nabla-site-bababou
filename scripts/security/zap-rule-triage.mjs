/**
 * Classify OWASP ZAP medium/high alert *variants*, not HTTP evidence.
 * This intentionally reads the ephemeral raw report on the runner but emits
 * ONLY numeric plugin IDs, numeric alertRef variants, severity and counts.
 * No URL, URI, headers, response, cookie, title, payload or person is emitted.
 */
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
	collectZapFindings,
	MAX_ZAP_INPUT_BYTES,
} from "./zap-raw-evidence.mjs";

const MAX_GROUPS = 100;

export function summarizeZapRuleReferences(report) {
	const byRule = new Map();
	for (const finding of collectZapFindings(report)) {
		const level = finding.level === "error" ? "HIGH" : "MEDIUM";
		const key = level + ":" + finding.ruleId + ":" + finding.variant;
		const current = byRule.get(key) ?? {
			level,
			pluginid: finding.ruleId,
			subtype: finding.variant,
			alerts: 0,
			instances: 0,
			unmeasured: 0,
		};
		current.alerts++;
		if (finding.instances === null) current.unmeasured++;
		else current.instances += finding.instances;
		byRule.set(key, current);
		if (byRule.size > MAX_GROUPS) {
			throw new Error("ZAP_TRIAGE_TOO_MANY_GROUPS");
		}
	}

	const rows = [...byRule.values()].sort(
		(a, b) =>
			a.level.localeCompare(b.level) ||
			Number(a.pluginid) - Number(b.pluginid) ||
			a.pluginid.localeCompare(b.pluginid) ||
			a.subtype.localeCompare(b.subtype),
	);
	return [
		"### ZAP Bababou — variantes des règles MEDIUM/HIGH",
		"",
		"Données autorisées : IDs de règles, sévérités et agrégats uniquement. Aucun chemin ou contenu HTTP.",
		"",
		"| Sévérité | Règle | Variante | Alertes | Instances mesurées | Alertes sans décompte |",
		"| --- | --- | --- | ---: | ---: | ---: |",
		...rows.map(
			(x) =>
				`| ${x.level} | ${x.pluginid} | ${x.subtype} | ${x.alerts} | ${x.unmeasured === x.alerts ? "NOT_MEASURED" : x.instances} | ${x.unmeasured} |`,
		),
		"",
		"Les variantes « unspecified » et les alertes sans décompte exigent une revue du rapport source. Un zéro mesuré ne prouve pas une absence de vulnérabilité.",
		"",
	].join("\n");
}

function main(args) {
	if (args.length !== 1) throw new Error("ZAP_TRIAGE_PATH_REQUIRED");
	const file = args[0];
	const stat = statSync(file);
	if (!stat.isFile() || stat.size > MAX_ZAP_INPUT_BYTES)
		throw new Error("ZAP_TRIAGE_INPUT_BUDGET");
	const output = summarizeZapRuleReferences(
		JSON.parse(readFileSync(file, "utf8")),
	);
	if (Buffer.byteLength(output, "utf8") > 16000)
		throw new Error("ZAP_TRIAGE_OUTPUT_BUDGET");
	process.stdout.write(output);
}

if (
	process.argv[1] &&
	pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
	try {
		main(process.argv.slice(2));
	} catch {
		// Never print attacker-controlled names, paths, response data or HTTP traces.
		console.error("ZAP_TRIAGE_REJECTED: invalid or unsafe source evidence");
		process.exitCode = 1;
	}
}
