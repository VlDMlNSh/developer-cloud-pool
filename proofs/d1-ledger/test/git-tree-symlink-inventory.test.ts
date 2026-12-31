import { describe, expect, it } from "vitest";
import { buildGitTreeSymlinkInventory } from "../src/git-tree-symlink-inventory.mjs";

const COMMIT = "a".repeat(40);
const ROOT = "b".repeat(40);
const NESTED = "c".repeat(40);
const BLOB = "1de565933b05f74c75ff9a6520af5f9f8a5a2f1d";

function provider(overrides = {}) {
  const calls = { commits: [], trees: [], blobs: [] };
  const objects = {
    commit: { sha: COMMIT, tree: { sha: ROOT } },
    [ROOT]: {
      sha: ROOT,
      truncated: false,
      tree: [
        { path: "src", mode: "040000", type: "tree", sha: NESTED },
        { path: "README.md", mode: "100644", type: "blob", sha: "e".repeat(40), size: 12 }
      ]
    },
    [NESTED]: {
      sha: NESTED,
      truncated: false,
      tree: [
        { path: "link", mode: "120000", type: "blob", sha: BLOB, size: 6 },
        { path: "worker.mjs", mode: "100755", type: "blob", sha: "f".repeat(40), size: 20 }
      ]
    },
    blob: { sha: BLOB, size: 5, encoding: "base64", content: "dGFyZ2V0" }
  };
  return {
    calls,
    getCommit: async (sha) => {
      calls.commits.push(sha);
      return overrides.commit ?? objects.commit;
    },
    getTree: async (sha) => {
      calls.trees.push(sha);
      return overrides[sha] ?? objects[sha];
    },
    getBlob: async (sha) => {
      calls.blobs.push(sha);
      return overrides.blob ?? objects.blob;
    }
  };
}

describe("bounded Git-tree symlink inventory producer", () => {
  it("walks non-recursive tree objects and emits a SHA-pinned deterministic inventory", async () => {
    const source = provider();
    const result = await buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    });

    expect(source.calls).toEqual({
      commits: [COMMIT],
      trees: [ROOT, NESTED],
      blobs: [BLOB]
    });
    expect(result.inventory).toEqual({
      targetSha: COMMIT,
      complete: true,
      paths: ["src/link"]
    });
    expect(result.manifest).toMatchObject({
      version: 1,
      targetCommitSha: COMMIT,
      rootTreeSha: ROOT,
      complete: true,
      treeObjectsVisited: 2,
      treeEntriesVisited: 4,
      symlinks: [{ path: "src/link", blobSha: BLOB }]
    });
    expect(result.manifestSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.provenanceStatus).toBe("NOT_VERIFIED");
    expect(result.dispatch).toBe(false);
    expect(result.executionAuthorized).toBe(false);
  });

  it("produces the same manifest digest regardless of tree entry order", async () => {
    const first = provider();
    const second = provider({
      [ROOT]: {
        sha: ROOT,
        truncated: false,
        tree: [
          { path: "README.md", mode: "100644", type: "blob", sha: "e".repeat(40), size: 12 },
          { path: "src", mode: "040000", type: "tree", sha: NESTED }
        ]
      }
    });
    const args = (source) => ({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    });
    const a = await buildGitTreeSymlinkInventory(args(first));
    const b = await buildGitTreeSymlinkInventory(args(second));
    expect(a.manifestSha256).toBe(b.manifestSha256);
  });

  it("rejects a mismatched commit object", async () => {
    const source = provider({ commit: { sha: "9".repeat(40), tree: { sha: ROOT } } });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("COMMIT_OBJECT_MISMATCH");
  });

  it("rejects a mismatched tree object", async () => {
    const source = provider({
      [ROOT]: { sha: "9".repeat(40), truncated: false, tree: [] }
    });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("TREE_OBJECT_MISMATCH");
  });

  it("fails closed on truncated or missing completeness metadata", async () => {
    for (const truncated of [true, undefined]) {
      const source = provider({
        [ROOT]: { sha: ROOT, truncated, tree: [] }
      });
      await expect(buildGitTreeSymlinkInventory({
        targetCommitSha: COMMIT,
        getCommit: source.getCommit,
        getTree: source.getTree,
        getBlob: source.getBlob
      })).rejects.toThrow("TREE_TRUNCATED_OR_UNVERIFIED");
    }
  });

  it("rejects an invalid tree entry mode/type pair", async () => {
    const source = provider({
      [ROOT]: {
        sha: ROOT,
        truncated: false,
        tree: [{ path: "not-a-tree", mode: "040000", type: "blob", sha: NESTED }]
      }
    });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("TREE_ENTRY_MODE_TYPE_INVALID");
  });

  it("rejects duplicate materialized paths", async () => {
    const source = provider({
      [ROOT]: {
        sha: ROOT,
        truncated: false,
        tree: [
          { path: "duplicate", mode: "100644", type: "blob", sha: "e".repeat(40), size: 1 },
          { path: "duplicate", mode: "100755", type: "blob", sha: "f".repeat(40), size: 1 }
        ]
      }
    });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("TREE_PATH_DUPLICATE");
  });

  it("rejects symlink paths outside the path policy alphabet rather than omitting them", async () => {
    const source = provider({
      [ROOT]: {
        sha: ROOT,
        truncated: false,
        tree: [{ path: "données", mode: "120000", type: "blob", sha: BLOB, size: 5 }]
      }
    });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("SYMLINK_PATH_UNSUPPORTED");
  });

  it("rejects symlink blob SHA or size mismatches", async () => {
    const source = provider({
      blob: { sha: "9".repeat(40), size: 6, encoding: "base64", content: "dGFyZ2V0" }
    });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("SYMLINK_BLOB_OBJECT_MISMATCH");
  });

  it("rejects content whose Git blob hash differs from the referenced object SHA", async () => {
    const source = provider({
      blob: { sha: BLOB, size: 6, encoding: "base64", content: "b3RoZXI=" }
    });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("SYMLINK_BLOB_CONTENT_HASH_MISMATCH");
  });

  it("returns an immutable manifest and immutable symlink records", async () => {
    const source = provider();
    const result = await buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    });
    expect(Object.isFrozen(result.manifest)).toBe(true);
    expect(Object.isFrozen(result.manifest.symlinks)).toBe(true);
    expect(Object.isFrozen(result.manifest.symlinks[0])).toBe(true);
  });

  it("rejects tree cycles", async () => {
    const source = provider({
      [ROOT]: {
        sha: ROOT,
        truncated: false,
        tree: [{ path: "loop", mode: "040000", type: "tree", sha: ROOT }]
      }
    });
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: source.getCommit,
      getTree: source.getTree,
      getBlob: source.getBlob
    })).rejects.toThrow("TREE_CYCLE_DETECTED");
  });

  it("rejects invalid provider inputs and commit SHA", async () => {
    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: "not-a-sha",
      getCommit: async () => ({}),
      getTree: async () => ({}),
      getBlob: async () => ({})
    })).rejects.toThrow("TARGET_COMMIT_SHA_INVALID");

    await expect(buildGitTreeSymlinkInventory({
      targetCommitSha: COMMIT,
      getCommit: async () => ({}),
      getTree: async () => ({}),
      getBlob: async () => ({})
    })).rejects.toThrow("COMMIT_OBJECT_MISMATCH");
  });
});
