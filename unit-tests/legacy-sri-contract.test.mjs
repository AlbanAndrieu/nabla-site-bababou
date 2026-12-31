import assert from "node:assert/strict";
import test from "node:test";
import {
	auditApprovedHtml,
	DYNAMIC_EXCEPTIONS,
	inspectMarkup,
	REVIEWED_DOCUMENTS,
	reviewedExternalResources,
} from "../scripts/security/audit-external-sri.mjs";

const CDN = "https://code.jquery.com/jquery-3.3.1.slim.min.js";
const PIN =
	"sha384-q8i/X+965DzO0rT7abK41JStQIAqVgRVzpbzo5smXKp4YfRvH+8abtTE1Pi6jizo";

test("approved HTML external dependencies remain SRI-pinned or explicitly tracked", async () => {
	assert.deepEqual(REVIEWED_DOCUMENTS, [
		"public/index.html",
		"public/ca/demande-explications-autorites-competentes-fr.html",
	]);
	const result = await auditApprovedHtml();
	assert.equal(result.reviewed, 2);
	assert.equal(result.verifiedTags, 7);
	assert.equal(result.dynamicExceptions, 1);
	assert.deepEqual(DYNAMIC_EXCEPTIONS.length, 2);
});

test("any newly introduced unpinned immutable script or stylesheet fails", () => {
	const safe = inspectMarkup(
		'<script src="' +
			CDN +
			'" integrity="' +
			PIN +
			'" crossorigin="anonymous"></script>',
	);
	assert.equal(safe.verifiedTags, 1);
	assert.deepEqual(safe.findings, []);
	const unsafe = inspectMarkup('<script src="' + CDN + '"></script>');
	assert.equal(unsafe.findings[0], "immutable-resource-missing-SRI-or-CORS");
	const unknown = inspectMarkup(
		'<script src="https://unapproved.example/script.js"></script>',
	);
	assert.equal(unknown.findings[0], "external-resource-not-classified");
});

test("dynamic Cloudflare Turnstile stays an explicit exception, not a false positive pass", () => {
	const result = inspectMarkup(
		'<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>',
	);
	assert.equal(result.dynamicExceptions, 1);
	assert.equal(result.verifiedTags, 0);
});

test("HTML parsing classifies unquoted, case-insensitive, scheme-relative and entity-encoded URLs", () => {
	for (const markup of [
		"<script src=https://unapproved.example/code.js></script>",
		'<script src="//unapproved.example/code.js"></script>',
		'<script src=" HTTPS://unapproved.example/code.js "></script>',
		'<script src="https&#58;//unapproved.example/code.js"></script>',
		'<link rel="alternate STYLESHEET" href="//unapproved.example/theme.css">',
		'<link rel="modulepreload" href="https://unapproved.example/code.js">',
		'<link rel="preload" as="script" href="https://unapproved.example/code.js">',
		'<link rel="preload" as="style" href="https://unapproved.example/theme.css">',
	]) {
		assert.deepEqual(inspectMarkup(markup).findings, [
			"external-resource-not-classified",
		]);
	}
	const safe = inspectMarkup(
		`<SCRIPT SRC=//code.jquery.com/jquery-3.3.1.slim.min.js integrity=${PIN} crossorigin=anonymous></SCRIPT>`,
	);
	assert.equal(safe.verifiedTags, 1);
	assert.deepEqual(safe.findings, []);
});

test("inert markup, similarly named attributes and ordinary local resources are not external scripts", () => {
	const result = inspectMarkup(`
		<!-- <script src="https://unapproved.example/ignored.js"></script> -->
		<script data-src="https://unapproved.example/ignored.js">const html = '<link rel="stylesheet" href="https://unapproved.example/ignored.css">';</script>
		<script src="/local.js"></script>
		<link rel="stylesheet" href="../theme.css">
		<link rel="preload" as="image" href="https://unapproved.example/image.png">
	`);
	assert.deepEqual(result, {
		verifiedTags: 0,
		dynamicExceptions: 0,
		findings: [],
	});
});

test("a known vendor hostname does not approve an arbitrary path or changed digest", () => {
	const pin = (url, integrity = PIN, cors = "anonymous") =>
		`<script src="${url}" integrity="${integrity}" crossorigin="${cors}"></script>`;
	assert.deepEqual(
		inspectMarkup(pin("https://code.jquery.com/latest.js")).findings,
		["external-resource-not-classified"],
	);
	assert.deepEqual(inspectMarkup(pin(CDN + "?different=1")).findings, [
		"external-resource-not-classified",
	]);
	assert.deepEqual(inspectMarkup(pin(CDN, "sha384-AAAA")).findings, [
		"immutable-resource-missing-SRI-or-CORS",
	]);
	const wrong = "sha384-" + Buffer.alloc(48).toString("base64");
	assert.deepEqual(inspectMarkup(pin(CDN, wrong)).findings, [
		"immutable-resource-integrity-drift",
	]);
	assert.deepEqual(inspectMarkup(pin(CDN, PIN, "use-credentials")).findings, [
		"immutable-resource-missing-SRI-or-CORS",
	]);
});

test("non-HTTPS resources, credentials and hostile base URLs fail closed", () => {
	for (const url of [
		"http://code.jquery.com/jquery.js",
		"data:text/javascript,test",
		"https://user@code.jquery.com/jquery.js",
	]) {
		assert.deepEqual(inspectMarkup(`<script src="${url}"></script>`).findings, [
			"resource-url-invalid",
		]);
	}
	const result = inspectMarkup(
		'<base href="//unapproved.example/"><script src="relative.js"></script>',
	);
	assert.ok(result.findings.includes("external-base-not-allowed"));
	assert.equal(result.verifiedTags, 0);
});

test("external SVG script references cannot pass as approved HTML pins", () => {
	const result = inspectMarkup(
		`<svg><script href="${CDN}" integrity="${PIN}" crossorigin="anonymous"></script></svg>`,
	);
	assert.deepEqual(result.findings, ["external-foreign-script"]);
});

test("dynamic exception is limited to the reviewed script URL", () => {
	const dynamic = DYNAMIC_EXCEPTIONS[0];
	assert.deepEqual(
		inspectMarkup(`<script src="${dynamic}?other=1"></script>`).findings,
		["external-resource-not-classified"],
	);
	assert.deepEqual(
		inspectMarkup(`<link rel="stylesheet" href="${dynamic}">`).findings,
		["external-resource-not-classified"],
	);
	assert.deepEqual(
		inspectMarkup(
			'<script src="/local.js"></script>',
			"https://unapproved.example/",
		).findings,
		["document-url-invalid"],
	);
});

test("CSP candidate and applied legacy policy cover reviewed resources with explicit sources", async () => {
	const { default: config } = await import("../next.config.mjs");
	const rules = await config.headers();
	const baseline = rules.find((rule) => rule.source === "/:path*");
	const legacy = rules.find((rule) => rule.source === "/(.*)\\.html");
	const candidateCsp = baseline?.headers.find(
		(header) => header.key === "Content-Security-Policy-Report-Only",
	)?.value;
	const legacyCsp = legacy?.headers.find(
		(header) => header.key === "Content-Security-Policy",
	)?.value;
	for (const csp of [candidateCsp, legacyCsp]) {
		assert.ok(csp);
		const directives = new Map(
			csp.split(";").map((part) => {
				const [name, ...sources] = part.trim().split(/\s+/);
				return [name, sources];
			}),
		);
		assert.deepEqual(directives.get("base-uri"), ["'self'"]);
		for (const { url, kind } of reviewedExternalResources()) {
			const target = new URL(url);
			const sources =
				directives.get(kind + "-src-elem") ??
				directives.get(kind + "-src") ??
				[];
			assert.ok(
				sources.some(
					(source) =>
						source === target.origin ||
						source === target.href ||
						(source.startsWith(target.origin + "/") &&
							source.endsWith("/") &&
							target.href.startsWith(source)),
				),
				"reviewed dependency lacks an explicit CSP source",
			);
		}
	}
});
