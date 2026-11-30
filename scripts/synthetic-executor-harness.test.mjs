import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

const MAX_ARTIFACT_BYTES = 64 * 1024;
const MAX_OUTPUT_BYTES = 4 * 1024;
const PROCESS_TIMEOUT_MS = 750;

export function createTaskWorkspace(parent = os.tmpdir()) {
  return fs.mkdtempSync(path.join(parent, "cloud-pool-task-"));
}

export function resolveArtifactPath(root, relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0 || path.isAbsolute(relativePath)) {
    throw new Error("ARTIFACT_PATH_INVALID");
  }
  const normalized = path.normalize(relativePath);
  if (normalized === ".." || normalized.startsWith(".." + path.sep)) {
    throw new Error("ARTIFACT_PATH_TRAVERSAL");
  }
  const absoluteRoot = fs.realpathSync(root);
  const candidate = path.resolve(absoluteRoot, normalized);
  if (!candidate.startsWith(absoluteRoot + path.sep)) throw new Error("ARTIFACT_PATH_ESCAPE");
  let cursor = absoluteRoot;
  for (const part of normalized.split(path.sep)) {
    cursor = path.join(cursor, part);
    if (fs.existsSync(cursor) && fs.lstatSync(cursor).isSymbolicLink()) {
      throw new Error("ARTIFACT_SYMLINK_FORBIDDEN");
    }
  }
  return candidate;
}

export function verifyArtifact(root, relativePath, expectedSha256, maxBytes = MAX_ARTIFACT_BYTES) {
  const file = resolveArtifactPath(root, relativePath);
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error("ARTIFACT_NOT_REGULAR_FILE");
  if (stat.size > maxBytes) throw new Error("ARTIFACT_TOO_LARGE");
  const digest = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  if (digest !== expectedSha256) throw new Error("ARTIFACT_DIGEST_MISMATCH");
  return { path: relativePath, size: stat.size, sha256: digest };
}

export function boundOutput(value, maxBytes = MAX_OUTPUT_BYTES) {
  const buffer = Buffer.from(String(value), "utf8");
  if (buffer.length > maxBytes) throw new Error("OUTPUT_TOO_LARGE");
  return buffer.toString("utf8");
}

export function runBoundedChild(args, timeoutMs = PROCESS_TIMEOUT_MS) {
  if (!Array.isArray(args) || args.length === 0 || args.some((item) => typeof item !== "string")) {
    throw new Error("CHILD_ARGUMENTS_INVALID");
  }
  const result = spawnSync(args[0], args.slice(1), {
    encoding: "utf8",
    timeout: timeoutMs,
    maxBuffer: MAX_OUTPUT_BYTES,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
    env: { PATH: process.env.PATH || "" }
  });
  if (result.error?.code === "ETIMEDOUT") throw new Error("CHILD_TIMEOUT");
  if (result.error?.code === "ENOBUFS") throw new Error("CHILD_OUTPUT_TOO_LARGE");
  if (result.error) throw new Error("CHILD_EXECUTION_ERROR: " + result.error.code);
  if (result.status !== 0) throw new Error("CHILD_EXIT_NONZERO: " + result.status);
  return boundOutput(result.stdout);
}

test("task workspaces are unique and do not share files", () => {
  const first = createTaskWorkspace();
  const second = createTaskWorkspace();
  try {
    assert.notEqual(first, second);
    fs.writeFileSync(path.join(first, "task.txt"), "one");
    assert.equal(fs.existsSync(path.join(second, "task.txt")), false);
  } finally {
    fs.rmSync(first, { recursive: true, force: true });
    fs.rmSync(second, { recursive: true, force: true });
  }
});

test("artifact verifier accepts exact digest and rejects traversal", () => {
  const root = createTaskWorkspace();
  try {
    const data = Buffer.from("synthetic-artifact");
    fs.writeFileSync(path.join(root, "result.bin"), data);
    const digest = crypto.createHash("sha256").update(data).digest("hex");
    assert.equal(verifyArtifact(root, "result.bin", digest).sha256, digest);
    assert.throws(() => resolveArtifactPath(root, "../outside"), /ARTIFACT_PATH_TRAVERSAL/);
    assert.throws(() => verifyArtifact(root, "result.bin", "0".repeat(64)), /ARTIFACT_DIGEST_MISMATCH/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("artifact verifier rejects symlinks and oversized files", (t) => {
  const root = createTaskWorkspace();
  try {
    fs.writeFileSync(path.join(root, "large.bin"), Buffer.alloc(MAX_ARTIFACT_BYTES + 1));
    assert.throws(() => verifyArtifact(root, "large.bin", "0".repeat(64)), /ARTIFACT_TOO_LARGE/);
    const outside = path.join(root, "outside.txt");
    fs.writeFileSync(outside, "outside");
    const link = path.join(root, "link.txt");
    try {
      fs.symlinkSync(outside, link);
      assert.throws(() => resolveArtifactPath(root, "link.txt"), /ARTIFACT_SYMLINK_FORBIDDEN/);
    } catch (error) {
      if (error.code === "EPERM" || error.code === "ENOSYS") t.skip("symlink creation unavailable on this runner");
      else throw error;
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("output is bounded and child process timeout is enforced", () => {
  assert.equal(boundOutput("ok"), "ok");
  assert.throws(() => boundOutput("x".repeat(MAX_OUTPUT_BYTES + 1)), /OUTPUT_TOO_LARGE/);
  assert.throws(
    () => runBoundedChild([process.execPath, "-e", "setTimeout(() => {}, 5000)"], 100),
    /CHILD_TIMEOUT/
  );
});

test("child execution is argument-vector only and nonzero exit fails closed", () => {
  assert.throws(() => runBoundedChild("node -e process.exit(0)"), /CHILD_ARGUMENTS_INVALID/);
  assert.throws(() => runBoundedChild([process.execPath, "-e", "process.exit(7)"]), /CHILD_EXIT_NONZERO/);
});
