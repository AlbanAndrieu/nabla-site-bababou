import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (path: string) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("shared platform hardening stays aligned with nabla-site-alban", async () => {
  const [dockerfile, nextConfig, nvmrc, productionNvmrc, nodeCompat] =
    await Promise.all([
      source("Dockerfile"),
      source("next.config.mjs"),
      source(".nvmrc"),
      source(".nvmrc-production"),
      source(".github/workflows/node24-compat.yml"),
    ]);

  assert.match(
    dockerfile,
    /FROM ghcr\.io\/nginx\/nginx-unprivileged:1\.30\.7-alpine3\.24-slim@sha256:8432c57ac86f178741af2b89948bd9087cb9df1c415bc1ab4d23735c4f0e3e61/,
  );
  assert.match(nextConfig, /poweredByHeader:\s*false/);
  assert.match(nextConfig, /X-Content-Type-Options/);
  assert.match(nextConfig, /Referrer-Policy/);
  assert.match(nextConfig, /Permissions-Policy/);
  assert.match(nvmrc, /26\.13\.1/);
  assert.equal(productionNvmrc.trim(), "v24.23.0");
  assert.match(
    nodeCompat,
    /node-version: \$\{\{ steps\.node-floor\.outputs\.version \}\}/,
  );
  assert.match(nodeCompat, /npm run test:unit/);
});
