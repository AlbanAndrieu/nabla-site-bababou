// Strict shared schema for already-minimized ZAP SARIF; never reads raw HTTP evidence.
function exactKeys(obj, keys) {
  return (
    obj !== null &&
    typeof obj === "object" &&
    !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length &&
    keys.every((key) => Object.hasOwn(obj, key))
  );
}

export function parseSafeZapSarif(report) {
  if (
    !exactKeys(report, ["$schema", "version", "runs"]) ||
    report.version !== "2.1.0" ||
    report.$schema !== "https://json.schemastore.org/sarif-2.1.0.json" ||
    !Array.isArray(report.runs) ||
    report.runs.length !== 1
  ) {
    throw new Error("ZAP_MINIMIZED_SCHEMA_INVALID");
  }
  const run = report.runs[0];
  if (
    !exactKeys(run, ["tool", "results"]) ||
    !exactKeys(run.tool, ["driver"]) ||
    !exactKeys(run.tool.driver, ["name", "rules"]) ||
    run.tool.driver.name !== "ZAP" ||
    !Array.isArray(run.tool.driver.rules) ||
    run.tool.driver.rules.length > 1000 ||
    !Array.isArray(run.results) ||
    run.results.length > 1000
  ) {
    throw new Error("ZAP_MINIMIZED_RUN_INVALID");
  }
  const ids = new Set();
  for (const rule of run.tool.driver.rules) {
    if (
      !exactKeys(rule, ["id", "shortDescription"]) ||
      typeof rule.id !== "string" ||
      !/^[0-9]{1,12}$/.test(rule.id) ||
      !exactKeys(rule.shortDescription, ["text"]) ||
      rule.shortDescription.text !== `ZAP rule ${rule.id}` ||
      ids.has(rule.id)
    ) {
      throw new Error("ZAP_MINIMIZED_RULE_INVALID");
    }
    ids.add(rule.id);
  }
  let high = 0,
    medium = 0;
  const counts = new Map();
  for (const result of run.results) {
    if (
      !exactKeys(result, ["ruleId", "level", "message"]) ||
      typeof result.ruleId !== "string" ||
      !ids.has(result.ruleId) ||
      !["error", "warning"].includes(result.level) ||
      !exactKeys(result.message, ["text"]) ||
      result.message.text !== `ZAP rule ${result.ruleId}`
    ) {
      throw new Error("ZAP_MINIMIZED_RESULT_INVALID");
    }
    if (result.level === "error") high++;
    else medium++;
    const key = `${result.level}:${result.ruleId}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const groups = [...counts]
    .map(([key, count]) => {
      const [level, ruleId] = key.split(":");
      return { ruleId, level, count };
    })
    .sort(
      (a, b) =>
        a.level.localeCompare(b.level) ||
        Number(a.ruleId) - Number(b.ruleId) ||
        a.ruleId.localeCompare(b.ruleId),
    );
  return { high, medium, groups };
}
