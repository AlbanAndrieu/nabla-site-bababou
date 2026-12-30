#!/usr/bin/env node
/**
 * Vercel Hobby budget evidence, intentionally read-only and local-first.
 * Reads official vercel usage --format json data from stdin or a file.
 * Never extrapolates billed CPU from HTTP duration, invocations, or prices.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const CPU_QUOTA_HOURS = 4;
const CPU_NAME =
	/(?:^|[^a-z0-9])(?:fluid[\s_-]*)?(?:active[\s_-]*cpu|cpu[\s_-]*active)(?=$|[^a-z0-9])/i;

function numeric(value) {
	if (typeof value === "number")
		return Number.isFinite(value) && value >= 0 ? value : null;
	if (typeof value === "string" && /^\s*\d+(?:\.\d+)?\s*$/.test(value)) {
		const amount = Number(value);
		return Number.isFinite(amount) ? amount : null;
	}
	return null;
}

function hours(quantity, unit) {
	const amount = numeric(quantity);
	if (amount === null || typeof unit !== "string") return null;
	const normalized = unit
		.trim()
		.toLowerCase()
		.replace(/[_\s-]+/g, "");
	if (/^(cpuh(?:ours?)?|hours?|hrs?|h)$/.test(normalized)) return amount;
	if (/^(cpums|milliseconds?|ms)$/.test(normalized)) return amount / 3_600_000;
	if (/^(cpus|seconds?|secs?|s)$/.test(normalized)) return amount / 3_600;
	return null;
}

function verifyPeriod(period) {
	const start = period?.start ?? period?.from ?? period?.startTime;
	const end = period?.end ?? period?.to ?? period?.endTime;
	const first = typeof start === "string" ? Date.parse(start) : NaN;
	const last = typeof end === "string" ? Date.parse(end) : NaN;
	const days = (last - first) / 86_400_000;
	// A 30-day Vercel Hobby allocation must not be compared to a 1-day sample.
	return Number.isFinite(days) && days >= 29 && days <= 32;
}

export function analyzeUsage(
	document,
	{ quotaHours = CPU_QUOTA_HOURS, asOf = null } = {},
) {
	if (!document || typeof document !== "object" || Array.isArray(document)) {
		return { status: "INVALID", reason: "invalid-json-usage", cpuHours: null };
	}
	if (!Number.isFinite(quotaHours) || quotaHours <= 0) {
		return { status: "INVALID", reason: "invalid-quota", cpuHours: null };
	}

	// FOCUS API JSONL can be converted to {charges: [...]} ; the legacy CLI JSON
	// is {services: [...]}. Vercel CLI >= 69 returns {allowances: [{name, used,
	// unit}]} (quantities, never currency). Do not aggregate breakdown/groups again.
	const entries = Array.isArray(document.allowances)
		? document.allowances.map((a) => ({
				name: a?.name,
				quantity: a?.used,
				unit: a?.unit,
			}))
		: Array.isArray(document.services)
			? document.services
			: Array.isArray(document.charges)
				? document.charges
				: Array.isArray(document.grandTotal?.services)
					? document.grandTotal.services
					: [];
	let total = 0;
	let matched = 0;
	let unmeasured = 0;
	for (const entry of entries) {
		if (!entry || typeof entry !== "object") continue;
		const name = [
			entry.name,
			entry.service,
			entry.serviceName,
			entry.ServiceName,
			entry.SKUName,
			entry.skuName,
		]
			.filter((v) => typeof v === "string")
			.join(" ");
		if (!CPU_NAME.test(name)) continue;
		matched++;
		const measure =
			entry.usage && typeof entry.usage === "object" ? entry.usage : null;
		const u =
			entry.unit ??
			entry.usageUnit ??
			entry.UsageUnit ??
			entry.PricingUnit ??
			measure?.unit;
		// `amount`, `cost` and `total` can be currency. Never treat
		// monetary amounts as CPU hours even if the SKU name contains CPU.
		const value =
			entry.quantity ??
			entry.usageQuantity ??
			entry.UsageQuantity ??
			entry.usageValue ??
			measure?.quantity ??
			measure?.value ??
			(typeof entry.usage !== "object" ? entry.usage : null);
		const cpu = hours(value, u);
		if (cpu === null) {
			unmeasured++;
			continue;
		}
		total += cpu;
	}
	if (!matched || unmeasured) {
		return {
			status: "NOT_MEASURED",
			reason: !matched
				? "active-cpu-not-present"
				: "unrecognized-quantity-or-unit",
			cpuHours: null,
			quotaHours,
			matchingEntries: matched,
			unmeasuredEntries: unmeasured,
			source: "provided-vercel-usage-export",
			cpuQuantityParsed: false,
		};
	}
	// Aucun verdict de seuil ne doit sérialiser Infinity en une mesure null.
	const percentOfQuota = 100 * (total / quotaHours);
	if (!Number.isFinite(total) || !Number.isFinite(percentOfQuota)) {
		return {
			status: "NOT_MEASURED",
			reason: "numeric-overflow",
			cpuHours: null,
			quotaHours,
			matchingEntries: matched,
			cpuQuantityParsed: false,
			source: "provided-vercel-usage-export",
		};
	}
	if (!verifyPeriod(document.period)) {
		return {
			status: "WINDOW_UNVERIFIED",
			reason: "expected-30-day-period-unverified",
			cpuHours: Number(total.toFixed(6)),
			quotaHours,
			percentOfQuota: null,
			matchingEntries: matched,
			source: "provided-vercel-usage-export",
			cpuQuantityParsed: true,
			periodVerified: false,
		};
	}
	// Optional freshness proof for daily agents; existing offline tests and
	// historical comparisons remain possible when asOf is not supplied.
	if (asOf !== null) {
		const at = Date.parse(asOf);
		const end = Date.parse(
			document.period?.end ??
				document.period?.to ??
				document.period?.endTime ??
				"",
		);
		if (
			!Number.isFinite(at) ||
			!Number.isFinite(end) ||
			end > at + 3_600_000 ||
			at - end > 48 * 3_600_000
		) {
			return {
				status: "STALE_USAGE",
				reason: "period-end-not-fresh",
				cpuHours: Number(total.toFixed(6)),
				quotaHours,
				percentOfQuota: null,
				periodVerified: true,
				freshnessVerified: false,
				cpuQuantityParsed: true,
				source: "provided-vercel-usage-export",
			};
		}
	}
	const ratio = total / quotaHours;
	const status =
		ratio >= 0.9
			? "CRITICAL"
			: ratio >= 0.75
				? "INVESTIGATE"
				: ratio >= 0.5
					? "WATCH"
					: "OK";
	return {
		status,
		reason: "reported-active-cpu",
		cpuHours: Number(total.toFixed(6)),
		quotaHours,
		percentOfQuota: Number(percentOfQuota.toFixed(2)),
		remainingHours: Number(Math.max(0, quotaHours - total).toFixed(6)),
		matchingEntries: matched,
		unmeasuredEntries: 0,
		source: "provided-vercel-usage-export",
		cpuQuantityParsed: true,
		periodVerified: true,
	};
}

function usage() {
	console.error(
		"Usage: node scripts/finops/vercel-usage-budget.mjs [--input FILE | --stdin] [--strict] [--as-of YYYY-MM-DDTHH:mm:ssZ]",
	);
}

// Require exactly one input source. --as-of is explicit so historical exports
// remain usable offline, while unattended agents can reject stale evidence.
function parseArgs(argv) {
	let inputFile = null;
	let stdin = false;
	let strict = false;
	let asOf = null;
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--stdin") {
			if (stdin) return null;
			stdin = true;
		} else if (arg === "--strict") {
			if (strict) return null;
			strict = true;
		} else if (arg === "--input") {
			if (inputFile !== null || !argv[i + 1] || argv[i + 1].startsWith("--"))
				return null;
			inputFile = argv[++i];
		} else if (arg === "--as-of") {
			const value = argv[i + 1];
			if (
				asOf !== null ||
				!value ||
				!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) ||
				!Number.isFinite(Date.parse(value)) ||
				new Date(value).toISOString().slice(0, 19) !== value.slice(0, 19)
			)
				return null;
			asOf = value;
			i++;
		} else {
			return null;
		}
	}
	// Exactement une source : un fichier ou stdin, ni aucune ni les deux.
	if ((inputFile !== null) === stdin) return null;
	return { inputFile, strict, asOf };
}

export function run(argv, stdin = () => readFileSync(0, "utf8")) {
	const options = parseArgs(argv);
	if (!options) {
		usage();
		return 2;
	}
	try {
		const raw =
			options.inputFile === null
				? stdin()
				: readFileSync(options.inputFile, "utf8");
		// Keep command bounded on local checkouts; do not print raw data or tokens.
		if (Buffer.byteLength(raw) > 2_000_000)
			throw new Error("usage-export-too-large");
		const result = analyzeUsage(JSON.parse(raw), { asOf: options.asOf });
		console.log(JSON.stringify(result));
		// A stale export is neither zero consumption nor a usable budget receipt.
		if (
			result.status === "INVALID" ||
			["NOT_MEASURED", "WINDOW_UNVERIFIED", "STALE_USAGE"].includes(
				result.status,
			)
		)
			return 2;
		return options.strict && result.status !== "OK" ? 1 : 0;
	} catch (error) {
		console.log(
			JSON.stringify({
				status: "NOT_MEASURED",
				reason:
					error instanceof SyntaxError ? "invalid-json" : "unreadable-export",
				cpuHours: null,
			}),
		);
		return 2;
	}
}

if (
	process.argv[1] &&
	pathToFileURL(process.argv[1]).href === import.meta.url
) {
	process.exitCode = run(process.argv.slice(2));
}
