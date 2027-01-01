/**
 * Fail closed before the expensive, rate-limited Nuclei scan.
 * Only constant status messages may leave the runner; HTTP headers are never logged.
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Compatibility CLI for local agents. GitHub Actions uses the pinned
// Compose scan-contract.py; the offline classifier shares its HTTP corpus.
import { classifyPreflight, readHeaders } from "./http-scan-preflight.mjs";

export function verifyNucleiPreflight(status, rawHeaders) {
	const verdict = classifyPreflight(status, rawHeaders, "2xx");
	if (verdict !== "OK") throw new Error(`NUCLEI_PREFLIGHT_${verdict}`);
	return true;
}

function main(args) {
	if (args.length !== 2) throw new Error("NUCLEI_PREFLIGHT_USAGE");
	const [status, headersPath] = args;
	verifyNucleiPreflight(status, readHeaders(headersPath));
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
