import test from "node:test";
import assert from "node:assert/strict";
import { gitObjectSha, verifyGitObject, parseCommitRootTree, parseTreeEntries } from "./pass419-trusted-runner-proof.mjs";

const sha = "0123456789abcdef0123456789abcdef01234567";

function treeEntry(mode, name, objectSha = sha) {
  return Buffer.concat([
    Buffer.from(mode + " " + name + "\0", "utf8"),
    Buffer.from(objectSha, "hex")
  ]);
}

test("Git object hash uses canonical type/size/NUL framing", () => {
  const body = Buffer.from("tree " + sha + "\n\nmessage\n");
  const expected = gitObjectSha("commit", body);
  assert.match(expected, /^[a-f0-9]{40}$/);
  assert.equal(verifyGitObject("commit", expected, body), expected);
  assert.throws(() => verifyGitObject("commit", sha, body), /GIT_OBJECT_HASH_MISMATCH/);
});

test("commit parser requires exactly one valid root tree header", () => {
  assert.equal(parseCommitRootTree(Buffer.from("tree " + sha + "\nauthor A <a@b> 1 +0000\n\nmsg")), sha);
  assert.throws(() => parseCommitRootTree(Buffer.from("author A <a@b> 1 +0000\n\nmsg")), /COMMIT_ROOT_TREE_HEADER_INVALID/);
  assert.throws(() => parseCommitRootTree(Buffer.from("tree " + sha + "\ntree " + sha + "\n\nmsg")), /COMMIT_ROOT_TREE_HEADER_INVALID/);
  assert.throws(() => parseCommitRootTree(Buffer.from("tree nope\n\nmsg")), /COMMIT_ROOT_TREE_HEADER_INVALID/);
});

test("tree parser accepts canonical file, directory, symlink and gitlink modes", () => {
  const raw = Buffer.concat([
    treeEntry("100644", "file.txt"),
    treeEntry("40000", "folder"),
    treeEntry("120000", "link"),
    treeEntry("160000", "submodule")
  ]);
  assert.deepEqual(parseTreeEntries(raw).map(x => [x.name, x.mode, x.type]), [
    ["file.txt", "100644", "blob"],
    ["folder", "40000", "tree"],
    ["link", "120000", "blob"],
    ["submodule", "160000", "commit"]
  ]);
});

test("tree parser rejects malformed, duplicate and unsafe names", () => {
  assert.throws(() => parseTreeEntries(Buffer.from("100644 no-nul")), /TREE_ENTRY_TRUNCATED/);
  assert.throws(() => parseTreeEntries(treeEntry("100600", "file")), /TREE_MODE_UNSUPPORTED/);
  assert.throws(() => parseTreeEntries(Buffer.concat([treeEntry("100644", "same"), treeEntry("100644", "same")])), /TREE_DUPLICATE_NAME/);
  assert.throws(() => parseTreeEntries(treeEntry("100644", "../escape")), /TREE_NAME_INVALID/);
  assert.throws(() => parseTreeEntries(treeEntry("100644", "dir/file")), /TREE_NAME_INVALID/);
  assert.throws(() => parseTreeEntries(treeEntry("100644", "bad\\name")), /TREE_NAME_INVALID/);
  const invalidUtf8 = Buffer.concat([Buffer.from("100644 "), Buffer.from([0xff]), Buffer.from([0]), Buffer.from(sha, "hex")]);
  assert.throws(() => parseTreeEntries(invalidUtf8), /encoded data/);
});

test("tree parser rejects a truncated object id", () => {
  const raw = Buffer.concat([Buffer.from("100644 file\0"), Buffer.from(sha.slice(0, 38), "hex")]);
  assert.throws(() => parseTreeEntries(raw), /TREE_ENTRY_TRUNCATED/);
});
