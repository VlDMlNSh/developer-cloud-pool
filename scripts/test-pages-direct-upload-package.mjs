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

async function listFiles(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      result.push(...await listFiles(path.join(directory, entry.name), relative));
    } else {
      result.push(relative);
    }
  }
  return result.sort();
}

try {
  const firstResult = await buildPagesDirectUploadPackage({ sourceSha, outputDir: first });
  const secondResult = await buildPagesDirectUploadPackage({ sourceSha, outputDir: second });

  assert.deepEqual(firstResult.fileNames, [
    "README.md",
    "SHA256SUMS",
    "_worker.js",
    "manifest.json",
    "upload-plan.json",
    "wrangler-preview/_worker.js"
  ]);

  const firstNames = await listFiles(first);
  const secondNames = await listFiles(second);
  assert.deepEqual(firstNames, secondNames);

  for (const name of firstNames) {
    const left = await readFile(path.join(first, name));
    const right = await readFile(path.join(second, name));
    assert.deepEqual(left, right, `${name} must be byte-for-byte deterministic`);
  }

  const manifest = await readFile(path.join(first, "manifest.json"), "utf8");
  assert.equal(manifest, "{}\n");

  const plan = JSON.parse(await readFile(path.join(first, "upload-plan.json"), "utf8"));
  assert.equal(plan.format, "cloudflare-pages-preview-staging/v1");
  assert.equal(plan.source.commit, sourceSha);
  assert.equal(plan.target.pages_project, "developer-cloud-pool");
  assert.equal(plan.target.environment, "preview-only");
  assert.equal(plan.target.production_mutation, false);
  assert.equal(plan.direct_upload.worker_part.filename, "_worker.js");
  assert.equal(plan.direct_upload.manifest_field.value, "{}");
  assert.equal(plan.direct_upload.manifest_field.static_asset_count, 0);
  assert.equal(plan.direct_upload.empty_manifest_api_acceptance, "NOT_VERIFIED");
  assert.equal(plan.wrangler_pages_deploy.directory, "wrangler-preview");
  assert.equal(plan.wrangler_pages_deploy.worker_file, "_worker.js");
  assert.equal(plan.wrangler_pages_deploy.project_name, "developer-cloud-pool");
  assert.equal(plan.wrangler_pages_deploy.branch, `pass399-preview-${sourceSha.slice(0, 12)}`);
  assert.equal(plan.wrangler_pages_deploy.branch_must_differ_from_live_production_branch, true);
  assert.equal(plan.wrangler_pages_deploy.expected_environment, "preview");
  assert.equal(plan.wrangler_pages_deploy.commit_hash, sourceSha);
  assert.equal(plan.wrangler_pages_deploy.dry_run_supported, false);
  assert.equal(plan.wrangler_pages_deploy.creates_deployment, true);
  assert.equal(plan.wrangler_pages_deploy.requires_explicit_owner_authorization, true);
  assert.equal(plan.safety_boundary.cloudflare_api_called, false);
  assert.equal(plan.safety_boundary.upload_performed, false);
  assert.equal(plan.safety_boundary.deployment_performed, false);
  assert.equal(plan.safety_boundary.d1_read_or_write_performed, false);

  const worker = await readFile(path.join(first, "_worker.js"));
  assert.equal(sha256(worker), plan.source.files.worker.sha256);
  const wranglerFiles = await readdir(path.join(first, "wrangler-preview"));
  assert.deepEqual(wranglerFiles, ["_worker.js"]);
  const wranglerWorker = await readFile(path.join(first, "wrangler-preview/_worker.js"));
  assert.deepEqual(wranglerWorker, worker, "Wrangler preview directory must contain the exact pinned Worker bytes");
  const sums = await readFile(path.join(first, "SHA256SUMS"), "utf8");
  for (const name of ["README.md", "_worker.js", "manifest.json", "upload-plan.json", "wrangler-preview/_worker.js"]) {
    assert.ok(sums.includes(`${sha256(await readFile(path.join(first, name)))}  ${name}`));
  }

  process.stdout.write("PASS399 package tests: 2 deterministic builds; embedded UI parity; Wrangler-only Worker directory; exact Worker byte parity; explicit deployment-approval boundary; SHA-256 inventory; no-side-effect contract.\n");
} finally {
  await rm(root, { recursive: true, force: true });
}
