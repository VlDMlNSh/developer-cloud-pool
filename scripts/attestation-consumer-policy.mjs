import { createHash } from "node:crypto";

/**
 * PASS423 policy constants for the reviewed GitHub CLI release.
 * The archive digest is the GitHub Releases API asset digest for the immutable
 * v2.108.0 Linux x86_64 tarball. Callers must hash downloaded archive bytes
 * independently and pass the digest to assertPinnedGhCliToolchain().
 */
export const GH_CLI_PIN = Object.freeze({
  version: "2.108.0",
  releaseTag: "v2.108.0",
  releaseCommit: "2f28d66fec4786d7e0fe6e549407932b73435b81",
  releasePublishedAt: "2026-12-16T21:45:37Z",
  platformAsset: "gh_2.108.0_linux_amd64.tar.gz",
  platformAssetSha256: "09e70fd99387e52be0194131aafbac111d3404970ccc0a936f77654bba5f691e",
  checksumsAsset: "gh_2.108.0_checksums.txt",
  checksumsAssetSha256: "4fd0bf8b248d6a2c9f8a2701af24241e577d0995c5bba6cdcc2e4cf81ed13cac"
});

export const PASS423_PREDICATE_TYPE =
  "https://github.com/VlDMlNSh/developer-cloud-pool/attestation/pass419-evidence/v1";

export const PASS423_POLICY_VERSION = "pass423-consumer-policy-v1";
export const GH_ATTESTATION_VERIFICATION_MEDIA_TYPE =
  "application/vnd.dev.sigstore.verificationresult+json;version=0.1";
export const IN_TOTO_STATEMENT_V1 = "https://in-toto.io/Statement/v1";

const SHA1 = /^[a-f0-9]{40}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const ALLOWED_PR_ACTIONS = new Set(["opened", "synchronize", "reopened"]);
const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const REPOSITORY_ID = 1445644538;
const OIDC_ISSUER = "https://token.actions.githubusercontent.com";
const OWNER_URI = "https://github.com/VlDMlNSh";
const REPOSITORY_URI = "https://github.com/VlDMlNSh/developer-cloud-pool";
const SIGNER_WORKFLOW_PATH = ".github/workflows/pass419-trusted-runner-proof.yml";
const MAX_TREE_OBJECTS = 10000;
const MAX_BLOB_OBJECTS = 100000;
const MAX_TOTAL_OBJECT_BYTES = 128 * 1024 * 1024;

function reject(code) {
  throw new Error(code);
}

function isRecord(value) {
  return value !== null && typeof value === "object" &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function exactKeys(value, required, allowed = required, code = "ATTESTATION_SCHEMA_INVALID") {
  if (!isRecord(value)) reject(code);
  const keys = Object.keys(value);
  if (required.some((key) => !Object.hasOwn(value, key)) ||
      keys.some((key) => !allowed.includes(key))) reject(code);
}

function nonEmpty(value) {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function positiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function nonNegativeSafeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Hashes bytes from the downloaded archive. This is not a signature verifier. */
export function sha256Hex(bytes) {
  if (!(Buffer.isBuffer(bytes) || bytes instanceof Uint8Array)) {
    reject("GH_CLI_ARCHIVE_BYTES_INVALID");
  }
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Requires the exact reviewed CLI release and archive digest before use.
 * The caller must pass sha256Hex(downloadedArchiveBytes), not a supplied
 * checksum string copied from metadata.
 */
export function assertPinnedGhCliToolchain({ version, archiveSha256 }) {
  if (version !== GH_CLI_PIN.version) reject("GH_CLI_VERSION_NOT_PINNED");
  if (typeof archiveSha256 !== "string" ||
      !SHA256.test(archiveSha256) ||
      archiveSha256 !== GH_CLI_PIN.platformAssetSha256) {
    reject("GH_CLI_ARCHIVE_DIGEST_MISMATCH");
  }
  return Object.freeze({
    version: GH_CLI_PIN.version,
    releaseCommit: GH_CLI_PIN.releaseCommit,
    archive: GH_CLI_PIN.platformAsset,
    archiveSha256: GH_CLI_PIN.platformAssetSha256
  });
}

function parseOutput(output) {
  let parsed = output;
  if (typeof output === "string") {
    try {
      parsed = JSON.parse(output);
    } catch {
      reject("GH_ATTESTATION_JSON_INVALID");
    }
  }
  if (!Array.isArray(parsed)) reject("GH_ATTESTATION_RESULT_NOT_ARRAY");
  if (parsed.length !== 1) reject("GH_ATTESTATION_RESULT_COUNT_INVALID");
  const [entry] = parsed;
  exactKeys(entry, ["attestation", "verificationResult"]);
  if (!isRecord(entry.attestation)) reject("GH_ATTESTATION_BUNDLE_MISSING");
  return entry.verificationResult;
}

function validateExpected(expected) {
  const keys = [
    "repositoryId", "repository", "eventAction", "candidateSha", "baseSha", "sourceRepositorySha",
    "sourceRef", "signerWorkflowSha", "workflowRunId", "workflowRunAttempt",
    "subjectSha256", "manifestSha256"
  ];
  exactKeys(expected, keys, keys, "ATTESTATION_EXPECTED_POLICY_INVALID");
  if (expected.repository !== REPOSITORY || expected.repositoryId !== REPOSITORY_ID) {
    reject("ATTESTATION_EXPECTED_REPOSITORY_INVALID");
  }
  if (!ALLOWED_PR_ACTIONS.has(expected.eventAction)) reject("ATTESTATION_EXPECTED_EVENT_ACTION_INVALID");
  if (![expected.candidateSha, expected.baseSha, expected.sourceRepositorySha, expected.signerWorkflowSha].every((v) => typeof v === "string" && SHA1.test(v))) {
    reject("ATTESTATION_EXPECTED_COMMIT_SHA_INVALID");
  }
  const sourceRef = expected.sourceRef;
  if (!nonEmpty(sourceRef)) reject("ATTESTATION_EXPECTED_SOURCE_REF_INVALID");
  const validPullRef = /^refs\/pull\/[1-9][0-9]*\/merge$/.test(sourceRef);
  const branchName = sourceRef.startsWith("refs/heads/") ? sourceRef.slice("refs/heads/".length) : "";
  const branchSegments = branchName.split("/");
  const validBranchRef = nonEmpty(branchName) &&
    /^[A-Za-z0-9._/-]+$/.test(branchName) &&
    !branchSegments.some((segment) => segment === "" || segment === "." || segment === "..") &&
    !branchName.endsWith(".");
  if (!nonEmpty(sourceRef) || !(validPullRef || validBranchRef)) {
    reject("ATTESTATION_EXPECTED_SOURCE_REF_INVALID");
  }
  if (!positiveSafeInteger(expected.workflowRunId) ||
      !positiveSafeInteger(expected.workflowRunAttempt)) {
    reject("ATTESTATION_EXPECTED_RUN_IDENTITY_INVALID");
  }
  if (typeof expected.subjectSha256 !== "string" || !SHA256.test(expected.subjectSha256) ||
      typeof expected.manifestSha256 !== "string" || !SHA256.test(expected.manifestSha256)) {
    reject("ATTESTATION_EXPECTED_DIGEST_INVALID");
  }
}

function exactWorkflowUri(workflowSha) {
  return REPOSITORY_URI + "/" + SIGNER_WORKFLOW_PATH + "@" + workflowSha;
}

function validateCertificate(certificate, expected) {
  const certificateFields = [
    "certificateIssuer", "subjectAlternativeName", "issuer",
    "githubWorkflowTrigger", "githubWorkflowSHA", "githubWorkflowName",
    "githubWorkflowRepository", "githubWorkflowRef", "buildSignerURI",
    "buildSignerDigest", "runnerEnvironment", "sourceRepositoryURI",
    "sourceRepositoryDigest", "sourceRepositoryRef", "sourceRepositoryIdentifier",
    "sourceRepositoryOwnerURI", "sourceRepositoryOwnerIdentifier",
    "buildConfigURI", "buildConfigDigest", "buildTrigger", "runInvocationURI",
    "sourceRepositoryVisibilityAtSigning"
  ];
  exactKeys(certificate,
    ["certificateIssuer", "subjectAlternativeName", "issuer", "buildSignerURI",
      "buildSignerDigest", "runnerEnvironment", "sourceRepositoryURI",
      "sourceRepositoryDigest", "sourceRepositoryRef", "sourceRepositoryIdentifier",
      "sourceRepositoryOwnerURI", "runInvocationURI"],
    certificateFields,
    "ATTESTATION_CERTIFICATE_SCHEMA_INVALID");

  const signerUri = exactWorkflowUri(expected.signerWorkflowSha);
  const expectedRunUri =
    REPOSITORY_URI + "/actions/runs/" + expected.workflowRunId +
    "/attempts/" + expected.workflowRunAttempt;

  if (certificate.issuer !== OIDC_ISSUER) reject("ATTESTATION_OIDC_ISSUER_MISMATCH");
  if (certificate.subjectAlternativeName !== signerUri) reject("ATTESTATION_CERTIFICATE_SAN_MISMATCH");
  if (certificate.buildSignerURI !== signerUri) reject("ATTESTATION_SIGNER_URI_MISMATCH");
  if (certificate.buildSignerDigest !== expected.signerWorkflowSha) {
    reject("ATTESTATION_SIGNER_DIGEST_MISMATCH");
  }
  if (certificate.runnerEnvironment !== "github-hosted") reject("ATTESTATION_RUNNER_ENVIRONMENT_REJECTED");
  if (certificate.sourceRepositoryURI !== REPOSITORY_URI) reject("ATTESTATION_SOURCE_REPOSITORY_MISMATCH");
  if (certificate.sourceRepositoryOwnerURI !== OWNER_URI) reject("ATTESTATION_SOURCE_OWNER_MISMATCH");
  if (certificate.sourceRepositoryIdentifier !== String(REPOSITORY_ID)) {
    reject("ATTESTATION_SOURCE_REPOSITORY_ID_MISMATCH");
  }
  if (certificate.sourceRepositoryDigest !== expected.sourceRepositorySha) {
    reject("ATTESTATION_SOURCE_DIGEST_MISMATCH");
  }
  // Git refs are case-sensitive. Deliberately use strict equality.
  if (certificate.sourceRepositoryRef !== expected.sourceRef) {
    reject("ATTESTATION_SOURCE_REF_MISMATCH");
  }
  if (certificate.runInvocationURI !== expectedRunUri) {
    reject("ATTESTATION_RUN_INVOCATION_MISMATCH");
  }
}

function validateTimestamps(timestamps) {
  if (!Array.isArray(timestamps) || timestamps.length < 1) {
    reject("ATTESTATION_VERIFIED_TIMESTAMP_MISSING");
  }
  for (const timestamp of timestamps) {
    exactKeys(timestamp, ["type", "uri", "timestamp"], ["type", "uri", "timestamp"],
      "ATTESTATION_TIMESTAMP_SCHEMA_INVALID");
    if (!nonEmpty(timestamp.type) ||
        typeof timestamp.uri !== "string" ||
        !/^https:\/\//.test(timestamp.uri) ||
        !nonEmpty(timestamp.timestamp) ||
        !Number.isFinite(Date.parse(timestamp.timestamp))) {
      reject("ATTESTATION_VERIFIED_TIMESTAMP_INVALID");
    }
  }
}

function validatePredicate(predicate, expected) {
  const keys = [
    "schemaVersion", "policyVersion", "repositoryId", "repository",
    "eventName", "eventAction", "candidateSha", "baseSha", "targetSha", "sourceRepositorySha",
    "trustedWorkflowPath", "trustedWorkflowSha", "workflowRunId",
    "workflowRunAttempt", "evidenceSubjectSha256", "manifestSha256",
    "commitObjectsVerified", "uniqueTreeObjectsVerified",
    "uniqueBlobObjectsVerified", "totalObjectBytesVerified",
    "provenanceStatus", "dispatch", "executionAuthorized"
  ];
  exactKeys(predicate, keys, keys, "ATTESTATION_PREDICATE_SCHEMA_INVALID");

  if (predicate.schemaVersion !== 1 ||
      predicate.policyVersion !== PASS423_POLICY_VERSION) {
    reject("ATTESTATION_PREDICATE_VERSION_REJECTED");
  }
  if (predicate.repositoryId !== REPOSITORY_ID || predicate.repository !== REPOSITORY) {
    reject("ATTESTATION_PREDICATE_REPOSITORY_MISMATCH");
  }
  if (predicate.eventName !== "pull_request" ||
      predicate.eventAction !== expected.eventAction) {
    reject("ATTESTATION_PREDICATE_EVENT_MISMATCH");
  }
  if (predicate.candidateSha !== expected.candidateSha ||
      predicate.targetSha !== expected.candidateSha ||
      predicate.baseSha !== expected.baseSha ||
      predicate.sourceRepositorySha !== expected.sourceRepositorySha) {
    reject("ATTESTATION_PREDICATE_COMMIT_BINDING_MISMATCH");
  }
  if (predicate.trustedWorkflowPath !== SIGNER_WORKFLOW_PATH ||
      predicate.trustedWorkflowSha !== expected.signerWorkflowSha) {
    reject("ATTESTATION_PREDICATE_WORKFLOW_BINDING_MISMATCH");
  }
  if (predicate.workflowRunId !== expected.workflowRunId ||
      predicate.workflowRunAttempt !== expected.workflowRunAttempt) {
    reject("ATTESTATION_PREDICATE_RUN_BINDING_MISMATCH");
  }
  if (predicate.evidenceSubjectSha256 !== expected.subjectSha256 ||
      predicate.manifestSha256 !== expected.manifestSha256) {
    reject("ATTESTATION_PREDICATE_DIGEST_BINDING_MISMATCH");
  }
  if (predicate.provenanceStatus !== "NOT_VERIFIED" ||
      predicate.dispatch !== false || predicate.executionAuthorized !== false) {
    reject("ATTESTATION_PREDICATE_AUTHORITY_ESCALATION");
  }

  if (predicate.commitObjectsVerified !== 1 ||
      !nonNegativeSafeInteger(predicate.uniqueTreeObjectsVerified) ||
      predicate.uniqueTreeObjectsVerified > MAX_TREE_OBJECTS ||
      !nonNegativeSafeInteger(predicate.uniqueBlobObjectsVerified) ||
      predicate.uniqueBlobObjectsVerified > MAX_BLOB_OBJECTS ||
      !nonNegativeSafeInteger(predicate.totalObjectBytesVerified) ||
      predicate.totalObjectBytesVerified > MAX_TOTAL_OBJECT_BYTES) {
    reject("ATTESTATION_PREDICATE_OBJECT_BOUNDS_INVALID");
  }
}

/**
 * Applies project policy to JSON emitted by a successful
 * gh attestation verify --format json invocation.
 *
 * SECURITY BOUNDARY:
 * - This function does NOT verify Sigstore, DSSE, Rekor, certificates or signatures.
 * - Call only after the pinned gh attestation verify process exits 0.
 * - Predicate values remain untrusted claims; every authority-bearing field is
 *   cross-checked against caller-supplied values obtained from trusted event,
 *   certificate, file-digest and GitHub-run sources.
 * - A policy pass does not authorize dispatch or execution.
 */
export function evaluateGhAttestationConsumerPolicy({
  output,
  verifierExitCode,
  ghVersion,
  ghArchiveSha256,
  expected
}) {
  if (verifierExitCode !== 0) reject("GH_ATTESTATION_CRYPTO_VERIFIER_NOT_SUCCESSFUL");
  assertPinnedGhCliToolchain({ version: ghVersion, archiveSha256: ghArchiveSha256 });
  validateExpected(expected);

  const result = parseOutput(output);
  if (!isRecord(result)) reject("GH_ATTESTATION_VERIFICATION_RESULT_MISSING");
  exactKeys(result,
    ["mediaType", "statement", "signature", "verifiedTimestamps"],
    ["mediaType", "statement", "signature", "verifiedTimestamps", "verifiedIdentity"],
    "GH_ATTESTATION_VERIFICATION_RESULT_SCHEMA_INVALID");

  if (result.mediaType !== GH_ATTESTATION_VERIFICATION_MEDIA_TYPE) {
    reject("GH_ATTESTATION_VERIFICATION_MEDIA_TYPE_UNSUPPORTED");
  }

  exactKeys(result.signature, ["certificate"], ["certificate", "publicKeyId"],
    "GH_ATTESTATION_SIGNATURE_SCHEMA_INVALID");
  validateCertificate(result.signature.certificate, expected);
  validateTimestamps(result.verifiedTimestamps);

  exactKeys(result.statement, ["_type", "subject", "predicateType", "predicate"],
    ["_type", "subject", "predicateType", "predicate"],
    "GH_ATTESTATION_STATEMENT_SCHEMA_INVALID");
  if (result.statement._type !== IN_TOTO_STATEMENT_V1) {
    reject("GH_ATTESTATION_STATEMENT_TYPE_UNSUPPORTED");
  }
  if (result.statement.predicateType !== PASS423_PREDICATE_TYPE) {
    reject("GH_ATTESTATION_PREDICATE_TYPE_MISMATCH");
  }
  if (!Array.isArray(result.statement.subject) || result.statement.subject.length !== 1) {
    reject("GH_ATTESTATION_SUBJECT_COUNT_INVALID");
  }
  const [subject] = result.statement.subject;
  exactKeys(subject, ["name", "digest"], ["name", "digest"], "GH_ATTESTATION_SUBJECT_SCHEMA_INVALID");
  if (subject.name !== "pass419-evidence.json") reject("GH_ATTESTATION_SUBJECT_NAME_MISMATCH");
  exactKeys(subject.digest, ["sha256"], ["sha256"], "GH_ATTESTATION_SUBJECT_DIGEST_SCHEMA_INVALID");
  if (subject.digest.sha256 !== expected.subjectSha256) reject("GH_ATTESTATION_SUBJECT_DIGEST_MISMATCH");

  validatePredicate(result.statement.predicate, expected);

  return Object.freeze({
    policyStatus: "PASS",
    authority: "NONE",
    cryptographicVerificationPerformedBy: "gh attestation verify",
    ghVersion: GH_CLI_PIN.version,
    subjectSha256: expected.subjectSha256,
    signerWorkflowSha: expected.signerWorkflowSha,
    sourceCommitSha: expected.candidateSha,
    sourceRef: expected.sourceRef,
    workflowRunId: expected.workflowRunId,
    workflowRunAttempt: expected.workflowRunAttempt,
    provenanceStatus: "NOT_VERIFIED",
    dispatch: false,
    executionAuthorized: false
  });
}
