// Canonical validation of raw ZAP input, before any public-safe projection.
// Only identifiers, severity and counts leave this module; never raw evidence.
export const MAX_ZAP_INPUT_BYTES = 8_000_000;
const MAX_FINDINGS = 1000;
const MAX_INSTANCES = 10000;
const PUBLIC_ORIGINS = new Set([
	"https://www.bababou.com",
	"https://bababou.com",
	"https://bababou.albandrieu.com",
]);
const RULE_ID = /^[0-9]{1,12}$/;
const RISK_CODE = /^[0-3]$/;

function isRecord(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function scalarDigits(value, pattern) {
	if (
		typeof value !== "string" &&
		!(typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
	) {
		return null;
	}
	const digits = String(value);
	return !/\D/.test(digits) && pattern.test(digits) ? digits : null;
}

function publicOrigin(value) {
	if (typeof value !== "string") return false;
	try {
		const url = new URL(value);
		return (
			PUBLIC_ORIGINS.has(url.origin) &&
			url.protocol === "https:" &&
			!url.username &&
			!url.password &&
			!url.port &&
			url.pathname === "/" &&
			!url.search &&
			!url.hash
		);
	} catch {
		return false;
	}
}

function parseAlert(alert) {
	if (!isRecord(alert)) throw new Error("ZAP_RAW_INVALID_ALERT");
	const risk = scalarDigits(alert.riskcode, RISK_CODE);
	// A missing/malformed severity is not a LOW or zero-finding report.
	if (risk === null) throw new Error("ZAP_RAW_INVALID_RISK");
	if (risk === "0" || risk === "1") return null;

	const ruleId = scalarDigits(alert.pluginid, RULE_ID);
	if (ruleId === null) throw new Error("ZAP_RAW_INVALID_RULE_ID");
	const reference =
		typeof alert.alertRef === "string"
			? alert.alertRef
			: scalarDigits(alert.alertRef, RULE_ID);
	const variant =
		typeof reference === "string" &&
		!/[^0-9-]/.test(reference) &&
		new RegExp("^" + ruleId + "(?:-[0-9]{1,3})?$").test(reference)
			? reference
			: "unspecified";

	// Missing instance evidence is unmeasured, not an observed zero.
	let instances = null;
	if (Object.hasOwn(alert, "instances")) {
		if (
			!Array.isArray(alert.instances) ||
			alert.instances.length > MAX_INSTANCES ||
			!alert.instances.every(isRecord)
		) {
			throw new Error("ZAP_RAW_INVALID_INSTANCES");
		}
		instances = alert.instances.length;
	}
	return {
		ruleId,
		variant,
		level: risk === "3" ? "error" : "warning",
		instances,
	};
}

export function collectZapFindings(raw, { requirePublicOrigins = true } = {}) {
	if (
		!isRecord(raw) ||
		!Array.isArray(raw.site) ||
		raw.site.length === 0 ||
		raw.site.length > 20
	) {
		throw new Error("ZAP_RAW_INVALID_INPUT");
	}
	const findings = [];
	for (const site of raw.site) {
		if (
			!isRecord(site) ||
			!Array.isArray(site.alerts) ||
			site.alerts.length > 2000
		) {
			throw new Error("ZAP_RAW_INVALID_SITE");
		}
		if (requirePublicOrigins && !publicOrigin(site["@name"])) {
			throw new Error("ZAP_RAW_INVALID_ORIGIN");
		}
		for (const alert of site.alerts) {
			const finding = parseAlert(alert);
			if (finding !== null) findings.push(finding);
			if (findings.length > MAX_FINDINGS) {
				throw new Error("ZAP_RAW_TOO_MANY_FINDINGS");
			}
		}
	}
	return findings;
}
