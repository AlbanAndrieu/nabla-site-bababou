import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { verifyNucleiPreflight } from "../scripts/security/nuclei-preflight.mjs";

const script = fileURLToPath(
	new URL("../scripts/security/nuclei-preflight.mjs", import.meta.url),
);
const workflow = readFileSync(
	new URL("../.github/workflows/nuclei-public.yml", import.meta.url),
	"utf8",
);

test("Nuclei preflight rejects control characters but tolerates HT and CRLF", () => {
	assert.equal(
		verifyNucleiPreflight("200", "HTTP/2 200\r\nx-test:\tvalue\r\n\r\n"),
		true,
	);
	for (const injected of [
		"\x00",
		"\x08",
		"\x0b",
		"\x0c",
		"\x1f",
		"\x7f",
		"\r",
	]) {
		assert.throws(
			() =>
				verifyNucleiPreflight(
					"200",
					`HTTP/2 200\r\nx-test: a${injected}b\r\n\r\n`,
				),
			/NUCLEI_PREFLIGHT_INVALID_HEADERS/,
			`caractère ${JSON.stringify(injected)} doit être refusé`,
		);
	}
});

test("Nuclei preflight accepts only final HTTPS 2xx without access mitigation", () => {
	assert.equal(
		verifyNucleiPreflight(
			"200",
			"HTTP/2 200\r\ncontent-type: text/html\r\n\r\n",
		),
		true,
	);
	assert.equal(
		verifyNucleiPreflight(
			"200",
			"HTTP/1.1 200 Connection established\r\n\r\nHTTP/2 200\r\nx-vercel-mitigated: none\r\n\r\n",
		),
		true,
	);
	for (const [status, response] of [
		["302", "HTTP/2 302\r\nlocation: https://vercel.com/login\r\n\r\n"],
		["402", "HTTP/2 402\r\n\r\n"],
		["429", "HTTP/2 429\r\nretry-after: 60\r\n\r\n"],
		["403", "HTTP/2 403\r\n\r\n"],
		["200", "HTTP/2 200\r\nx-vercel-mitigated: challenge\r\n\r\n"],
		["200", "HTTP/2 200\r\nX-Vercel-Mitigated: deny\r\n\r\n"],
		[
			"200",
			"HTTP/2 200\r\nx-vercel-mitigated: none\r\nX-Vercel-Mitigated: challenge\r\n\r\n",
		],
		["200", "HTTP/2 200\r\nretry-after: 60\r\n\r\n"],
		["200", "HTTP/2 200\r\nwww-authenticate: Basic\r\n\r\n"],
		["200", "HTTP/1.1 200 Connection established\r\n\r\nHTTP/2 429\r\n\r\n"],
		[
			"200",
			"HTTP/2 200\r\nx-vercel-mitigated: none\r\n injected: header\r\n\r\n",
		],
		["200", "HTTP/2 200\r\ncontent-type: text/html\r\n"],
		["200", "HTTP/2 200\r\nx-vercel-mitigated: none\r\nX-Test: ok\r"],
		["200", "HTTP/2 200\r\nx-test: safe\u0000unsafe\r\n\r\n"],
		["000", ""],
	]) {
		assert.throws(
			() => verifyNucleiPreflight(status, response),
			/NUCLEI_PREFLIGHT_/,
		);
	}
	assert.throws(
		() => verifyNucleiPreflight("200", "PRIVATE".repeat(4_000)),
		/NUCLEI_PREFLIGHT_INVALID_INPUT/,
	);
});

test("Nuclei preflight rejects ambiguous and mitigated successful responses", () => {
	for (const response of [
		"HTTP/1.1 200 Connection established\r\n\r\n",
		"HTTP/2 403\r\n\r\nHTTP/2 200\r\n\r\n",
		"HTTP/2 200\r\ncf-mitigated: challenge\r\n\r\n",
		"HTTP/2 200\r\ncf-chl-out: challenge\r\n\r\n",
		"HTTP/2 200\r\nx-vercel-challenge-token: token\r\n\r\n",
		"HTTP/2 200\r\nproxy-authenticate: Basic\r\n\r\n",
		"HTTP/2 200\r\nx-vercel-mitigated: none\r\nX-Vercel-Mitigated: none\r\n\r\n",
		"HTTP/2 200\r\ncontent-type : text/html\r\n\r\n",
		"HTTP/2 200\r\nlocation: https://vercel.com/login\r\n\r\n",
	]) {
		assert.throws(
			() => verifyNucleiPreflight("200", response),
			/NUCLEI_PREFLIGHT_/,
		);
	}
});

test("Nuclei preflight CLI refuses symlinks and invalid UTF-8", () => {
	const dir = mkdtempSync(join(tmpdir(), "nuclei-preflight-"));
	try {
		const headers = join(dir, "headers");
		const link = join(dir, "link");
		writeFileSync(headers, "HTTP/2 200\r\n\r\n");
		symlinkSync(headers, link);
		const check = (path) =>
			spawnSync(process.execPath, [script, "200", path], { encoding: "utf8" });
		const linked = check(link);
		assert.equal(linked.status, 1);
		writeFileSync(
			headers,
			Buffer.concat([
				Buffer.from("HTTP/2 200\r\nx-test: "),
				Buffer.from([255]),
				Buffer.from("\r\n\r\n"),
			]),
		);
		const invalid = check(headers);
		assert.equal(invalid.status, 1);
		for (const result of [linked, invalid]) {
			assert.equal(result.stdout, "");
			assert.match(
				result.stderr,
				/^NUCLEI_PREFLIGHT_BLOCKED: incomplete coverage; scanner NOT_RUN\n$/,
			);
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("Nuclei preflight CLI never echoes untrusted response headers", () => {
	const dir = mkdtempSync(join(tmpdir(), "nuclei-preflight-"));
	try {
		const headers = join(dir, "headers");
		writeFileSync(
			headers,
			"HTTP/2 200\r\nx-vercel-mitigated: PRIVATE_SECRET\r\n\r\n",
			{ mode: 0o600 },
		);
		const blocked = spawnSync(process.execPath, [script, "200", headers], {
			encoding: "utf8",
		});
		assert.equal(blocked.status, 1);
		assert.doesNotMatch(
			blocked.stdout + blocked.stderr,
			/PRIVATE_SECRET|HTTP\/2|headers/,
		);
		writeFileSync(headers, "HTTP/2 200\r\n\r\n");
		const ok = spawnSync(process.execPath, [script, "200", headers], {
			encoding: "utf8",
		});
		assert.equal(ok.status, 0, ok.stderr);
		assert.equal(ok.stdout.trim(), "NUCLEI_PREFLIGHT_OK");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("Nuclei expensive scan requires bounded canonical HTTPS preflight before execution", () => {
	const preflight = workflow.indexOf(
		"- name: Preflight canonical origin before Nuclei",
	);
	const scanner = workflow.indexOf(
		"- name: Scan fixed canonical public origin",
	);
	assert.ok(preflight > 0 && scanner > preflight);
	const section = workflow.slice(preflight, scanner);
	assert.match(section, /https:\/\/www\.bababou\.com\//);
	assert.match(section, /--max-redirs 0/);
	assert.match(section, /--connect-timeout 7 --max-time 25/);
	assert.match(section, /--proto '=https'/);
	assert.match(section, /scan-contract\.py" http-preflight/);
	assert.match(section, /--mode 2xx/);
	assert.match(workflow, /repository: AlbanAndrieu\/nabla-compose/);
	assert.ok(workflow.includes("ref: 60862754a5ffa5050e20cabc88151a323df199f6"));
	assert.doesNotMatch(section, /node scripts\/security\/nuclei-preflight\.mjs/);
	assert.match(section, /id: preflight/);
	assert.match(
		workflow,
		/PREFLIGHT_OUTCOME: \$\{\{ steps\.preflight\.outcome \}\}/,
	);
	assert.match(workflow, /Preflight outcome: \$\{PREFLIGHT_OUTCOME:-unknown\}/);
	assert.match(section, /trap 'rm -f -- "\$headers"' EXIT/);
	assert.doesNotMatch(section, /continue-on-error:\s*true/);
});
