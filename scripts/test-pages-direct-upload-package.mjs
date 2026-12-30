import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildPagesDirectUploadPackage } from "./build-pages-direct-upload-package.mjs";

const sourceSha = "e6efca9e1c29c6bdb2b27f42e51d21816647d712";
const root = await mkdtemp(path.join(os.tmpdir(), "cloud-pool-pass397-"));
const first = path.join(root, "first");
const second = path.join(root, "second");

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

try {
  const firstResult = await buildPagesDirectUploadPackage({ sourceSha, outputDir: first });
  const secondResult = await buildPagesDirectUploadPackage({ sourceSha, outputDir: second });

  assert.deepEqual(firstResult.fileNames, [
    "README.md",
    "SHA256SUMS",
    "_worker.js",
    "manifest.json",
    "upload-plan.json"
  ]);

  const firstNames = (await readdir(first)).sort();
  const secondNames = (await readdir(second)).sort();
  assert.deepEqual(firstNames, secondNames);

  for (const name of firstNames) {
    const left = await readFile(path.join(first, name));
    const right = await readFile(path.join(second, name));
    assert.deepEqual(left, right, `${name} must be byte-for-byte deterministic`);
  }

  const manifest = await readFile(path.join(first, "manifest.json"), "utf8");
  assert.equal(manifest, "{}\n");

  const plan = JSON.parse(await readFile(path.join(first, "upload-plan.json"), "utf8"));
  assert.equal(plan.source.commit, sourceSha);
  assert.equal(plan.target.pages_project, "developer-cloud-pool");
  assert.equal(plan.target.environment, "preview-only");
  assert.equal(plan.target.production_mutation, false);
  assert.equal(plan.direct_upload.worker_part.filename, "_worker.js");
  assert.equal(plan.direct_upload.manifest_field.value, "{}");
  assert.equal(plan.direct_upload.manifest_field.static_asset_count, 0);
  assert.equal(plan.direct_upload.empty_manifest_api_acceptance, "NOT_VERIFIED");
  assert.equal(plan.safety_boundary.cloudflare_api_called, false);
  assert.equal(plan.safety_boundary.upload_performed, false);
  assert.equal(plan.safety_boundary.deployment_performed, false);
  assert.equal(plan.safety_boundary.d1_read_or_write_performed, false);

  const worker = await readFile(path.join(first, "_worker.js"));
  assert.equal(sha256(worker), plan.source.files.worker.sha256);
  const sums = await readFile(path.join(first, "SHA256SUMS"), "utf8");
  for (const name of ["README.md", "_worker.js", "manifest.json", "upload-plan.json"]) {
    assert.ok(sums.includes(`${sha256(await readFile(path.join(first, name)))}  ${name}`));
  }

  process.stdout.write("PASS397 package tests: 2 deterministic builds; embedded UI parity; empty-manifest boundary; SHA-256 inventory; no-side-effect contract.\n");
} finally {
  await rm(root, { recursive: true, force: true });
}
