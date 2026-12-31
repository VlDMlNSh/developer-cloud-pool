import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { verifyGitCommitObject, verifyGitTreeObject } from "../src/git-object-integrity.mjs";

const TARGET_COMMIT_SHA = "12b66e3f993286538ee4fcd15df06257c82d85d7";
const MAX_COMMIT_BYTES = 1024 * 1024;
const MAX_TREE_BYTES = 8 * 1024 * 1024;
const MAX_TREE_OBJECTS = 10000;
const MAX_TREE_ENTRIES = 100000;
const MAX_SYMLINKS = 4096;
const MAX_SYMLINK_BYTES = 4096;
const decoder = new TextDecoder("utf-8", { fatal: true });

function git(args, maxBuffer = MAX_TREE_BYTES + 1024 * 1024) {
  return execFileSync("git", args, {
    encoding: null,
    maxBuffer,
    stdio: ["ignore", "pipe", "pipe"]
  });
}

function gitSize(type, sha) {
  const value = git(["cat-file", "-s", sha], 128).toString("ascii").trim();
  if (!/^(0|[1-9][0-9]*)$/.test(value)) throw new Error("GIT_OBJECT_SIZE_INVALID");
  const size = Number(value);
  if (!Number.isSafeInteger(size)) throw new Error("GIT_OBJECT_SIZE_INVALID");
  const actualType = git(["cat-file", "-t", sha], 128).toString("ascii").trim();
  if (actualType !== type) throw new Error("GIT_OBJECT_TYPE_MISMATCH");
  return size;
}

function readObject(type, sha, maxBytes) {
  const size = gitSize(type, sha);
  if (size > maxBytes) throw new Error("GIT_OBJECT_SIZE_LIMIT");
  const bytes = git(["cat-file", type, sha], maxBytes + 1);
  if (bytes.length !== size) throw new Error("GIT_OBJECT_LENGTH_MISMATCH");
  return bytes;
}

function parseLsTree(buffer) {
  const entries = [];
  let offset = 0;
  while (offset < buffer.length) {
    const end = buffer.indexOf(0, offset);
    if (end < 0) throw new Error("LS_TREE_NUL_TERMINATOR_MISSING");
    const record = buffer.subarray(offset, end);
    const tab = record.indexOf(0x09);
    if (tab < 0) throw new Error("LS_TREE_RECORD_INVALID");
    const header = record.subarray(0, tab).toString("ascii");
    const match = /^(040000|100644|100755|120000|160000) (tree|blob|commit) ([a-f0-9]{40})$/.exec(header);
    if (!match) throw new Error("LS_TREE_HEADER_INVALID");
    const name = decoder.decode(record.subarray(tab + 1));
    if (!name || name.includes("/") || name.includes(String.fromCharCode(92)) || name === "." || name === "..") {
      throw new Error("LS_TREE_NAME_INVALID");
    }
    const [, mode, type, sha] = match;
    const expectedType = mode === "040000" ? "tree" : mode === "160000" ? "commit" : "blob";
    if (type !== expectedType) throw new Error("LS_TREE_MODE_TYPE_MISMATCH");
    entries.push({ path: name, mode, type, sha });
    offset = end + 1;
    if (entries.length > MAX_TREE_ENTRIES) throw new Error("TREE_ENTRY_LIMIT");
  }
  return entries;
}

function gitBlobSha(bytes) {
  const header = Buffer.from("blob " + bytes.length + "\0", "ascii");
  return createHash("sha1").update(header).update(bytes).digest("hex");
}

async function main() {
  const checkedOut = git(["rev-parse", "HEAD"]).toString("ascii").trim();
  if (checkedOut !== TARGET_COMMIT_SHA) throw new Error("CHECKOUT_SHA_MISMATCH");

  const commitBytes = readObject("commit", TARGET_COMMIT_SHA, MAX_COMMIT_BYTES);
  const commit = await verifyGitCommitObject({
    expectedSha: TARGET_COMMIT_SHA,
    rawBytes: new Uint8Array(commitBytes),
    maxBytes: MAX_COMMIT_BYTES
  });

  const pending = [{ sha: commit.rootTreeSha, prefix: "", ancestry: new Set() }];
  const treeCache = new Map();
  const symlinks = [];
  let treeOccurrences = 0;
  let entriesVisited = 0;

  while (pending.length) {
    const current = pending.pop();
    if (current.ancestry.has(current.sha)) throw new Error("TREE_CYCLE_DETECTED");
    treeOccurrences += 1;
    if (treeOccurrences > MAX_TREE_OBJECTS) throw new Error("TREE_OBJECT_LIMIT");

    let cached = treeCache.get(current.sha);
    if (!cached) {
      const rawTree = readObject("tree", current.sha, MAX_TREE_BYTES);
      const listing = git(["ls-tree", "-z", current.sha], MAX_TREE_BYTES + 1024 * 1024);
      const apiProjection = parseLsTree(listing);
      const verification = await verifyGitTreeObject({
        expectedSha: current.sha,
        rawBytes: new Uint8Array(rawTree),
        apiEntries: apiProjection,
        maxBytes: MAX_TREE_BYTES,
        maxEntries: MAX_TREE_ENTRIES
      });
      cached = { apiProjection, verification };
      treeCache.set(current.sha, cached);
    }

    const ancestry = new Set(current.ancestry);
    ancestry.add(current.sha);
    for (const entry of cached.apiProjection) {
      entriesVisited += 1;
      if (entriesVisited > MAX_TREE_ENTRIES) throw new Error("TREE_ENTRY_LIMIT");
      const path = current.prefix ? current.prefix + "/" + entry.path : entry.path;
      if (entry.mode === "040000") {
        pending.push({ sha: entry.sha, prefix: path, ancestry });
      } else if (entry.mode === "120000") {
        if (symlinks.length >= MAX_SYMLINKS) throw new Error("SYMLINK_COUNT_LIMIT");
        const size = gitSize("blob", entry.sha);
        if (size > MAX_SYMLINK_BYTES) throw new Error("SYMLINK_BLOB_SIZE_LIMIT");
        const blob = git(["cat-file", "blob", entry.sha], MAX_SYMLINK_BYTES + 1);
        if (blob.length !== size || gitBlobSha(blob) !== entry.sha) {
          throw new Error("SYMLINK_BLOB_HASH_MISMATCH");
        }
        symlinks.push({ path, blobSha: entry.sha });
      }
    }
  }

  symlinks.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const inventory = {
    version: 1,
    targetCommitSha: TARGET_COMMIT_SHA,
    rootTreeSha: commit.rootTreeSha,
    treeObjectsVisited: treeOccurrences,
    uniqueTreeObjectsVerified: treeCache.size,
    treeEntriesVisited: entriesVisited,
    symlinks
  };
  const manifestSha256 = createHash("sha256").update(JSON.stringify(inventory)).digest("hex");
  const evidence = {
    schemaVersion: 1,
    repository: process.env.GITHUB_REPOSITORY ?? null,
    targetCommitSha: TARGET_COMMIT_SHA,
    checkoutSha: checkedOut,
    workflowRef: process.env.GITHUB_WORKFLOW_REF ?? null,
    workflowSha: process.env.GITHUB_WORKFLOW_SHA ?? null,
    runId: process.env.GITHUB_RUN_ID ?? null,
    runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
    commitObjectShaVerified: commit.objectSha,
    rootTreeSha: commit.rootTreeSha,
    uniqueTreeObjectsVerified: treeCache.size,
    treeObjectsVisited: treeOccurrences,
    treeEntriesVisited: entriesVisited,
    symlinkCount: symlinks.length,
    manifestSha256,
    provenanceStatus: "NOT_VERIFIED",
    dispatch: false,
    executionAuthorized: false
  };
  process.stdout.write(JSON.stringify(evidence, null, 2) + "\n");
}

main().catch((error) => {
  process.stderr.write("PASS417 raw Git object proof failed: " + error.message + "\n");
  process.exitCode = 1;
});
