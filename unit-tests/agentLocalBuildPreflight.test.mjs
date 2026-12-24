import assert from "node:assert/strict";
import test from "node:test";
import {
  assessLocalBuild,
  assessLocalTests,
} from "../scripts/quality/agent-local-build-preflight.mjs";

const ready = {
  nodeVersion: "v26.13.1",
  npmVersion: "12.2.1",
  developmentNode: "v26.13.1",
  productionNode: "v24.23.0",
  miseConfig: '[tools]\nnode = "24"\nnpm = "12.2.1"\n',
  engineRange: ">=24.15.0 <25 || >=26.0.0 <27",
  dependenciesReady: true,
};

test("accepts the repository's separate development and production runtimes", () => {
  assert.deepEqual(assessLocalBuild(ready), []);
  assert.deepEqual(assessLocalBuild({ ...ready, nodeVersion: "v24.15.0" }), []);
});

test("refuses unsupported or unknown runtime versions", () => {
  for (const nodeVersion of [
    "v22.16.0",
    "v23.1.0",
    "v24.14.9",
    "v25.0.0",
    "broken",
  ]) {
    assert.ok(
      assessLocalBuild({ ...ready, nodeVersion }).some((reason) =>
        reason.startsWith("NODE_UNSUPPORTED"),
      ),
    );
  }
});

test("requires exact npm pin and installed locked dependencies", () => {
  const failures = assessLocalBuild({
    ...ready,
    npmVersion: "10.9.2",
    dependenciesReady: false,
  });
  assert.ok(failures.some((reason) => reason.startsWith("NPM_UNPINNED")));
  assert.ok(
    failures.some((reason) => reason.startsWith("NODE_MODULES_MISSING")),
  );
});

test("detects conflicting toolchain declarations without changing them", () => {
  const failures = assessLocalBuild({
    ...ready,
    developmentNode: "v24.23.0",
    miseConfig: 'node = "26"\nnpm = "12.2.1"\n',
  });
  assert.ok(
    failures.some((reason) => reason.startsWith("RUNTIME_POLICY_DRIFT")),
  );
});

test("build engine changes require explicit review", () => {
  assert.ok(
    assessLocalBuild({ ...ready, engineRange: ">=22" }).some((reason) =>
      reason.startsWith("ENGINES_POLICY_DRIFT"),
    ),
  );
});

test("Node 22/npm 10 is supported for dependency-free tests only", () => {
  assert.deepEqual(
    assessLocalTests({ nodeVersion: "v22.16.0", npmVersion: "10.9.2" }),
    [],
  );
  assert.ok(
    assessLocalBuild({
      ...ready,
      nodeVersion: "v22.16.0",
      npmVersion: "10.9.2",
      dependenciesReady: false,
    }).some((reason) => reason.startsWith("NODE_UNSUPPORTED")),
  );
});

test("reduced tier rejects Node 20/npm 9 and unknown toolchains", () => {
  for (const input of [
    { nodeVersion: "v20.19.0", npmVersion: "10.9.2" },
    { nodeVersion: "v22.16.0", npmVersion: "9.9.9" },
    { nodeVersion: "unknown", npmVersion: "missing" },
  ]) {
    assert.ok(assessLocalTests(input).length > 0);
  }
});
