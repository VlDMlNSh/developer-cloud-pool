import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import test from "node:test";

const MAX_ARTIFACT_BYTES = 64 * 1024;
const MAX_OUTPUT_BYTES = 4 * 1024;
const PROCESS_TIMEOUT_MS = 750;
const PROCESS_KILL_GRACE_MS = 100;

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

function sameArtifactSnapshot(before, after) {
  return before.dev === after.dev &&
    before.ino === after.ino &&
    before.mode === after.mode &&
    before.nlink === after.nlink &&
    before.size === after.size &&
    before.mtimeNs === after.mtimeNs &&
    before.ctimeNs === after.ctimeNs;
}

export function verifyArtifact(root, relativePath, expectedSha256, maxBytes = MAX_ARTIFACT_BYTES) {
  const file = resolveArtifactPath(root, relativePath);
  const noFollow = fs.constants.O_NOFOLLOW;
  if (typeof noFollow !== "number") throw new Error("ARTIFACT_NOFOLLOW_UNSUPPORTED");

  let descriptor;
  try {
    descriptor = fs.openSync(file, fs.constants.O_RDONLY | noFollow);
  } catch (error) {
    if (error && error.code === "ELOOP") throw new Error("ARTIFACT_SYMLINK_FORBIDDEN");
    throw new Error("ARTIFACT_OPEN_FAILED");
  }

  try {
    const before = fs.fstatSync(descriptor, { bigint: true });
    if (!before.isFile()) throw new Error("ARTIFACT_NOT_REGULAR_FILE");
    if (before.nlink !== 1n) throw new Error("ARTIFACT_HARDLINK_FORBIDDEN");
    if (before.size > BigInt(maxBytes)) throw new Error("ARTIFACT_TOO_LARGE");

    // Read and hash through the same descriptor that was opened with O_NOFOLLOW.
    const bytes = fs.readFileSync(descriptor);
    const after = fs.fstatSync(descriptor, { bigint: true });
    if (!sameArtifactSnapshot(before, after) || BigInt(bytes.length) !== after.size) {
      throw new Error("ARTIFACT_CHANGED_DURING_READ");
    }

    const digest = crypto.createHash("sha256").update(bytes).digest("hex");
    if (digest !== expectedSha256) throw new Error("ARTIFACT_DIGEST_MISMATCH");
    return { path: relativePath, size: bytes.length, sha256: digest };
  } finally {
    fs.closeSync(descriptor);
  }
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
  if (process.platform === "win32") throw new Error("PROCESS_GROUP_UNSUPPORTED");
  const child = spawn(args[0], args.slice(1), {
    detached: true,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
    env: { PATH: process.env.PATH || "" }
  });

  return new Promise((resolve, reject) => {
    const stdout = [];
    const stderr = [];
    let outputBytes = 0;
    let failure = null;
    let terminating = false;
    let killSent = false;
    let closed = false;
    let settled = false;
    let timeoutHandle;
    let killHandle;

    const signalGroup = (signal) => {
      if (!child.pid) return;
      try {
        process.kill(-child.pid, signal);
      } catch (error) {
        if (error.code !== "ESRCH") throw error;
      }
    };

    const finish = () => {
      if (settled || !closed || (terminating && !killSent)) return;
      settled = true;
      clearTimeout(timeoutHandle);
      clearTimeout(killHandle);
      if (failure) reject(failure);
      else resolve(boundOutput(Buffer.concat(stdout).toString("utf8")));
    };

    const terminateGroup = (reason = null) => {
      if (terminating) return;
      terminating = true;
      if (reason) failure = reason;
      clearTimeout(timeoutHandle);
      try {
        signalGroup("SIGTERM");
      } catch {
        failure = new Error("CHILD_PROCESS_GROUP_TERMINATION_FAILED");
      }
      killHandle = setTimeout(() => {
        try {
          signalGroup("SIGKILL");
        } catch {
          failure = new Error("CHILD_PROCESS_GROUP_KILL_FAILED");
        }
        killSent = true;
        finish();
      }, PROCESS_KILL_GRACE_MS);
    };

    const collect = (target, chunk) => {
      if (failure) return;
      outputBytes += chunk.length;
      if (outputBytes > MAX_OUTPUT_BYTES) {
        terminateGroup(new Error("CHILD_OUTPUT_TOO_LARGE"));
        return;
      }
      target.push(chunk);
    };

    child.stdout.on("data", (chunk) => collect(stdout, chunk));
    child.stderr.on("data", (chunk) => collect(stderr, chunk));
    child.once("error", () => {
      failure = new Error("CHILD_EXECUTION_ERROR");
      closed = true;
      killSent = true;
      finish();
    });
    child.once("close", (code) => {
      closed = true;
      if (!failure && code !== 0) failure = new Error("CHILD_EXIT_NONZERO: " + code);
      terminateGroup();
      finish();
    });
    timeoutHandle = setTimeout(() => terminateGroup(new Error("CHILD_TIMEOUT")), timeoutMs);
  });
}

export function verifyArtifactManifest(root, manifest, maxTotalBytes = MAX_ARTIFACT_BYTES) {
  if (!Array.isArray(manifest) || manifest.length === 0) throw new Error("MANIFEST_INVALID");
  const seen = new Set();
  let totalBytes = 0;
  const verified = manifest.map((entry) => {
    if (!entry || typeof entry !== "object" ||
        typeof entry.path !== "string" ||
        !Number.isSafeInteger(entry.size) || entry.size < 0 ||
        typeof entry.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(entry.sha256)) {
      throw new Error("MANIFEST_ENTRY_INVALID");
    }
    if (seen.has(entry.path)) throw new Error("MANIFEST_DUPLICATE_PATH");
    seen.add(entry.path);
    const actual = verifyArtifact(root, entry.path, entry.sha256, MAX_ARTIFACT_BYTES);
    if (actual.size !== entry.size) throw new Error("MANIFEST_SIZE_MISMATCH");
    totalBytes += actual.size;
    if (totalBytes > maxTotalBytes) throw new Error("MANIFEST_TOTAL_TOO_LARGE");
    return actual;
  });
  return { artifacts: verified, totalBytes };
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

test("artifact verifier opens with no-follow and reads from the verified descriptor", (t) => {
  const root = createTaskWorkspace();
  const outsideRoot = createTaskWorkspace();
  const originalReadFileSync = fs.readFileSync;
  const originalLstatSync = fs.lstatSync;
  let descriptorRead = false;
  try {
    const data = Buffer.from("descriptor-bound-artifact");
    const outside = path.join(outsideRoot, "outside.txt");
    const link = path.join(root, "link.txt");
    fs.writeFileSync(outside, data);
    fs.symlinkSync(outside, link);

    fs.readFileSync = function (target, ...args) {
      if (Number.isInteger(target)) descriptorRead = true;
      return originalReadFileSync.call(fs, target, ...args);
    };

    const digest = crypto.createHash("sha256").update(data).digest("hex");
    // Simulate a symlink appearing after the pathname precheck: force that check to miss it.
    fs.lstatSync = function (target, ...args) {
      if (path.resolve(String(target)) === path.resolve(link)) return { isSymbolicLink: () => false };
      return originalLstatSync.call(fs, target, ...args);
    };
    assert.throws(() => verifyArtifact(root, "link.txt", digest), /ARTIFACT_SYMLINK_FORBIDDEN/);
    fs.lstatSync = originalLstatSync;
    fs.readFileSync = originalReadFileSync;

    fs.writeFileSync(path.join(root, "result.bin"), data);
    assert.equal(verifyArtifact(root, "result.bin", digest).sha256, digest);
    assert.equal(descriptorRead, true, "artifact bytes must be read through an integer file descriptor");
  } catch (error) {
    if (error.code === "ARTIFACT_NOFOLLOW_UNSUPPORTED") t.skip("O_NOFOLLOW is unavailable on this platform");
    else throw error;
  } finally {
    fs.readFileSync = originalReadFileSync;
    fs.lstatSync = originalLstatSync;
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outsideRoot, { recursive: true, force: true });
  }
});

test("artifact verifier rejects symlinks, hardlinks and oversized files", (t) => {
  const root = createTaskWorkspace();
  let outsideRoot;
  try {
    fs.writeFileSync(path.join(root, "large.bin"), Buffer.alloc(MAX_ARTIFACT_BYTES + 1));
    assert.throws(() => verifyArtifact(root, "large.bin", "0".repeat(64)), /ARTIFACT_TOO_LARGE/);
    outsideRoot = createTaskWorkspace();
    const outside = path.join(outsideRoot, "outside.txt");
    fs.writeFileSync(outside, "outside");
    const hardlink = path.join(root, "hardlink.txt");
    try {
      fs.linkSync(outside, hardlink);
      const hardlinkDigest = crypto.createHash("sha256").update(fs.readFileSync(outside)).digest("hex");
      assert.throws(() => verifyArtifact(root, "hardlink.txt", hardlinkDigest), /ARTIFACT_HARDLINK_FORBIDDEN/);
    } catch (error) {
      if (error.code !== "EPERM" && error.code !== "ENOSYS" && error.code !== "EOPNOTSUPP") throw error;
      t.skip("hardlink creation unavailable on this runner");
    }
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
    if (typeof outsideRoot !== "undefined") fs.rmSync(outsideRoot, { recursive: true, force: true });
  }
});

test("output is bounded and child process timeout is enforced", async () => {
  assert.equal(boundOutput("ok"), "ok");
  assert.throws(() => boundOutput("x".repeat(MAX_OUTPUT_BYTES + 1)), /OUTPUT_TOO_LARGE/);
  await assert.rejects(
    runBoundedChild([process.execPath, "-e", "setTimeout(() => {}, 5000)"], 100),
    /CHILD_TIMEOUT/
  );
});

test("child execution is argument-vector only and nonzero exit fails closed", async () => {
  assert.throws(() => runBoundedChild("node -e process.exit(0)"), /CHILD_ARGUMENTS_INVALID/);
  await assert.rejects(runBoundedChild([process.execPath, "-e", "process.exit(7)"]), /CHILD_EXIT_NONZERO/);
});

test("artifact manifest validates every digest, size, uniqueness and total budget", () => {
  const root = createTaskWorkspace();
  try {
    const first = Buffer.from("manifest-one");
    const second = Buffer.from("manifest-two");
    fs.writeFileSync(path.join(root, "one.bin"), first);
    fs.writeFileSync(path.join(root, "two.bin"), second);
    const digest = (value) => crypto.createHash("sha256").update(value).digest("hex");
    const manifest = [
      { path: "one.bin", size: first.length, sha256: digest(first) },
      { path: "two.bin", size: second.length, sha256: digest(second) }
    ];
    const result = verifyArtifactManifest(root, manifest);
    assert.equal(result.artifacts.length, 2);
    assert.equal(result.totalBytes, first.length + second.length);
    assert.throws(() => verifyArtifactManifest(root, [...manifest, manifest[0]]), /MANIFEST_DUPLICATE_PATH/);
    assert.throws(() => verifyArtifactManifest(root, [{ ...manifest[0], size: 999 }]), /MANIFEST_SIZE_MISMATCH/);
    assert.throws(() => verifyArtifactManifest(root, manifest, 4), /MANIFEST_TOTAL_TOO_LARGE/);
    assert.throws(() => verifyArtifactManifest(root, [{ ...manifest[0], sha256: "bad" }]), /MANIFEST_ENTRY_INVALID/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});


test("timeout terminates the detached process group, including a SIGTERM-resistant descendant", async (t) => {
  if (process.platform === "win32") {
    t.skip("POSIX process-group signaling is unavailable on Windows");
    return;
  }
  const root = createTaskWorkspace();
  const pidFile = path.join(root, "descendant.pid");
  const marker = path.join(root, "descendant-survived.txt");
  try {
    const descendant = [
      'process.on("SIGTERM", () => {});',
      'setTimeout(() => require("node:fs").writeFileSync(' + JSON.stringify(marker) + ', "survived"), 1800);'
    ].join("");
    const parent = [
      'const { spawn } = require("node:child_process");',
      'const fs = require("node:fs");',
      'const child = spawn(process.execPath, ["-e", ' + JSON.stringify(descendant) + '], { stdio: "ignore" });',
      'fs.writeFileSync(' + JSON.stringify(pidFile) + ', String(child.pid));',
      'setTimeout(() => {}, 5000);'
    ].join("");
    await assert.rejects(
      runBoundedChild([process.execPath, "-e", parent], 700),
      /CHILD_TIMEOUT/
    );
    assert.equal(fs.existsSync(pidFile), true, "descendant must have started before timeout");
    await new Promise((resolve) => setTimeout(resolve, 1400));
    assert.equal(fs.existsSync(marker), false, "descendant must not execute delayed action after group kill");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
