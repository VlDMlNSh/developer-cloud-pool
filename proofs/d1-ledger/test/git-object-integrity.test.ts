import { describe, expect, it } from "vitest";
import {
  verifyGitCommitObject,
  verifyGitTreeObject
} from "../src/git-object-integrity.mjs";

const encoder = new TextEncoder();

function concat(...parts) {
  const size = parts.reduce((total, part) => total + part.length, 0);
  const result = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function rawTreeEntry(mode, name, sha) {
  const id = Uint8Array.from({ length: 20 }, (_, index) =>
    Number.parseInt(sha.slice(index * 2, index * 2 + 2), 16)
  );
  return concat(encoder.encode(mode + " " + name + "\0"), id);
}

async function gitSha(type, payload) {
  const header = encoder.encode(type + " " + payload.length + "\0");
  const bytes = concat(header, payload);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

describe("raw Git object integrity verifier", () => {
  it("verifies the raw commit body and extracts its root tree SHA", async () => {
    const treeSha = "b".repeat(40);
    const raw = encoder.encode(
      "tree " + treeSha + "\nauthor Test <test@example.invalid> 1 +0000\n" +
      "committer Test <test@example.invalid> 1 +0000\n\nmessage\n"
    );
    const sha = await gitSha("commit", raw);
    const result = await verifyGitCommitObject({ expectedSha: sha, rawBytes: raw });
    expect(result).toEqual({ objectType: "commit", objectSha: sha, rootTreeSha: treeSha });
    expect(Object.isFrozen(result)).toBe(true);
  });


  it("accepts non-UTF-8 commit metadata and message bytes after hashing", async () => {
    const treeLine = encoder.encode("tree " + "d".repeat(40) + "\\n");
    const authorLine = Uint8Array.from([0x61, 0x75, 0x74, 0x68, 0x6f, 0x72, 0x20, 0xff, 0x0a]);
    const raw = concat(treeLine, authorLine, encoder.encode("\\n"), Uint8Array.from([0xff, 0xfe]));
    const expectedSha = await gitSha("commit", raw);
    const result = await verifyGitCommitObject({ expectedSha, rawBytes: raw });
    expect(result.rootTreeSha).toBe("d".repeat(40));
  });

  it("rejects a forged commit body carrying a copied expected SHA label", async () => {
    const genuine = encoder.encode("tree " + "b".repeat(40) + "\n\na\n");
    const forged = encoder.encode("tree " + "c".repeat(40) + "\n\na\n");
    const expected = await gitSha("commit", genuine);
    await expect(verifyGitCommitObject({ expectedSha: expected, rawBytes: forged }))
      .rejects.toThrow("COMMIT_CONTENT_HASH_MISMATCH");
  });

  it("rejects duplicate or malformed commit tree headers", async () => {
    for (const body of [
      "tree " + "b".repeat(40) + "\ntree " + "c".repeat(40) + "\n\nmsg",
      "parent " + "b".repeat(40) + "\n\ntree"
    ]) {
      const raw = encoder.encode(body);
      await expect(verifyGitCommitObject({
        expectedSha: await gitSha("commit", raw),
        rawBytes: raw
      })).rejects.toThrow("COMMIT_TREE_HEADER_INVALID");
    }
  });

  it("verifies raw tree bytes and exact ordered API entry projection", async () => {
    const blobSha = "1".repeat(40);
    const treeSha = "2".repeat(40);
    const raw = concat(
      rawTreeEntry("100644", "README.md", blobSha),
      rawTreeEntry("40000", "src", treeSha)
    );
    const sha = await gitSha("tree", raw);
    const result = await verifyGitTreeObject({
      expectedSha: sha,
      rawBytes: raw,
      apiEntries: [
        { path: "README.md", mode: "100644", type: "blob", sha: blobSha, size: 12 },
        { path: "src", mode: "040000", type: "tree", sha: treeSha }
      ]
    });
    expect(result).toEqual({
      objectType: "tree",
      objectSha: sha,
      entryCount: 2,
      entriesMatch: true
    });
  });

  it("rejects a forged tree body with a copied expected SHA label", async () => {
    const real = rawTreeEntry("100644", "safe.txt", "1".repeat(40));
    const forged = rawTreeEntry("100644", "evil.txt", "1".repeat(40));
    const expected = await gitSha("tree", real);
    await expect(verifyGitTreeObject({
      expectedSha: expected,
      rawBytes: forged,
      apiEntries: [{ path: "evil.txt", mode: "100644", type: "blob", sha: "1".repeat(40) }]
    })).rejects.toThrow("TREE_CONTENT_HASH_MISMATCH");
  });

  it("rejects an API projection that differs from verified raw tree bytes", async () => {
    const raw = rawTreeEntry("100644", "actual.txt", "1".repeat(40));
    await expect(verifyGitTreeObject({
      expectedSha: await gitSha("tree", raw),
      rawBytes: raw,
      apiEntries: [{ path: "substituted.txt", mode: "100644", type: "blob", sha: "1".repeat(40) }]
    })).rejects.toThrow("TREE_API_ENTRY_MISMATCH");
  });

  it("rejects reordered, missing and extra API entries", async () => {
    const first = rawTreeEntry("100644", "a.txt", "1".repeat(40));
    const second = rawTreeEntry("100644", "b.txt", "2".repeat(40));
    const raw = concat(first, second);
    const expectedSha = await gitSha("tree", raw);
    const entry = (path, sha) => ({ path, mode: "100644", type: "blob", sha });
    for (const apiEntries of [
      [entry("b.txt", "2".repeat(40)), entry("a.txt", "1".repeat(40))],
      [entry("a.txt", "1".repeat(40))],
      [entry("a.txt", "1".repeat(40)), entry("b.txt", "2".repeat(40)), entry("c.txt", "3".repeat(40))]
    ]) {
      await expect(verifyGitTreeObject({ expectedSha, rawBytes: raw, apiEntries }))
        .rejects.toThrow();
    }
  });

  it("rejects invalid binary tree serialization and unsupported modes", async () => {
    const malformed = encoder.encode("100644 no-object\0short");
    await expect(verifyGitTreeObject({
      expectedSha: await gitSha("tree", malformed),
      rawBytes: malformed,
      apiEntries: []
    })).rejects.toThrow("TREE_SERIALIZATION_INVALID");

    const unsupported = rawTreeEntry("100600", "file", "1".repeat(40));
    await expect(verifyGitTreeObject({
      expectedSha: await gitSha("tree", unsupported),
      rawBytes: unsupported,
      apiEntries: []
    })).rejects.toThrow("TREE_ENTRY_MODE_INVALID");
  });

  it("enforces object byte and entry-count bounds", async () => {
    const raw = rawTreeEntry("100644", "file", "1".repeat(40));
    const sha = await gitSha("tree", raw);
    await expect(verifyGitTreeObject({
      expectedSha: sha,
      rawBytes: raw,
      apiEntries: [{ path: "file", mode: "100644", type: "blob", sha: "1".repeat(40) }],
      maxBytes: raw.length - 1
    })).rejects.toThrow("OBJECT_SIZE_LIMIT");
    await expect(verifyGitTreeObject({
      expectedSha: sha,
      rawBytes: raw,
      apiEntries: [{ path: "file", mode: "100644", type: "blob", sha: "1".repeat(40) }],
      maxEntries: 0
    })).rejects.toThrow("TREE_ENTRY_LIMIT");
  });

  it("rejects unsupported object identifiers and payload types", async () => {
    await expect(verifyGitTreeObject({
      expectedSha: "a".repeat(64),
      rawBytes: new Uint8Array(),
      apiEntries: []
    })).rejects.toThrow("TREE_SHA_INVALID");
    await expect(verifyGitCommitObject({
      expectedSha: "a".repeat(40),
      rawBytes: new ArrayBuffer(4)
    })).rejects.toThrow("OBJECT_BYTES_INVALID");
  });
});
