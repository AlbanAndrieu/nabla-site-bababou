import assert from "node:assert/strict";
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  createPrivateReviewManifest,
  inventoryPublicDocuments,
} from "../scripts/security/public-document-inventory.mjs";

function fixture(fn) {
  const root = mkdtempSync(join(tmpdir(), "bababou-doc-inventory-"));
  mkdirSync(join(root, "public", "ca"), { recursive: true });
  try {
    return fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("inventories metadata only and leaves every document unapproved", () => {
  fixture((root) => {
    writeFileSync(
      join(root, "public", "ca", "sensitive-title.PDF"),
      "PRIVATE BODY",
    );
    writeFileSync(
      join(root, "public", "ca", "draft.docx"),
      "NOT FOR PUBLICATION",
    );
    writeFileSync(join(root, "public", "index.html"), "UNCHANGED");
    const result = inventoryPublicDocuments(root);
    assert.deepEqual(result.summary.byType, { ".docx": 1, ".pdf": 1 });
    assert.equal(result.summary.count, 2);
    assert.equal(result.summary.allRequireReview, true);
    assert.ok(
      result.documents.every(
        (item) => item.review === "PENDING_MANUAL_APPROVAL",
      ),
    );
    assert.doesNotMatch(
      JSON.stringify(result.summary),
      /sensitive-title|PRIVATE/,
    );
  });
});

test("writes an owner-only private review manifest, never overwriting it", () => {
  fixture((root) => {
    writeFileSync(join(root, "public", "ca", "approved.pdf"), "DEMO");
    const result = inventoryPublicDocuments(root);
    createPrivateReviewManifest(root, result);
    const workspace = join(root, ".redaction-work");
    const file = join(workspace, "public-document-inventory.json");
    assert.equal(lstatSync(workspace).mode & 0o777, 0o700);
    assert.equal(lstatSync(file).mode & 0o777, 0o600);
    assert.throws(() => createPrivateReviewManifest(root, result));
  });
});

test("rejects a public symlink without following it", () => {
  fixture((root) => {
    writeFileSync(join(root, "public", "ca", "sample.pdf"), "DEMO");
    symlinkSync("/etc/passwd", join(root, "public", "ca", "bypass.pdf"));
    assert.throws(
      () => inventoryPublicDocuments(root),
      /PUBLIC_SYMLINK_DETECTED/,
    );
  });
});

test("rejects a private workspace with group/other access", () => {
  fixture((root) => {
    writeFileSync(join(root, "public", "ca", "sample.pdf"), "DEMO");
    mkdirSync(join(root, ".redaction-work"), { mode: 0o700 });
    chmodSync(join(root, ".redaction-work"), 0o755);
    assert.throws(
      () => createPrivateReviewManifest(root, inventoryPublicDocuments(root)),
      /PRIVATE_WORKSPACE_NOT_OWNER_ONLY/,
    );
  });
});

test("an empty public inventory cannot be misreported as reviewed", () => {
  fixture((root) => {
    assert.throws(() => inventoryPublicDocuments(root), /NO_DOCUMENTS_FOUND/);
  });
});

test("mixed-case extensions and subfolders are counted deterministically", () => {
  fixture((root) => {
    mkdirSync(join(root, "public", "archive"));
    writeFileSync(join(root, "public", "ca", "B.Pdf"), "DEMO");
    writeFileSync(join(root, "public", "archive", "A.XLSX"), "DEMO");
    const result = inventoryPublicDocuments(root);
    assert.deepEqual(result.summary.byType, { ".pdf": 1, ".xlsx": 1 });
    assert.equal(result.documents[0].path, "public/archive/A.XLSX");
    assert.equal(result.documents[1].path, "public/ca/B.Pdf");
  });
});
