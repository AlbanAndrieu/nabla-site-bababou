/**
 * Review external resources from the two public, approved HTML entrypoints.
 * Never log arbitrary source URLs or document bodies. This is a regression
 * guard: it cannot independently prove the remote bytes match their SRI hashes.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";

export const REVIEWED_DOCUMENTS = Object.freeze([
	"public/index.html",
	"public/ca/demande-explications-autorites-competentes-fr.html",
]);

// Dynamically served vendor resources cannot use a fixed SRI hash without a
// supported immutable distribution. They remain security debt, not a PASS.
export const DYNAMIC_EXCEPTIONS = Object.freeze([
	"https://challenges.cloudflare.com/turnstile/v0/api.js",
	"https://uptime.betterstack.com/widgets/announcement.js",
]);

const DOCUMENT_ORIGIN = "https://www.bababou.com";
const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const XLINK_NAMESPACE = "http://www.w3.org/1999/xlink";

// Explicitly reviewed URL, resource kind and SRI metadata. These pins are
// taken from the approved legacy markup, not independently fetched or verified.
const APPROVED_PINS = new Map([
	[
		"https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.2.1/css/bootstrap.min.css",
		{
			kind: "style",
			integrity:
				"sha512-siwe/oXMhSjGCwLn+scraPOWrJxHlUgMBMZXdPe2Tnk3I0x3ESCoLz7WZ5NTH6SZrywMY+PB1cjyqJ5jAluCOg==",
		},
	],
	[
		"https://cdnjs.cloudflare.com/ajax/libs/bootstrap-icons/1.9.1/font/bootstrap-icons.min.css",
		{
			kind: "style",
			integrity:
				"sha512-5PV92qsds/16vyYIJo3T/As4m2d8b6oWYfoqV+vtizRB6KhF1F9kYzWzQmsO6T3z3QG2Xdhrx7FQ+5R1LiQdUA==",
		},
	],
	[
		"https://code.jquery.com/jquery-3.3.1.slim.min.js",
		{
			kind: "script",
			integrity:
				"sha384-q8i/X+965DzO0rT7abK41JStQIAqVgRVzpbzo5smXKp4YfRvH+8abtTE1Pi6jizo",
		},
	],
	[
		"https://cdnjs.cloudflare.com/ajax/libs/popper.js/1.14.3/umd/popper.min.js",
		{
			kind: "script",
			integrity:
				"sha384-ZMP7rVo3mIykV+2+9J3UJ46jBk0WLaUAdn689aCwoqbBJiSnjAK/l8WvCWPIPm49",
		},
	],
	[
		"https://stackpath.bootstrapcdn.com/bootstrap/4.1.3/js/bootstrap.min.js",
		{
			kind: "script",
			integrity:
				"sha384-ChfqqxuZUCnJSK3+MXmPNIyE6ZbWh2IMqE241rYiqJxyMiZ6OW/JmZQ5stwEULTy",
		},
	],
]);

// Known public technical resources only; used by the CSP source contract.
export function reviewedExternalResources() {
	return [
		...[...APPROVED_PINS].map(([url, pin]) => ({ url, kind: pin.kind })),
		...DYNAMIC_EXCEPTIONS.map((url) => ({ url, kind: "script" })),
	];
}

function attr(node, name, namespace) {
	return node.attrs?.find(
		(item) => item.name === name && item.namespace === namespace,
	)?.value;
}

function* elements(document) {
	const pending = [document];
	while (pending.length) {
		const node = pending.pop();
		if (node.tagName) yield node;
		// Inert template content is not part of the parsed active document.
		for (let i = (node.childNodes?.length ?? 0) - 1; i >= 0; i--) {
			pending.push(node.childNodes[i]);
		}
	}
}

function resolveHttps(value, base) {
	if (typeof value !== "string" || value.trim() === "") return null;
	try {
		const url = new URL(value, base);
		return url.protocol === "https:" && !url.username && !url.password
			? url
			: null;
	} catch {
		return null;
	}
}

function resource(node) {
	if (node.tagName === "script") {
		if (node.namespaceURI === HTML_NAMESPACE) {
			return { kind: "script", location: attr(node, "src") };
		}
		if (node.namespaceURI === SVG_NAMESPACE) {
			return {
				kind: "foreign-script",
				location: attr(node, "href") ?? attr(node, "href", XLINK_NAMESPACE),
			};
		}
	}
	if (node.tagName !== "link" || node.namespaceURI !== HTML_NAMESPACE)
		return null;
	const rel = (attr(node, "rel") ?? "").toLowerCase().split(/[ \t\n\f\r]+/);
	const as = (attr(node, "as") ?? "").toLowerCase();
	const kind = rel.includes("stylesheet")
		? "style"
		: rel.includes("modulepreload")
			? "script"
			: rel.includes("preload") && (as === "script" || as === "style")
				? as
				: null;
	return kind ? { kind, location: attr(node, "href") } : null;
}

function validIntegrity(pin) {
	const match = /^(sha256|sha384|sha512)-([A-Za-z0-9+/]+={0,2})$/.exec(pin);
	if (!match) return false;
	const [, algorithm, digest] = match;
	const bytes = Buffer.from(digest, "base64");
	const expectedLength = { sha256: 32, sha384: 48, sha512: 64 }[algorithm];
	return bytes.length === expectedLength && bytes.toString("base64") === digest;
}

export function inspectMarkup(markup, documentPath = "/") {
	const findings = [];
	let verifiedTags = 0;
	let dynamicExceptions = 0;
	const documentUrl = resolveHttps(documentPath, DOCUMENT_ORIGIN);
	if (!documentUrl || documentUrl.origin !== DOCUMENT_ORIGIN) {
		return {
			verifiedTags,
			dynamicExceptions,
			findings: ["document-url-invalid"],
		};
	}
	const document = parse(markup, { scriptingEnabled: true });
	const nodes = [...elements(document)];

	// The HTML base element changes even relative URLs. Reject a remote or
	// invalid base, including a second base that could later become effective.
	let base = documentUrl;
	let foundBase = false;
	for (const node of nodes) {
		if (node.tagName !== "base" || node.namespaceURI !== HTML_NAMESPACE)
			continue;
		const href = attr(node, "href");
		if (href === undefined) continue;
		const url = resolveHttps(href, documentUrl);
		if (!url || url.origin !== documentUrl.origin) {
			findings.push("external-base-not-allowed");
		} else if (!foundBase) {
			base = url;
		}
		foundBase = true;
	}

	for (const node of nodes) {
		const item = resource(node);
		if (!item || item.location === undefined) continue;
		const url = resolveHttps(item.location, base);
		if (!url) {
			findings.push("resource-url-invalid");
			continue;
		}
		if (url.origin === documentUrl.origin) continue;
		if (item.kind === "foreign-script") {
			findings.push("external-foreign-script");
			continue;
		}
		if (item.kind === "script" && DYNAMIC_EXCEPTIONS.includes(url.href)) {
			dynamicExceptions++;
			continue;
		}
		const approved = APPROVED_PINS.get(url.href);
		if (!approved || approved.kind !== item.kind) {
			findings.push("external-resource-not-classified");
			continue;
		}
		const integrity = (attr(node, "integrity") ?? "").trim();
		if (
			!validIntegrity(integrity) ||
			(attr(node, "crossorigin") ?? "").toLowerCase() !== "anonymous"
		) {
			findings.push("immutable-resource-missing-SRI-or-CORS");
			continue;
		}
		if (integrity !== approved.integrity) {
			findings.push("immutable-resource-integrity-drift");
			continue;
		}
		verifiedTags++;
	}
	return { verifiedTags, dynamicExceptions, findings };
}

export async function auditApprovedHtml() {
	let verifiedTags = 0;
	let dynamicExceptions = 0;
	let reviewed = 0;
	for (const file of REVIEWED_DOCUMENTS) {
		const markup = await readFile(
			new URL("../../" + file, import.meta.url),
			"utf8",
		);
		const result = inspectMarkup(markup, "/" + file.slice("public/".length));
		if (result.findings.length) {
			throw new Error(
				file +
					": external resource classification/SRI failed (" +
					result.findings.length +
					" findings)",
			);
		}
		verifiedTags += result.verifiedTags;
		dynamicExceptions += result.dynamicExceptions;
		reviewed++;
	}
	return { reviewed, verifiedTags, dynamicExceptions };
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	auditApprovedHtml()
		.then(({ reviewed, verifiedTags, dynamicExceptions }) =>
			console.log(
				"SRI sources reviewed=" +
					reviewed +
					" pinned=" +
					verifiedTags +
					" dynamic-exceptions-open=" +
					dynamicExceptions,
			),
		)
		.catch(() => {
			// Do not echo parser/URL exception messages or raw source markup.
			console.error(
				"SRI_AUDIT_REJECTED: invalid or unreviewed external resource",
			);
			process.exitCode = 1;
		});
}
