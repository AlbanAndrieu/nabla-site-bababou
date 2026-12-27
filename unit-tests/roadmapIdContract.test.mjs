import assert from "node:assert/strict";
import { test } from "node:test";

import {
  approvedPriorityOrder,
  auditRoadmapIds,
} from "../scripts/quality/roadmap-id-contract.mjs";

function documents(ids = approvedPriorityOrder, technicalIds = ids) {
  return {
    roadmap: ids
      .map((id) => `| **${id}** | Chantier | État | Action |`)
      .join("\n"),
    engineering: technicalIds
      .map((id) => `| ${id} | Critère de réception |`)
      .join("\n"),
  };
}

test("les 13 chantiers approuvés sont présents dans le même ordre", () => {
  const { roadmap, engineering } = documents();
  const result = auditRoadmapIds(roadmap, engineering);
  assert.deepEqual(result.errors, []);
  assert.equal(result.priorityIds.length, 13);
  assert.deepEqual(result.priorityIds, [...approvedPriorityOrder]);
});

test("une suppression symétrique dans les deux documents échoue", () => {
  const ids = approvedPriorityOrder.filter((id) => id !== "BB-06");
  const { roadmap, engineering } = documents(ids);
  assert.notDeepEqual(auditRoadmapIds(roadmap, engineering).errors, []);
});

test("un ajout non approuvé dans les deux documents échoue", () => {
  const { roadmap, engineering } = documents([
    ...approvedPriorityOrder,
    "BB-14",
  ]);
  assert.notDeepEqual(auditRoadmapIds(roadmap, engineering).errors, []);
});

test("un réordonnancement symétrique échoue", () => {
  const ids = [...approvedPriorityOrder];
  [ids[0], ids[1]] = [ids[1], ids[0]];
  const { roadmap, engineering } = documents(ids);
  assert.notDeepEqual(auditRoadmapIds(roadmap, engineering).errors, []);
});

test("une divergence entre backlog et gates techniques échoue", () => {
  const { roadmap, engineering } = documents(
    approvedPriorityOrder,
    approvedPriorityOrder.slice(1),
  );
  assert.notDeepEqual(auditRoadmapIds(roadmap, engineering).errors, []);
});

test("un doublon de BB-xx échoue", () => {
  const ids = [...approvedPriorityOrder, "BB-02"];
  const { roadmap, engineering } = documents(ids);
  assert.match(
    auditRoadmapIds(roadmap, engineering).errors.join(" "),
    /dupliqués/,
  );
});

test("un backlog vide échoue", () => {
  assert.notDeepEqual(auditRoadmapIds("", "").errors, []);
});

test("BB-13 reste en priorité très basse après les chantiers existants", () => {
  assert.equal(approvedPriorityOrder.at(-1), "BB-13");
  assert.equal(approvedPriorityOrder.at(-2), "BB-04");
});
