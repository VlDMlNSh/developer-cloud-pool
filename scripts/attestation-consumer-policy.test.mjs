import test from "node:test";
import assert from "node:assert/strict";
import {
  assertPinnedGhCliToolchain,
  evaluateGhAttestationConsumerPolicy,
  GH_CLI_PIN,
  PASS423_PREDICATE_TYPE,
  sha256Hex
} from "./attestation-consumer-policy.mjs";

const candidateSha = "a".repeat(40);
const baseSha = "b".repeat(40);
const sourceRepositorySha = "f".repeat(40);
const signerWorkflowSha = "c".repeat(40);
const subjectSha256 = "d".repeat(64);
const manifestSha256 = "e".repeat(64);
const sourceRef = "refs/pull/301/merge";
const workflowRunId = 53024000001;
const workflowRunAttempt = 1;
const signerWorkflowPath = ".github/workflows/pass419-trusted-runner-proof.yml";
const repo = "VlDMlNSh/developer-cloud-pool";
const repoUri = "https://github.com/VlDMlNSh/developer-cloud-pool";
const signerUri = repoUri + "/" + signerWorkflowPath + "@" + signerWorkflowSha;

const expected = Object.freeze({
  repositoryId: 1445644538,
  repository: repo,
  eventAction: "synchronize",
  candidateSha,
  baseSha,
  sourceRepositorySha,
  sourceRef,
  signerWorkflowSha,
  workflowRunId,
  workflowRunAttempt,
  subjectSha256,
  manifestSha256
});

function validEntry() {
  const predicate = {
    schemaVersion: 1,
    policyVersion: "pass423-consumer-policy-v1",
    repositoryId: 1445644538,
    repository: repo,
    eventName: "pull_request",
    eventAction: "synchronize",
    candidateSha,
    baseSha,
    targetSha: candidateSha,
    sourceRepositorySha,
    trustedWorkflowPath: signerWorkflowPath,
    trustedWorkflowSha: signerWorkflowSha,
    workflowRunId,
    workflowRunAttempt,
    evidenceSubjectSha256: subjectSha256,
    manifestSha256,
    commitObjectsVerified: 1,
    uniqueTreeObjectsVerified: 17,
    uniqueBlobObjectsVerified: 78,
    totalObjectBytesVerified: 871019,
    provenanceStatus: "NOT_VERIFIED",
    dispatch: false,
    executionAuthorized: false
  };

  return {
    attestation: { bundle: { mediaType: "application/vnd.dev.sigstore.bundle+json;version=0.3" } },
    verificationResult: {
      mediaType: "application/vnd.dev.sigstore.verificationresult+json;version=0.1",
      signature: {
        certificate: {
          certificateIssuer: "CN=sigstore-intermediate,O=sigstore.dev",
          subjectAlternativeName: signerUri,
          issuer: "https://token.actions.githubusercontent.com",
          buildSignerURI: signerUri,
          buildSignerDigest: signerWorkflowSha,
          runnerEnvironment: "github-hosted",
          sourceRepositoryURI: repoUri,
          sourceRepositoryDigest: sourceRepositorySha,
          sourceRepositoryRef: sourceRef,
          sourceRepositoryIdentifier: "1445644538",
          sourceRepositoryOwnerURI: "https://github.com/VlDMlNSh",
          runInvocationURI: repoUri + "/actions/runs/" + workflowRunId + "/attempts/" + workflowRunAttempt
        }
      },
      verifiedTimestamps: [{
        type: "transparency-log",
        uri: "https://rekor.sigstore.dev",
        timestamp: "2026-12-31T19:11:40.000Z"
      }],
      statement: {
        _type: "https://in-toto.io/Statement/v1",
        subject: [{ name: "pass419-evidence.json", digest: { sha256: subjectSha256 } }],
        predicateType: PASS423_PREDICATE_TYPE,
        predicate
      }
    }
  };
}

function evaluate(entry = validEntry(), overrides = {}) {
  return evaluateGhAttestationConsumerPolicy({
    output: (typeof entry === "string" || Array.isArray(entry)) ? entry : [entry],
    verifierExitCode: 0,
    ghVersion: GH_CLI_PIN.version,
    ghArchiveSha256: GH_CLI_PIN.platformAssetSha256,
    expected: { ...expected },
    ...overrides
  });
}

function mutate(entry, callback) {
  const copy = structuredClone(entry);
  callback(copy);
  return copy;
}

test("pins exact reviewed GitHub CLI release and Linux x86_64 archive digest", () => {
  const pin = assertPinnedGhCliToolchain({
    version: "2.108.0",
    archiveSha256: "09e70fd99387e52be0194131aafbac111d3404970ccc0a936f77654bba5f691e"
  });
  assert.equal(pin.releaseCommit, "2f28d66fec4786d7e0fe6e549407932b73435b81");
  assert.throws(() => assertPinnedGhCliToolchain({
    version: "2.101.0", archiveSha256: GH_CLI_PIN.platformAssetSha256
  }), /GH_CLI_VERSION_NOT_PINNED/);
  assert.throws(() => assertPinnedGhCliToolchain({
    version: "2.109.0", archiveSha256: GH_CLI_PIN.platformAssetSha256
  }), /GH_CLI_VERSION_NOT_PINNED/);
  assert.throws(() => assertPinnedGhCliToolchain({
    version: "2.108.0", archiveSha256: "0".repeat(64)
  }), /GH_CLI_ARCHIVE_DIGEST_MISMATCH/);
});

test("computes archive SHA-256 from actual bytes", () => {
  assert.equal(sha256Hex(Buffer.from("pass423-fixture")),
    "455a002e2403df2742e043b705dc9ee037cd0c12c53c0da17081cc2adc7dd4d2");
});

test("accepts exactly one policy-compliant verified result but grants no authority", () => {
  const result = evaluate();
  assert.equal(result.policyStatus, "PASS");
  assert.equal(result.authority, "NONE");
  assert.equal(result.provenanceStatus, "NOT_VERIFIED");
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.subjectSha256, subjectSha256);
});

test("requires cryptographic CLI verifier exit code zero", () => {
  assert.throws(() => evaluate(validEntry(), { verifierExitCode: 1 }),
    /GH_ATTESTATION_CRYPTO_VERIFIER_NOT_SUCCESSFUL/);
  assert.throws(() => evaluate(validEntry(), { verifierExitCode: null }),
    /GH_ATTESTATION_CRYPTO_VERIFIER_NOT_SUCCESSFUL/);
});

test("accepts JSON string output and rejects malformed or non-array output", () => {
  assert.equal(evaluate(JSON.stringify([validEntry()])).policyStatus, "PASS");
  assert.throws(() => evaluate("not-json"), /GH_ATTESTATION_JSON_INVALID/);
  assert.throws(() => evaluate(validEntry(), { output: {} }), /GH_ATTESTATION_RESULT_NOT_ARRAY/);
});

test("rejects zero, multiple and ambiguous attestation results", () => {
  assert.throws(() => evaluate([], {}), /GH_ATTESTATION_RESULT_COUNT_INVALID/);
  assert.throws(() => evaluate([validEntry(), validEntry()]), /GH_ATTESTATION_RESULT_COUNT_INVALID/);
  assert.throws(() => evaluate([validEntry(), { ...validEntry(), unexpected: true }]),
    /GH_ATTESTATION_RESULT_COUNT_INVALID/);
});

test("rejects missing bundle or unrecognised CLI JSON schema", () => {
  const noBundle = validEntry(); delete noBundle.attestation;
  assert.throws(() => evaluate(noBundle), /ATTESTATION_SCHEMA_INVALID/);
  const unknownResult = mutate(validEntry(), (x) => { x.verificationResult.extra = true; });
  assert.throws(() => evaluate(unknownResult), /GH_ATTESTATION_VERIFICATION_RESULT_SCHEMA_INVALID/);
  const wrongMedia = mutate(validEntry(), (x) => { x.verificationResult.mediaType = "unknown"; });
  assert.throws(() => evaluate(wrongMedia), /GH_ATTESTATION_VERIFICATION_MEDIA_TYPE_UNSUPPORTED/);
});

test("requires a certificate and the exact GitHub OIDC issuer", () => {
  const noCert = mutate(validEntry(), (x) => { delete x.verificationResult.signature.certificate; });
  assert.throws(() => evaluate(noCert), /GH_ATTESTATION_SIGNATURE_SCHEMA_INVALID/);
  const badIssuer = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.issuer = "https://attacker.example";
  });
  assert.throws(() => evaluate(badIssuer), /ATTESTATION_OIDC_ISSUER_MISMATCH/);
});

test("rejects signer SAN prefix, suffix and alternate workflow identity", () => {
  const prefix = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.subjectAlternativeName = signerUri + ".attacker.yml";
  });
  assert.throws(() => evaluate(prefix), /ATTESTATION_CERTIFICATE_SAN_MISMATCH/);
  const other = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.buildSignerURI =
      repoUri + "/.github/workflows/other.yml@" + signerWorkflowSha;
  });
  assert.throws(() => evaluate(other), /ATTESTATION_SIGNER_URI_MISMATCH/);
});

test("requires exact immutable signer workflow digest", () => {
  const wrong = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.buildSignerDigest = "f".repeat(40);
  });
  assert.throws(() => evaluate(wrong), /ATTESTATION_SIGNER_DIGEST_MISMATCH/);
});

test("requires GitHub-hosted runner and exact repository / owner identity", () => {
  const selfHosted = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.runnerEnvironment = "self-hosted";
  });
  assert.throws(() => evaluate(selfHosted), /ATTESTATION_RUNNER_ENVIRONMENT_REJECTED/);
  const wrongRepo = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.sourceRepositoryURI = "https://github.com/attacker/repo";
  });
  assert.throws(() => evaluate(wrongRepo), /ATTESTATION_SOURCE_REPOSITORY_MISMATCH/);
  const wrongOwner = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.sourceRepositoryOwnerURI = "https://github.com/attacker";
  });
  assert.throws(() => evaluate(wrongOwner), /ATTESTATION_SOURCE_OWNER_MISMATCH/);
  const wrongId = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.sourceRepositoryIdentifier = "1";
  });
  assert.throws(() => evaluate(wrongId), /ATTESTATION_SOURCE_REPOSITORY_ID_MISMATCH/);
});

test("requires exact source commit digest", () => {
  const wrong = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.sourceRepositoryDigest = "0".repeat(40);
  });
  assert.throws(() => evaluate(wrong), /ATTESTATION_SOURCE_DIGEST_MISMATCH/);
});

test("compares Git source refs case-sensitively", () => {
  const wrongCase = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.sourceRepositoryRef = "refs/Pull/301/merge";
  });
  assert.throws(() => evaluate(wrongCase), /ATTESTATION_SOURCE_REF_MISMATCH/);
});

test("binds certificate run invocation URI to exact run ID and attempt", () => {
  const wrong = mutate(validEntry(), (x) => {
    x.verificationResult.signature.certificate.runInvocationURI =
      repoUri + "/actions/runs/" + workflowRunId + "/attempts/2";
  });
  assert.throws(() => evaluate(wrong), /ATTESTATION_RUN_INVOCATION_MISMATCH/);
});

test("requires at least one well-formed verified timestamp", () => {
  const empty = mutate(validEntry(), (x) => { x.verificationResult.verifiedTimestamps = []; });
  const invalid = mutate(validEntry(), (x) => {
    x.verificationResult.verifiedTimestamps[0].timestamp = "yesterday";
  });
  const nonHttps = mutate(validEntry(), (x) => {
    x.verificationResult.verifiedTimestamps[0].uri = "http://rekor.example";
  });
  assert.throws(() => evaluate(empty), /ATTESTATION_VERIFIED_TIMESTAMP_MISSING/);
  assert.throws(() => evaluate(invalid), /ATTESTATION_VERIFIED_TIMESTAMP_INVALID/);
  assert.throws(() => evaluate(nonHttps), /ATTESTATION_VERIFIED_TIMESTAMP_INVALID/);
});

test("requires exact in-toto statement and project predicate type", () => {
  const wrongType = mutate(validEntry(), (x) => {
    x.verificationResult.statement._type = "https://attacker.example/statement";
  });
  const wrongPredicate = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicateType = "https://slsa.dev/provenance/v1";
  });
  assert.throws(() => evaluate(wrongType), /GH_ATTESTATION_STATEMENT_TYPE_UNSUPPORTED/);
  assert.throws(() => evaluate(wrongPredicate), /GH_ATTESTATION_PREDICATE_TYPE_MISMATCH/);
});

test("requires exactly one evidence subject with the inner JSON digest", () => {
  const multiple = mutate(validEntry(), (x) => {
    x.verificationResult.statement.subject.push({
      name: "archive.zip", digest: { sha256: "f".repeat(64) }
    });
  });
  const zipDigest = mutate(validEntry(), (x) => {
    x.verificationResult.statement.subject[0].digest.sha256 = "f".repeat(64);
  });
  const wrongName = mutate(validEntry(), (x) => {
    x.verificationResult.statement.subject[0].name = "pass419-evidence.zip";
  });
  assert.throws(() => evaluate(multiple), /GH_ATTESTATION_SUBJECT_COUNT_INVALID/);
  assert.throws(() => evaluate(zipDigest), /GH_ATTESTATION_SUBJECT_DIGEST_MISMATCH/);
  assert.throws(() => evaluate(wrongName), /GH_ATTESTATION_SUBJECT_NAME_MISMATCH/);
});

test("cross-checks all predicate bindings rather than trusting signed predicate claims", () => {
  const wrongRun = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.workflowRunId += 1;
  });
  const wrongCommit = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.targetSha = "f".repeat(40);
  });
  const wrongManifest = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.manifestSha256 = "f".repeat(64);
  });
  assert.throws(() => evaluate(wrongRun), /ATTESTATION_PREDICATE_RUN_BINDING_MISMATCH/);
  assert.throws(() => evaluate(wrongCommit), /ATTESTATION_PREDICATE_COMMIT_BINDING_MISMATCH/);
  assert.throws(() => evaluate(wrongManifest), /ATTESTATION_PREDICATE_DIGEST_BINDING_MISMATCH/);
});

test("rejects unsupported, extra and malformed predicate fields", () => {
  const extra = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.execAuthority = true;
  });
  const wrongVersion = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.policyVersion = "future";
  });
  assert.throws(() => evaluate(extra), /ATTESTATION_PREDICATE_SCHEMA_INVALID/);
  assert.throws(() => evaluate(wrongVersion), /ATTESTATION_PREDICATE_VERSION_REJECTED/);
});

test("rejects predicate attempts to escalate provenance, dispatch or execution", () => {
  for (const [field, value] of [
    ["provenanceStatus", "VERIFIED"],
    ["dispatch", true],
    ["executionAuthorized", true]
  ]) {
    const bad = mutate(validEntry(), (x) => { x.verificationResult.statement.predicate[field] = value; });
    assert.throws(() => evaluate(bad), /ATTESTATION_PREDICATE_AUTHORITY_ESCALATION/);
  }
});

test("enforces bounded git object evidence counts", () => {
  const badTrees = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.uniqueTreeObjectsVerified = 10001;
  });
  const badBlobs = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.uniqueBlobObjectsVerified = 100001;
  });
  const badBytes = mutate(validEntry(), (x) => {
    x.verificationResult.statement.predicate.totalObjectBytesVerified = 134217729;
  });
  assert.throws(() => evaluate(badTrees), /ATTESTATION_PREDICATE_OBJECT_BOUNDS_INVALID/);
  assert.throws(() => evaluate(badBlobs), /ATTESTATION_PREDICATE_OBJECT_BOUNDS_INVALID/);
  assert.throws(() => evaluate(badBytes), /ATTESTATION_PREDICATE_OBJECT_BOUNDS_INVALID/);
});

test("validates trusted expected context before examining any claim", () => {
  assert.throws(() => evaluate(validEntry(), {
    expected: { ...expected, sourceRef: "refs/heads/../../bad" }
  }), /ATTESTATION_EXPECTED_SOURCE_REF_INVALID/);
  assert.throws(() => evaluate(validEntry(), {
    expected: { ...expected, workflowRunAttempt: 0 }
  }), /ATTESTATION_EXPECTED_RUN_IDENTITY_INVALID/);
  assert.throws(() => evaluate(validEntry(), {
    expected: { ...expected, unexpected: true }
  }), /ATTESTATION_EXPECTED_POLICY_INVALID/);
});
