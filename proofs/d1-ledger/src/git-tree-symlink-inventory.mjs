const SHA40 = /^[a-f0-9]{40}$/;
const MAX_TREE_OBJECTS = 10000;
const MAX_TREE_ENTRIES = 100000;
const MAX_TREE_DEPTH = 128;
const MAX_SYMLINKS = 4096;
const MAX_SYMLINK_BLOB_BYTES = 4096;
const MAX_POLICY_PATH_LENGTH = 1024;
const MAX_POLICY_SEGMENTS = 32;

function fail(code) {
  const error = new TypeError("INVALID_GIT_TREE_INVENTORY: " + code);
  error.code = code;
  throw error;
}

function isSha(value) {
  return typeof value === "string" && SHA40.test(value);
}

function validateTreeEntryName(name) {
  if (typeof name !== "string" || name.length === 0 ||
      name === "." || name === ".." ||
      name.includes("/") || name.includes("\\") ||
      /[\u0000-\u001f\u007f]/.test(name) ||
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(name)) {
    fail("TREE_ENTRY_NAME_INVALID");
  }
}

function validatePolicySymlinkPath(path) {
  if (typeof path !== "string" || path.length === 0 ||
      path.length > MAX_POLICY_PATH_LENGTH) fail("SYMLINK_PATH_UNSUPPORTED");
  const segments = path.split("/");
  if (segments.length > MAX_POLICY_SEGMENTS) fail("SYMLINK_PATH_UNSUPPORTED");
  for (const segment of segments) {
    if (segment.length === 0 || segment.length > 255 ||
        segment === "." || segment === ".." ||
        !/^[A-Za-z0-9._!-]+$/.test(segment)) {
      fail("SYMLINK_PATH_UNSUPPORTED");
    }
  }
}


async function gitBlobSha(bytes) {
  const header = new TextEncoder().encode("blob " + bytes.length + "\0");
  const objectBytes = new Uint8Array(header.length + bytes.length);
  objectBytes.set(header, 0);
  objectBytes.set(bytes, header.length);
  const digest = await globalThis.crypto.subtle.digest("SHA-1", objectBytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

function decodeBase64(value) {
  if (typeof atob !== "function") fail("BASE64_DECODER_UNAVAILABLE");
  let binary;
  try {
    binary = atob(value.replace(/[\t\n\r ]/g, ""));
  } catch {
    fail("SYMLINK_BLOB_BASE64_INVALID");
  }
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function validateTreeEntry(entry) {
  if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
    fail("TREE_ENTRY_INVALID");
  }
  validateTreeEntryName(entry.path);
  if (!isSha(entry.sha)) fail("TREE_ENTRY_SHA_INVALID");

  const valid = (
    (entry.mode === "040000" && entry.type === "tree") ||
    ((entry.mode === "100644" || entry.mode === "100755") && entry.type === "blob") ||
    (entry.mode === "120000" && entry.type === "blob") ||
    (entry.mode === "160000" && entry.type === "commit")
  );
  if (!valid) fail("TREE_ENTRY_MODE_TYPE_INVALID");

  if (entry.mode === "120000" &&
      (!Number.isSafeInteger(entry.size) || entry.size < 0 ||
       entry.size > MAX_SYMLINK_BLOB_BYTES)) {
    fail("SYMLINK_BLOB_SIZE_INVALID");
  }
}

/**
 * Builds a deterministic Git-tree symlink inventory from an injected,
 * read-only Git object provider. Every tree is fetched non-recursively;
 * truncated responses, missing objects, malformed entries and bound
 * exhaustion fail closed. The result is not an authenticated attestation.
 */
export async function buildGitTreeSymlinkInventory({
  targetCommitSha,
  getCommit,
  getTree,
  getBlob
}) {
  if (!isSha(targetCommitSha)) fail("TARGET_COMMIT_SHA_INVALID");
  if (typeof getCommit !== "function" ||
      typeof getTree !== "function" ||
      typeof getBlob !== "function") fail("OBJECT_PROVIDER_INVALID");

  const commit = await getCommit(targetCommitSha);
  if (commit === null || typeof commit !== "object" ||
      commit.sha !== targetCommitSha || !isSha(commit.tree?.sha)) {
    fail("COMMIT_OBJECT_MISMATCH");
  }
  const rootTreeSha = commit.tree.sha;

  const pending = [{
    treeSha: rootTreeSha,
    prefix: "",
    depth: 0,
    ancestry: new Set()
  }];
  const treeCache = new Map();
  const symlinks = [];
  const seenPaths = new Set();
  let visitedTreeOccurrences = 0;
  let visitedEntries = 0;

  while (pending.length > 0) {
    const current = pending.pop();
    if (current.depth > MAX_TREE_DEPTH) fail("TREE_DEPTH_LIMIT");
    if (current.ancestry.has(current.treeSha)) fail("TREE_CYCLE_DETECTED");

    visitedTreeOccurrences += 1;
    if (visitedTreeOccurrences > MAX_TREE_OBJECTS) fail("TREE_OBJECT_LIMIT");

    let tree = treeCache.get(current.treeSha);
    if (!tree) {
      tree = await getTree(current.treeSha);
      if (tree === null || typeof tree !== "object" ||
          tree.sha !== current.treeSha) fail("TREE_OBJECT_MISMATCH");
      if (tree.truncated !== false) fail("TREE_TRUNCATED_OR_UNVERIFIED");
      if (!Array.isArray(tree.tree)) fail("TREE_ENTRIES_INVALID");
      treeCache.set(current.treeSha, tree);
    }

    const ancestry = new Set(current.ancestry);
    ancestry.add(current.treeSha);

    for (const entry of tree.tree) {
      visitedEntries += 1;
      if (visitedEntries > MAX_TREE_ENTRIES) fail("TREE_ENTRY_LIMIT");
      validateTreeEntry(entry);
      const path = current.prefix ? current.prefix + "/" + entry.path : entry.path;
      if (seenPaths.has(path)) fail("TREE_PATH_DUPLICATE");
      seenPaths.add(path);

      if (entry.mode === "040000") {
        pending.push({
          treeSha: entry.sha,
          prefix: path,
          depth: current.depth + 1,
          ancestry
        });
        continue;
      }

      if (entry.mode === "120000") {
        validatePolicySymlinkPath(path);
        const blob = await getBlob(entry.sha);
        if (blob === null || typeof blob !== "object" ||
            blob.sha !== entry.sha ||
            !Number.isSafeInteger(blob.size) ||
            blob.size !== entry.size ||
            blob.size > MAX_SYMLINK_BLOB_BYTES ||
            typeof blob.content !== "string" ||
            blob.encoding !== "base64") {
          fail("SYMLINK_BLOB_OBJECT_MISMATCH");
        }
        const blobBytes = decodeBase64(blob.content);
        if (blobBytes.length !== blob.size ||
            await gitBlobSha(blobBytes) !== entry.sha) {
          fail("SYMLINK_BLOB_CONTENT_HASH_MISMATCH");
        }
        symlinks.push({ path, blobSha: entry.sha });
        if (symlinks.length > MAX_SYMLINKS) fail("SYMLINK_COUNT_LIMIT");
      }
    }
  }

  symlinks.sort((left, right) =>
    left.path < right.path ? -1 : left.path > right.path ? 1 : 0
  );

  const immutableSymlinks = Object.freeze(symlinks.map((entry) =>
    Object.freeze({ path: entry.path, blobSha: entry.blobSha })
  ));
  const manifest = Object.freeze({
    version: 1,
    targetCommitSha,
    rootTreeSha,
    complete: true,
    treeObjectsVisited: visitedTreeOccurrences,
    treeEntriesVisited: visitedEntries,
    symlinks: immutableSymlinks
  });
  const canonicalManifest = JSON.stringify(manifest);
  if (!globalThis.crypto?.subtle || typeof TextEncoder !== "function") {
    fail("SHA256_UNAVAILABLE");
  }
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonicalManifest)
  );
  const manifestSha256 = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  return Object.freeze({
    targetCommitSha,
    rootTreeSha,
    inventory: Object.freeze({
      targetSha: targetCommitSha,
      complete: true,
      paths: Object.freeze(symlinks.map((entry) => entry.path))
    }),
    manifest: Object.freeze(manifest),
    manifestSha256,
    provenanceStatus: "NOT_VERIFIED",
    dispatch: false,
    executionAuthorized: false
  });
}
