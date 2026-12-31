import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const LIMITS = Object.freeze({
  commitBytes: 1024 * 1024,
  treeBytes: 8 * 1024 * 1024,
  blobBytes: 16 * 1024 * 1024,
  totalBytes: 128 * 1024 * 1024,
  objects: 100000,
  treeOccurrences: 10000,
  entries: 100000,
  depth: 64,
  pathBytes: 4096
});
const MODES = new Set(["40000", "100644", "100755", "120000", "160000"]);
const utf8 = new TextDecoder("utf-8", { fatal: true });

export function gitObjectSha(type, bytes) {
  if (!["commit", "tree", "blob"].includes(type)) throw new Error("GIT_OBJECT_TYPE_UNSUPPORTED");
  const body = Buffer.from(bytes);
  const header = Buffer.from(type + " " + body.length + "\0", "ascii");
  return createHash("sha1").update(header).update(body).digest("hex");
}

export function verifyGitObject(type, expectedSha, bytes) {
  if (!/^[a-f0-9]{40}$/.test(expectedSha)) throw new Error("GIT_OBJECT_SHA_INVALID");
  const actual = gitObjectSha(type, bytes);
  if (actual !== expectedSha) throw new Error("GIT_OBJECT_HASH_MISMATCH");
  return actual;
}

export function parseCommitRootTree(bytes) {
  const body = Buffer.from(bytes);
  const separator = body.indexOf(Buffer.from("\n\n"));
  if (separator < 0) throw new Error("COMMIT_HEADER_SEPARATOR_MISSING");
  const header = body.subarray(0, separator).toString("utf8");
  const matches = header.split("\n").filter(line => line.startsWith("tree "));
  if (matches.length !== 1 || !/^tree [a-f0-9]{40}$/.test(matches[0])) {
    throw new Error("COMMIT_ROOT_TREE_HEADER_INVALID");
  }
  return matches[0].slice(5);
}

export function parseTreeEntries(bytes) {
  const body = Buffer.from(bytes);
  const entries = [];
  const names = new Set();
  let offset = 0;
  while (offset < body.length) {
    const space = body.indexOf(0x20, offset);
    if (space <= offset) throw new Error("TREE_MODE_SEPARATOR_INVALID");
    const nul = body.indexOf(0x00, space + 1);
    if (nul <= space + 1 || nul + 21 > body.length) throw new Error("TREE_ENTRY_TRUNCATED");
    const mode = body.subarray(offset, space).toString("ascii");
    if (!MODES.has(mode)) throw new Error("TREE_MODE_UNSUPPORTED");
    const nameBytes = body.subarray(space + 1, nul);
    if (nameBytes.length > 255) throw new Error("TREE_NAME_TOO_LONG");
    const name = utf8.decode(nameBytes);
    if (!name || name === "." || name === ".." || name.includes("/") || name.includes("\\") ||
        /[\u0000-\u001f\u007f]/u.test(name)) throw new Error("TREE_NAME_INVALID");
    if (names.has(name)) throw new Error("TREE_DUPLICATE_NAME");
    names.add(name);
    const objectSha = body.subarray(nul + 1, nul + 21).toString("hex");
    const type = mode === "40000" ? "tree" : mode === "160000" ? "commit" : "blob";
    entries.push({ name, mode, type, sha: objectSha });
    offset = nul + 21;
  }
  return entries;
}

function git(args, maxBuffer) {
  return execFileSync("git", args, {
    encoding: null,
    maxBuffer,
    stdio: ["ignore", "pipe", "pipe"]
  });
}

function objectSize(type, sha) {
  const actualType = git(["cat-file", "-t", sha], 256).toString("ascii").trim();
  if (actualType !== type) throw new Error("GIT_OBJECT_TYPE_MISMATCH");
  const raw = git(["cat-file", "-s", sha], 256).toString("ascii").trim();
  if (!/^(0|[1-9][0-9]*)$/.test(raw)) throw new Error("GIT_OBJECT_SIZE_INVALID");
  const size = Number(raw);
  if (!Number.isSafeInteger(size)) throw new Error("GIT_OBJECT_SIZE_INVALID");
  return size;
}

function main(targetSha) {
  if (!/^[a-f0-9]{40}$/.test(targetSha ?? "")) throw new Error("TARGET_COMMIT_SHA_INVALID");
  const targetType = git(["cat-file", "-t", targetSha], 256).toString("ascii").trim();
  if (targetType !== "commit") throw new Error("TARGET_OBJECT_NOT_COMMIT");

  const objectCache = new Map();
  let totalBytes = 0;
  function readVerified(type, sha) {
    const key = type + ":" + sha;
    if (objectCache.has(key)) return objectCache.get(key);
    if (objectCache.size >= LIMITS.objects) throw new Error("OBJECT_COUNT_LIMIT");
    const size = objectSize(type, sha);
    const max = type === "commit" ? LIMITS.commitBytes : type === "tree" ? LIMITS.treeBytes : LIMITS.blobBytes;
    if (size > max) throw new Error("OBJECT_SIZE_LIMIT");
    totalBytes += size;
    if (totalBytes > LIMITS.totalBytes) throw new Error("TOTAL_OBJECT_BYTES_LIMIT");
    const bytes = git(["cat-file", type, sha], max + 1);
    if (bytes.length !== size) throw new Error("GIT_OBJECT_LENGTH_MISMATCH");
    verifyGitObject(type, sha, bytes);
    objectCache.set(key, bytes);
    return bytes;
  }

  const commitBytes = readVerified("commit", targetSha);
  const rootTreeSha = parseCommitRootTree(commitBytes);
  const pending = [{ sha: rootTreeSha, prefix: "", ancestry: new Set(), depth: 0 }];
  const treeObjects = new Set();
  const blobObjects = new Set();
  const manifestEntries = [];
  const seenPaths = new Set();
  let treeOccurrences = 0;
  let treeEntriesVisited = 0;
  let symlinkCount = 0;
  let gitlinkCount = 0;

  while (pending.length) {
    const current = pending.pop();
    if (current.ancestry.has(current.sha)) throw new Error("TREE_CYCLE_DETECTED");
    if (current.depth > LIMITS.depth) throw new Error("TREE_DEPTH_LIMIT");
    treeOccurrences += 1;
    if (treeOccurrences > LIMITS.treeOccurrences) throw new Error("TREE_OCCURRENCE_LIMIT");
    const rawTree = readVerified("tree", current.sha);
    treeObjects.add(current.sha);
    const entries = parseTreeEntries(rawTree);
    const ancestry = new Set(current.ancestry);
    ancestry.add(current.sha);

    for (const entry of entries) {
      treeEntriesVisited += 1;
      if (treeEntriesVisited > LIMITS.entries) throw new Error("TREE_ENTRY_LIMIT");
      const path = current.prefix ? current.prefix + "/" + entry.name : entry.name;
      if (Buffer.byteLength(path, "utf8") > LIMITS.pathBytes) throw new Error("TREE_PATH_LENGTH_LIMIT");
      if (seenPaths.has(path)) throw new Error("TREE_PATH_DUPLICATE");
      seenPaths.add(path);

      if (entry.type === "tree") {
        pending.push({ sha: entry.sha, prefix: path, ancestry, depth: current.depth + 1 });
        continue;
      }
      if (entry.type === "commit") {
        gitlinkCount += 1;
        manifestEntries.push({ path, mode: entry.mode, type: "gitlink", sha: entry.sha });
        continue;
      }
      readVerified("blob", entry.sha);
      blobObjects.add(entry.sha);
      if (entry.mode === "120000") symlinkCount += 1;
      manifestEntries.push({ path, mode: entry.mode, type: entry.mode === "120000" ? "symlink" : "blob", sha: entry.sha });
    }
  }

  manifestEntries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const manifest = { version: 1, targetCommitSha: targetSha, rootTreeSha, entries: manifestEntries };
  const manifestSha256 = createHash("sha256").update(JSON.stringify(manifest)).digest("hex");
  return {
    schemaVersion: 1,
    repository: process.env.PASS419_REPOSITORY ?? null,
    targetCommitSha: targetSha,
    candidateSha: process.env.PASS419_CANDIDATE_SHA ?? null,
    baseCommitSha: process.env.PASS419_BASE_SHA || null,
    callerEvent: process.env.GITHUB_EVENT_NAME ?? null,
    runId: process.env.GITHUB_RUN_ID ?? null,
    runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
    trustedWorkflowRepository: process.env.PASS419_WORKFLOW_REPOSITORY ?? null,
    trustedWorkflowFilePath: process.env.PASS419_WORKFLOW_FILE_PATH ?? null,
    trustedWorkflowRef: process.env.PASS419_WORKFLOW_REF ?? null,
    trustedWorkflowSha: process.env.PASS419_WORKFLOW_SHA ?? null,
    rootTreeSha,
    commitObjectsVerified: 1,
    uniqueTreeObjectsVerified: treeObjects.size,
    treeOccurrences,
    uniqueBlobObjectsVerified: blobObjects.size,
    treeEntriesVisited,
    symlinkCount,
    gitlinkCount,
    totalObjectBytesVerified: totalBytes,
    manifestSha256,
    provenanceStatus: "NOT_VERIFIED",
    dispatch: false,
    executionAuthorized: false
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const evidence = main(process.argv[2]);
    process.stdout.write(JSON.stringify(evidence, null, 2) + "\n");
  } catch (error) {
    process.stderr.write("PASS419 trusted runner proof failed: " + error.message + "\n");
    process.exitCode = 1;
  }
}
