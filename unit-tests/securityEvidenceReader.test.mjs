import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { readBoundedSecurityText } from "../scripts/security/read-security-evidence.mjs";

const rawZap = JSON.stringify({
	site: [{ "@name": "https://www.bababou.com", alerts: [] }],
	ignored: "PLACEHOLDER",
});
const rawNuclei = JSON.stringify({
	"template-id": "example-rule",
	type: "http",
	info: { severity: "high", name: "PLACEHOLDER" },
	"matched-at": "https://www.bababou.com/",
});
const safeSarif = JSON.stringify({
	$schema: "https://json.schemastore.org/sarif-2.1.0.json",
	version: "2.1.0",
	runs: [{ tool: { driver: { name: "ZAP", rules: [] } }, results: [] }],
});
const commands = [
	["nuclei-safe-report", rawNuclei, ["safe.sarif"]],
	["zap-safe-report", rawZap, ["safe.sarif"]],
	["zap-rule-triage", rawZap, []],
	["render-zap-safe-report", safeSarif, ["safe.html", "summary.md"]],
	["compare-zap-safe-sarif", safeSarif, ["baseline.sarif"]],
];

for (const [command, contents, outputs] of commands) {
	test(`${command} refuses unsafe file input without publishing evidence`, () => {
		const dir = mkdtempSync(join(tmpdir(), "security-evidence-"));
		try {
			const source = join(dir, "SECRET-source");
			const link = join(dir, "SECRET-link");
			const args = outputs.map((name) => join(dir, name));
			if (command === "compare-zap-safe-sarif")
				writeFileSync(args[0], safeSarif);
			const script = fileURLToPath(
				new URL(`../scripts/security/${command}.mjs`, import.meta.url),
			);
			const run = (input) =>
				spawnSync(process.execPath, [script, input, ...args], {
					encoding: "utf8",
					timeout: 5000,
				});
			const rejected = (input) => {
				const result = run(input);
				assert.equal(result.status, 1);
				assert.equal(result.stdout, "");
				assert.doesNotMatch(result.stderr, /SECRET-|PLACEHOLDER|https:\/\//);
				if (command !== "compare-zap-safe-sarif")
					assert.ok(args.every((path) => !existsSync(path)));
			};
			writeFileSync(source, contents);
			symlinkSync(source, link);
			rejected(link);
			// Invalid UTF-8 in an otherwise valid field may be ignored by the
			// sanitizer; the input reader must reject it before parsing.
			const [before, after] = contents.split("PLACEHOLDER");
			const malformed = Buffer.concat([
				Buffer.from(before),
				Buffer.from([255]),
				Buffer.from(after ?? ""),
			]);
			writeFileSync(source, malformed);
			rejected(source);
			writeFileSync(source, contents);
			assert.equal(run(source).status, 0);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
}

test("shared reader counts bytes, preserves empty input and refuses non-regular files", () => {
	const dir = mkdtempSync(join(tmpdir(), "security-reader-"));
	try {
		const path = join(dir, "SECRET-file");
		writeFileSync(path, "éé");
		assert.equal(readBoundedSecurityText(path, 4), "éé");
		assert.throws(
			() => readBoundedSecurityText(path, 3),
			/^Error: SECURITY_EVIDENCE_INPUT_INVALID$/,
		);
		writeFileSync(path, "");
		assert.equal(readBoundedSecurityText(path, 0), "");
		assert.throws(
			() => readBoundedSecurityText(dir, 4),
			/SECURITY_EVIDENCE_INPUT_INVALID/,
		);
		assert.throws(
			() => readBoundedSecurityText(join(dir, "missing"), 4),
			/^Error: SECURITY_EVIDENCE_INPUT_INVALID$/,
		);
		writeFileSync(path, Buffer.from([255]));
		assert.throws(
			() => readBoundedSecurityText(path, 1),
			/SECURITY_EVIDENCE_INPUT_INVALID/,
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("shared reader refuses a FIFO with no writer within the CLI timeout", {
	skip: process.platform === "win32",
}, () => {
	const dir = mkdtempSync(join(tmpdir(), "security-fifo-"));
	try {
		const path = join(dir, "SECRET-fifo");
		const fifo = spawnSync("mkfifo", [path]);
		assert.equal(fifo.status, 0);
		const script = fileURLToPath(
			new URL("../scripts/security/nuclei-safe-report.mjs", import.meta.url),
		);
		const output = join(dir, "safe.sarif");
		const result = spawnSync(process.execPath, [script, path, output], {
			encoding: "utf8",
			timeout: 5000,
		});
		assert.equal(result.status, 1);
		assert.equal(result.stdout, "");
		assert.doesNotMatch(result.stderr, /SECRET-fifo/);
		assert.equal(existsSync(output), false);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
