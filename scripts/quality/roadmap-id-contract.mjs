// Contract for approved BB-xx priorities; no network or private data.
// Owner decision 2026-12-05: A -> B -> E -> D -> C; BB-04 remains a final GO gate.
// BB-12 (WebMCP, proposé le 22/12, non codé) suit BB-10 comme dans la roadmap ; position à confirmer par le propriétaire.
export const approvedPriorityOrder = Object.freeze([
  "BB-02",
  "BB-03",
  "BB-09",
  "BB-05",
  "BB-11",
  "BB-10",
  "BB-12",
  "BB-01",
  "BB-06",
  "BB-07",
  "BB-08",
  "BB-04",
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
