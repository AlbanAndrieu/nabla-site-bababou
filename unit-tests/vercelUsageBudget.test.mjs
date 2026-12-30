import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { analyzeUsage } from "../scripts/finops/vercel-usage-budget.mjs";

const location = dirname(fileURLToPath(import.meta.url));
const script = join(location, "../scripts/finops/vercel-usage-budget.mjs");
const item = (value, unit = "CPU-hours") => ({
	name: "Fluid Active CPU",
	usage: value,
	unit,
});
const period = { start: "2026-10-10T00:00:00Z", end: "2026-11-09T00:00:00Z" };

test("Hobby CPU ratios are explicitly scoped and deterministic", () => {
	for (const [hours, status] of [
		[0, "OK"],
		[1.99, "OK"],
		[2, "WATCH"],
		[3, "INVESTIGATE"],
		[3.6, "CRITICAL"],
	]) {
		const value = analyzeUsage({ period, services: [item(hours)] });
		assert.equal(value.status, status);
		assert.equal(value.cpuHours, hours);
		assert.equal(value.cpuQuantityParsed, true);
	}
});

test("reads the Vercel CLI 69 allowances schema without counting per-project groups twice", () => {
	const cpu = {
		name: "Active CPU",
		used: 3.33,
		included: 4,
		limit: 4,
		unit: "hours",
		groups: [
			{ name: "a", used: 1.9 },
			{ name: "b", used: 1.43 },
		],
	};
	const memory = { name: "Provisioned Memory", used: 12.4, unit: "GB Hrs" };
	const r = analyzeUsage({
		period: {
			from: "2026-11-13T08:00:00.000Z",
			to: "2026-12-13T08:00:00.000Z",
		},
		allowances: [memory, cpu],
	});
	assert.equal(r.cpuHours, 3.33);
	assert.equal(r.status, "INVESTIGATE");
	assert.equal(r.percentOfQuota, 83.25);
	assert.equal(
		analyzeUsage({ period, allowances: [memory] }).status,
		"NOT_MEASURED",
	);
});

test("converts seconds and milliseconds without inferring from wall time", () => {
	const res = analyzeUsage({
		period,
		services: [item(3600, "s"), item(1800000, "ms")],
	});
	assert.equal(res.cpuHours, 1.5);
	assert.equal(res.status, "OK");
});

test("does not treat cost or HTTP duration as billed CPU", () => {
	const r = analyzeUsage({
		services: [{ name: "Fluid Active CPU", cost: 0.01, durationMs: 999999 }],
	});
	assert.equal(r.status, "NOT_MEASURED");
	assert.equal(r.cpuHours, null);
	assert.equal(r.reason, "unrecognized-quantity-or-unit");
});

test("does not silently pass absent or ambiguous CPU evidence", () => {
	assert.equal(
		analyzeUsage({
			services: [{ name: "Fast Data Transfer", usage: 100, unit: "GB" }],
		}).status,
		"NOT_MEASURED",
	);
	assert.equal(
		analyzeUsage({
			services: [item(1), { name: "Active CPU", usage: 2, unit: "mystery" }],
		}).status,
		"NOT_MEASURED",
	);
	assert.equal(analyzeUsage({ services: [] }).cpuHours, null);
	assert.equal(analyzeUsage([]).status, "INVALID");
});

test("supports FOCUS charge objects without summing daily breakdown twice", () => {
	const r = analyzeUsage({
		period,
		charges: [
			{
				ServiceName: "Fluid Active CPU",
				UsageQuantity: 7200,
				UsageUnit: "seconds",
			},
		],
		breakdown: [{ services: [item(9000)] }],
	});
	assert.equal(r.cpuHours, 2);
	assert.equal(r.status, "WATCH");
});

test("refuses to declare a safe budget from an incomplete or unknown date window", () => {
	const shortWindow = analyzeUsage({
		period: { start: "2026-11-08", end: "2026-11-09" },
		services: [item(0.1)],
	});
	assert.equal(shortWindow.status, "WINDOW_UNVERIFIED");
	assert.equal(shortWindow.percentOfQuota, null);
	assert.equal(
		analyzeUsage({ services: [item(1)] }).status,
		"WINDOW_UNVERIFIED",
	);
});

test("stdin CLI emits compact machine-readable JSON with conservative exit codes", () => {
	const success = spawnSync(process.execPath, [script, "--stdin"], {
		input: JSON.stringify({ period, services: [item(2.1)] }),
		encoding: "utf8",
	});
	assert.equal(success.status, 0);
	assert.equal(JSON.parse(success.stdout).status, "WATCH");
	const strict = spawnSync(process.execPath, [script, "--stdin", "--strict"], {
		input: JSON.stringify({ period, services: [item(2.1)] }),
		encoding: "utf8",
	});
	assert.equal(strict.status, 1);
	const missing = spawnSync(process.execPath, [script, "--stdin"], {
		input: "{}",
		encoding: "utf8",
	});
	assert.equal(missing.status, 2);
	assert.equal(JSON.parse(missing.stdout).status, "NOT_MEASURED");
});

test("malformed/unavailable exports fail closed without raw data echo", () => {
	const broken = spawnSync(process.execPath, [script, "--stdin"], {
		input: '{"apiKey": "secret-shh"',
		encoding: "utf8",
	});
	assert.equal(broken.status, 2);
	assert.equal(JSON.parse(broken.stdout).reason, "invalid-json");
	assert.doesNotMatch(broken.stdout, /secret-shh/);
	const none = spawnSync(process.execPath, [script], { encoding: "utf8" });
	assert.equal(none.status, 2);
});

test("never mistakes billed currency for CPU quantity", () => {
	const value = analyzeUsage({
		period,
		services: [
			{ name: "Fluid Active CPU", amount: 100, unit: "hours", cost: 8 },
		],
	});
	assert.equal(value.status, "NOT_MEASURED");
	assert.equal(value.cpuHours, null);
});

test("accepts an explicit grandTotal service summary without double-counting breakdown", () => {
	const value = analyzeUsage({
		period,
		grandTotal: {
			services: [
				{ name: "Fluid Active CPU", usage: { value: 9000, unit: "seconds" } },
			],
		},
		breakdown: [{ services: [item(15000)] }],
	});
	assert.equal(value.status, "WATCH");
	assert.equal(value.cpuHours, 2.5);
});

test("CLI argument parsing rejects duplicate switches and ambiguous sources", () => {
	for (const args of [
		["--stdin", "--stdin"],
		["--input", "--strict"],
		["--stdin", "--input", "/tmp/not-actually-opened"],
		["--stdin", "--unknown"],
	]) {
		const r = spawnSync(process.execPath, [script, ...args], {
			input: "{}",
			encoding: "utf8",
		});
		assert.equal(r.status, 2, args.join(" "));
	}
});

test("agent freshness mode rejects stale 30-day reports and future periods", () => {
	const old = analyzeUsage(
		{ period, services: [item(1)] },
		{ asOf: "2026-11-12T12:00:00Z" },
	);
	assert.equal(old.status, "STALE_USAGE");
	assert.equal(old.percentOfQuota, null);
	const current = analyzeUsage(
		{ period, services: [item(1)] },
		{ asOf: "2026-11-09T08:00:00Z" },
	);
	assert.equal(current.status, "OK");
	const future = analyzeUsage(
		{ period, services: [item(1)] },
		{ asOf: "2026-11-08T00:00:00Z" },
	);
	assert.equal(future.status, "STALE_USAGE");
});

test("CLI as-of freshness is explicit, offline and fail-closed for agents", () => {
	const exportJson = JSON.stringify({
		period,
		allowances: [
			{
				name: "Active CPU",
				used: 0.25,
				unit: "hours",
				groups: [{ name: "project-a", used: 0.25 }],
			},
		],
	});
	const invoke = (args) =>
		spawnSync(process.execPath, [script, ...args], {
			input: exportJson,
			encoding: "utf8",
		});
	const historical = invoke(["--stdin"]);
	assert.equal(historical.status, 0);
	assert.equal(JSON.parse(historical.stdout).status, "OK");

	const fresh = invoke(["--stdin", "--as-of", "2026-11-09T08:00:00Z"]);
	assert.equal(fresh.status, 0, fresh.stderr);
	assert.equal(JSON.parse(fresh.stdout).status, "OK");

	for (const asOf of ["2026-11-12T12:00:00Z", "2026-11-08T00:00:00Z"]) {
		const stale = invoke(["--stdin", "--as-of", asOf]);
		assert.equal(stale.status, 2, stale.stderr);
		const result = JSON.parse(stale.stdout);
		assert.equal(result.status, "STALE_USAGE");
		assert.equal(result.percentOfQuota, null);
		assert.equal(result.freshnessVerified, false);
		assert.doesNotMatch(stale.stdout + stale.stderr, /project-a/);
	}

	for (const args of [
		["--stdin", "--as-of"],
		["--stdin", "--as-of", "tomorrow"],
		["--stdin", "--as-of", "2026-13-09T00:00:00Z"],
		["--stdin", "--as-of", "2026-11-09"],
		[
			"--stdin",
			"--as-of",
			"2026-11-09T08:00:00Z",
			"--as-of",
			"2026-11-09T08:00:00Z",
		],
		["--stdin", "--stdin"],
		["--stdin", "--input", "unexpected.json"],
	]) {
		const rejected = invoke(args);
		assert.equal(rejected.status, 2, args.join(" "));
		assert.equal(rejected.stdout, "");
	}
});

test("refuse une quantité décimale dont la conversion déborde", () => {
	const result = analyzeUsage({ period, services: [item("9".repeat(400))] });
	assert.equal(result.status, "NOT_MEASURED");
	assert.equal(result.cpuHours, null);
	assert.equal(result.reason, "unrecognized-quantity-or-unit");
});

test("refuse un total ou un pourcentage non représentable", () => {
	for (const services of [
		[item(Number.MAX_VALUE), item(Number.MAX_VALUE)],
		[item(Number.MAX_VALUE)],
	]) {
		const result = analyzeUsage({ period, services });
		assert.equal(result.status, "NOT_MEASURED");
		assert.equal(result.cpuHours, null);
		assert.equal(result.reason, "numeric-overflow");
		assert.equal(result.cpuQuantityParsed, false);
	}
});

test("le CLI refuse le débordement sans publier de mesure null comme alerte valide", () => {
	const result = spawnSync(process.execPath, [script, "--stdin"], {
		input: JSON.stringify({ period, services: [item("9".repeat(400))] }),
		encoding: "utf8",
	});
	assert.equal(result.status, 2);
	assert.equal(JSON.parse(result.stdout).status, "NOT_MEASURED");
	assert.doesNotMatch(result.stdout, /999999/);
});

test("le CLI refuse une date de fraîcheur normalisée depuis un jour inexistant", () => {
	const result = spawnSync(
		process.execPath,
		[script, "--stdin", "--as-of", "2026-02-30T00:00:00Z"],
		{
			input: JSON.stringify({ period, services: [item(1)] }),
			encoding: "utf8",
		},
	);
	assert.equal(result.status, 2);
	assert.equal(result.stdout, "");
});

test("ne confond pas une métrique Inactive CPU avec Active CPU", () => {
	const result = analyzeUsage({
		period,
		services: [{ name: "Inactive CPU", usage: 1, unit: "hours" }],
	});
	assert.equal(result.status, "NOT_MEASURED");
	assert.equal(result.reason, "active-cpu-not-present");
});
