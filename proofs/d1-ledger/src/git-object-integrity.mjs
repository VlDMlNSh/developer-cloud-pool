const SHA40 = /^[a-f0-9]{40}$/;
const DEFAULT_MAX_COMMIT_BYTES = 1024 * 1024;
const DEFAULT_MAX_TREE_BYTES = 8 * 1024 * 1024;
const DEFAULT_MAX_TREE_ENTRIES = 100000;

function fail(code) {
  const error = new TypeError("INVALID_GIT_OBJECT: " + code);
  error.code = code;
  throw error;
}

function isBytes(value) {
  return value instanceof Uint8Array;
}

function hex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashGitObject(type, payload, maxBytes) {
  if (type !== "commit" && type !== "tree") fail("OBJECT_TYPE_UNSUPPORTED");
  if (!isBytes(payload)) fail("OBJECT_BYTES_INVALID");
  if (payload.byteLength > maxBytes) fail("OBJECT_SIZE_LIMIT");
  if (!globalThis.crypto?.subtle) fail("SHA1_UNAVAILABLE");

  const header = new TextEncoder().encode(type + " " + payload.byteLength + "\0");
  const framed = new Uint8Array(header.byteLength + payload.byteLength);
  framed.set(header, 0);
  framed.set(payload, header.byteLength);
  const digest = await globalThis.crypto.subtle.digest("SHA-1", framed);
  return hex(new Uint8Array(digest));
}

/**
 * Verify a raw Git commit object body and extract its single root tree SHA.
 * rawBytes excludes Git's "<type> <size>\\0" object header.
 */
export async function verifyGitCommitObject({
  expectedSha,
  rawBytes,
  maxBytes = DEFAULT_MAX_COMMIT_BYTES
}) {
  if (typeof expectedSha !== "string" || !SHA40.test(expectedSha)) {
    fail("COMMIT_SHA_INVALID");
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) fail("COMMIT_LIMIT_INVALID");
  const actualSha = await hashGitObject("commit", rawBytes, maxBytes);
  if (actualSha !== expectedSha) fail("COMMIT_CONTENT_HASH_MISMATCH");

  const headerLines = [];
  let lineStart = 0;
  let separator = -1;
  for (let index = 0; index < rawBytes.byteLength; index += 1) {
    if (rawBytes[index] !== 0x0a) continue;
    if (index === lineStart) {
      separator = index;
      break;
    }
    headerLines.push(rawBytes.subarray(lineStart, index));
    lineStart = index + 1;
  }
  if (separator < 0 || headerLines.length === 0) fail("COMMIT_HEADER_INVALID");

  const treeHeaders = [];
  for (const line of headerLines) {
    if (line.length >= 5 &&
        line[0] === 0x74 && line[1] === 0x72 &&
        line[2] === 0x65 && line[3] === 0x65 && line[4] === 0x20) {
      let value;
      try {
        value = new TextDecoder("ascii", { fatal: true }).decode(line);
      } catch {
        fail("COMMIT_TREE_HEADER_INVALID");
      }
      if (!/^tree [a-f0-9]{40}$/.test(value)) fail("COMMIT_TREE_HEADER_INVALID");
      treeHeaders.push(value.slice(5));
    }
  }
  if (treeHeaders.length !== 1 || !headerLines[0] ||
      treeHeaders[0] === undefined) fail("COMMIT_TREE_HEADER_INVALID");
  const firstHeader = headerLines[0];
  if (firstHeader.length !== 45 || firstHeader[0] !== 0x74 ||
      firstHeader[1] !== 0x72 || firstHeader[2] !== 0x65 ||
      firstHeader[3] !== 0x65 || firstHeader[4] !== 0x20) {
    fail("COMMIT_TREE_HEADER_INVALID");
  }
  const rootTreeSha = treeHeaders[0];
  return Object.freeze({ objectType: "commit", objectSha: actualSha, rootTreeSha });
}

function parseRawTree(payload, maxEntries) {
  const entries = [];
  let offset = 0;
  const decoder = new TextDecoder("utf-8", { fatal: true });

  while (offset < payload.byteLength) {
    if (entries.length >= maxEntries) fail("TREE_ENTRY_LIMIT");
    const space = payload.indexOf(0x20, offset);
    if (space <= offset) fail("TREE_SERIALIZATION_INVALID");
    const nul = payload.indexOf(0x00, space + 1);
    if (nul <= space + 1 || nul + 21 > payload.byteLength) {
      fail("TREE_SERIALIZATION_INVALID");
    }

    let mode;
    let name;
    try {
      mode = decoder.decode(payload.subarray(offset, space));
      name = decoder.decode(payload.subarray(space + 1, nul));
    } catch {
      fail("TREE_ENTRY_ENCODING_INVALID");
    }
    if (name.length === 0 || name.includes("/") || name.includes("\\") ||
        name === "." || name === ".." || /[\u0000-\u001f\u007f]/.test(name)) {
      fail("TREE_ENTRY_NAME_INVALID");
    }

    const modeType = {
      "40000": { apiMode: "040000", type: "tree" },
      "100644": { apiMode: "100644", type: "blob" },
      "100755": { apiMode: "100755", type: "blob" },
      "120000": { apiMode: "120000", type: "blob" },
      "160000": { apiMode: "160000", type: "commit" }
    }[mode];
    if (!modeType) fail("TREE_ENTRY_MODE_INVALID");

    const objectSha = hex(payload.subarray(nul + 1, nul + 21));
    entries.push({ path: name, mode: modeType.apiMode, type: modeType.type, sha: objectSha });
    offset = nul + 21;
  }
  return entries;
}

/**
 * Verify a raw Git tree body, parse its binary object IDs, and compare every
 * ordered entry with the decoded GitHub Trees API representation.
 */
export async function verifyGitTreeObject({
  expectedSha,
  rawBytes,
  apiEntries,
  maxBytes = DEFAULT_MAX_TREE_BYTES,
  maxEntries = DEFAULT_MAX_TREE_ENTRIES
}) {
  if (typeof expectedSha !== "string" || !SHA40.test(expectedSha)) {
    fail("TREE_SHA_INVALID");
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 ||
      !Number.isSafeInteger(maxEntries) || maxEntries < 0) {
    fail("TREE_LIMIT_INVALID");
  }
  if (!Array.isArray(apiEntries)) fail("TREE_API_ENTRIES_INVALID");

  const actualSha = await hashGitObject("tree", rawBytes, maxBytes);
  if (actualSha !== expectedSha) fail("TREE_CONTENT_HASH_MISMATCH");

  const parsed = parseRawTree(rawBytes, maxEntries);
  if (parsed.length !== apiEntries.length) fail("TREE_API_ENTRY_COUNT_MISMATCH");
  for (let index = 0; index < parsed.length; index += 1) {
    const raw = parsed[index];
    const api = apiEntries[index];
    if (api === null || typeof api !== "object" || Array.isArray(api) ||
        api.path !== raw.path || api.mode !== raw.mode ||
        api.type !== raw.type || api.sha !== raw.sha) {
      fail("TREE_API_ENTRY_MISMATCH");
    }
  }

  return Object.freeze({
    objectType: "tree",
    objectSha: actualSha,
    entryCount: parsed.length,
    entriesMatch: true
  });
}
