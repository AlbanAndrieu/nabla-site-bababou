// Contract for the one approved BB-xx backlog; no runtime, network or content data.
export const approvedPriorityOrder = Object.freeze([
  "BB-02",
  "BB-03",
  "BB-04",
  "BB-05",
  "BB-08",
  "BB-09",
  "BB-01",
  "BB-06",
  "BB-07",
  "BB-10",
  "BB-11",
]);

export function auditRoadmapIds(roadmap, engineering) {
  const priorityIds = [...roadmap.matchAll(/^\| \*\*(BB-\d{2})\*\* \|/gm)].map(
    (match) => match[1],
  );
  const technicalIds = [...engineering.matchAll(/^\| (BB-\d{2}) \|/gm)].map(
    (match) => match[1],
  );
  const errors = [];
  if (new Set(priorityIds).size !== priorityIds.length) {
    errors.push("IDs BB-xx dupliqués dans le backlog canonique");
  }
  if (new Set(technicalIds).size !== technicalIds.length) {
    errors.push("IDs BB-xx dupliqués dans les gates techniques");
  }
  const expected = approvedPriorityOrder.join("|");
  if (priorityIds.join("|") !== expected) {
    errors.push(
      "Backlog incomplet, ajouté ou réordonné sans arbitrage explicite",
    );
  }
  if (technicalIds.join("|") !== expected) {
    errors.push(
      "Critères techniques incomplets ou non alignés avec le backlog approuvé",
    );
  }
  return { priorityIds, technicalIds, errors };
}
