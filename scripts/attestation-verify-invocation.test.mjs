import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGhAttestationVerifyArgs,
  runGhAttestationVerify
} from "./attestation-verify-invocation.mjs";
import { GH_CLI_PIN, PASS423_PREDICATE_TYPE } from "./attestation-consumer-policy.mjs";

const expected = Object.freeze({
  artifactPath: "/tmp/pass419-evidence.json",
  repository: "VlDMlNSh/developer-cloud-pool",
  signerWorkflowSha: "a".repeat(40),
  sourceRepositorySha: "b".repeat(40),
  sourceRef: "refs/pull/303/merge"
});

test("builds exact CLI selectors as an argv vector without shell syntax", () => {
  const args = buildGhAttestationVerifyArgs(expected);
  assert.deepEqual(args, [
    "attestation", "verify", "/tmp/pass419-evidence.json",
    "--repo", "VlDMlNSh/developer-cloud-pool",
    "--signer-workflow",
    "VlDMlNSh/developer-cloud-pool/.github/workflows/pass419-trusted-runner-proof.yml",
    "--signer-digest", "a".repeat(40),
    "--source-digest", "b".repeat(40),
    "--source-ref", "refs/pull/303/merge",
    "--predicate-type", PASS423_PREDICATE_TYPE,
    "--cert-oidc-issuer", "https://token.actions.githubusercontent.com",
    "--deny-self-hosted-runners",
    "--format", "json"
  ]);
  assert.equal(args.includes("--signer-digest=a".repeat(40)), false);
  assert.equal(args.includes("&&"), false);
});

test("accepts a case-sensitive branch ref and rejects unsafe refs", () => {
  assert.ok(buildGhAttestationVerifyArgs({
    ...expected, sourceRef: "refs/heads/security/Feature-A"
  }).includes("refs/heads/security/Feature-A"));
  for (const sourceRef of [
    "refs/heads/../main",
    "refs/heads/a//b",
    "refs/heads/main.",
    "refs/pull/0/merge",
    "refs/pull/303/head",
    "refs/tags/v1"
  ]) {
    assert.throws(
      () => buildGhAttestationVerifyArgs({ ...expected, sourceRef }),
      /GH_ATTESTATION_SOURCE_REF_INVALID/
    );
  }
});

test("rejects repository, digest and path substitutions", () => {
  assert.throws(
    () => buildGhAttestationVerifyArgs({ ...expected, repository: "attacker/repo" }),
    /GH_ATTESTATION_REPOSITORY_INVALID/
  );
  assert.throws(
    () => buildGhAttestationVerifyArgs({ ...expected, signerWorkflowSha: "z".repeat(40) }),
    /GH_ATTESTATION_SIGNER_DIGEST_INVALID/
  );
  assert.throws(
    () => buildGhAttestationVerifyArgs({ ...expected, sourceRepositorySha: "b".repeat(39) }),
    /GH_ATTESTATION_SOURCE_DIGEST_INVALID/
  );
  assert.throws(
    () => buildGhAttestationVerifyArgs({ ...expected, artifactPath: "relative.json" }),
    /GH_ATTESTATION_ARTIFACT_PATH_INVALID/
  );
  assert.throws(
    () => buildGhAttestationVerifyArgs({ ...expected, artifactPath: "/tmp/x\n--repo=attacker" }),
    /GH_ATTESTATION_ARTIFACT_PATH_INVALID/
  );
});

function invoke(spawnResult, overrides = {}) {
  let captured;
  const result = runGhAttestationVerify({
    ...expected,
    ghPath: "/opt/gh/bin/gh",
    ghVersion: "2.108.0",
    archiveSha256: GH_CLI_PIN.platformAssetSha256,
    ghToken: "test-token-not-a-real-credential",
    spawnSyncImpl: (...args) => {
      captured = args;
      return spawnResult;
    },
    ...overrides
  });
  return { result, captured };
}

test("runs pinned CLI without a shell and passes only the minimal environment", () => {
  const { result, captured } = invoke({ status: 0, signal: null, stdout: "[{}]", stderr: "ignored" });
  assert.equal(result.exitCode, 0);
  assert.equal(result.output, "[{}]");
  assert.equal(result.ghVersion, "2.108.0");
  assert.equal(result.authority, "NONE");
  assert.equal(result.provenanceStatus, "NOT_VERIFIED");
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(captured[0], "/opt/gh/bin/gh");
  assert.equal(captured[2].shell, false);
  assert.equal(captured[2].maxBuffer, 8 * 1024 * 1024);
  assert.deepEqual(Object.keys(captured[2].env).sort(), ["GH_TOKEN", "HOME", "PATH"]);
  assert.equal(captured[2].env.GH_TOKEN, "test-token-not-a-real-credential");
  assert.equal(captured[2].env.GITHUB_TOKEN, undefined);
});

test("rejects non-zero verifier exits without reflecting stderr", () => {
  assert.throws(
    () => invoke({ status: 1, signal: null, stdout: "", stderr: "sensitive diagnostic" }),
    (error) => error.message === "GH_ATTESTATION_CRYPTO_VERIFIER_FAILED" &&
      !error.message.includes("sensitive diagnostic")
  );
});

test("rejects signal, spawn errors and empty stdout", () => {
  assert.throws(
    () => invoke({ status: null, signal: "SIGTERM", stdout: "", stderr: "" }),
    /GH_ATTESTATION_CRYPTO_VERIFIER_FAILED/
  );
  assert.throws(
    () => invoke({ status: null, signal: null, error: new Error("private"), stdout: "", stderr: "" }),
    /GH_ATTESTATION_CRYPTO_VERIFIER_FAILED/
  );
  assert.throws(
    () => invoke({ status: 0, signal: null, stdout: "", stderr: "" }),
    /GH_ATTESTATION_VERIFIER_OUTPUT_MISSING/
  );
});

test("rejects unpinned CLI release and missing auth before spawning", () => {
  let called = false;
  const spawnSyncImpl = () => { called = true; return { status: 0, stdout: "[]" }; };
  assert.throws(
    () => invoke({ status: 0, stdout: "[]" }, { ghVersion: "2.107.0", spawnSyncImpl }),
    /GH_CLI_VERSION_NOT_PINNED/
  );
  assert.throws(
    () => invoke({ status: 0, stdout: "[]" }, { archiveSha256: "0".repeat(64), spawnSyncImpl }),
    /GH_CLI_ARCHIVE_DIGEST_MISMATCH/
  );
  assert.throws(
    () => invoke({ status: 0, stdout: "[]" }, { ghToken: "", spawnSyncImpl }),
    /GH_ATTESTATION_AUTH_TOKEN_MISSING/
  );
  assert.equal(called, false);
});

test("rejects a non-absolute executable path", () => {
  assert.throws(
    () => invoke({ status: 0, stdout: "[]" }, { ghPath: "gh" }),
    /GH_ATTESTATION_BINARY_PATH_INVALID/
  );
});
