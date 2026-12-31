import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  assertPinnedGhCliToolchain,
  GH_CLI_PIN,
  PASS423_PREDICATE_TYPE
} from "./attestation-consumer-policy.mjs";

const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const SIGNER_WORKFLOW =
  REPOSITORY + "/.github/workflows/pass419-trusted-runner-proof.yml";
const OIDC_ISSUER = "https://token.actions.githubusercontent.com";
const SHA1 = /^[a-f0-9]{40}$/;
const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;

function reject(code) {
  throw new Error(code);
}

function validSourceRef(value) {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    return false;
  }
  if (/^refs\/pull\/[1-9][0-9]*\/merge$/.test(value)) return true;
  if (!value.startsWith("refs/heads/")) return false;
  const branch = value.slice("refs/heads/".length);
  const segments = branch.split("/");
  return /^[A-Za-z0-9._/-]+$/.test(branch) &&
    segments.every((part) => part.length > 0 && part !== "." && part !== "..") &&
    !branch.endsWith(".");
}

function absolutePath(value, code) {
  if (typeof value !== "string" || value.length === 0 ||
      value.includes("\n") || value.includes("\r") || !path.isAbsolute(value)) {
    reject(code);
  }
  return value;
}

/**
 * Builds an argv vector for the reviewed gh v2.108.0 verification contract.
 * No shell is involved; each policy selector is a separate argument.
 *
 * The expected values must come from authenticated runner event/API context.
 * This module does not derive or authenticate them.
 */
export function buildGhAttestationVerifyArgs({
  artifactPath,
  repository,
  signerWorkflowSha,
  sourceRepositorySha,
  sourceRef
}) {
  const subject = absolutePath(artifactPath, "GH_ATTESTATION_ARTIFACT_PATH_INVALID");
  if (repository !== REPOSITORY) reject("GH_ATTESTATION_REPOSITORY_INVALID");
  if (typeof signerWorkflowSha !== "string" || !SHA1.test(signerWorkflowSha)) {
    reject("GH_ATTESTATION_SIGNER_DIGEST_INVALID");
  }
  if (typeof sourceRepositorySha !== "string" || !SHA1.test(sourceRepositorySha)) {
    reject("GH_ATTESTATION_SOURCE_DIGEST_INVALID");
  }
  if (!validSourceRef(sourceRef)) reject("GH_ATTESTATION_SOURCE_REF_INVALID");

  return Object.freeze([
    "attestation", "verify", subject,
    "--repo", REPOSITORY,
    "--signer-workflow", SIGNER_WORKFLOW,
    "--signer-digest", signerWorkflowSha,
    "--source-digest", sourceRepositorySha,
    "--source-ref", sourceRef,
    "--predicate-type", PASS423_PREDICATE_TYPE,
    "--cert-oidc-issuer", OIDC_ISSUER,
    "--deny-self-hosted-runners",
    "--format", "json"
  ]);
}

/**
 * Executes the pinned CLI with a minimal environment and a bounded output.
 * The caller supplies the SHA-256 computed from downloaded archive bytes and
 * the output of the installed binary's --version command.
 *
 * stderr is deliberately never returned or included in errors because it may
 * contain request metadata. A non-zero exit is a hard failure.
 */
export function runGhAttestationVerify({
  ghPath,
  artifactPath,
  repository,
  signerWorkflowSha,
  sourceRepositorySha,
  sourceRef,
  ghVersion,
  archiveSha256,
  ghToken,
  spawnSyncImpl = spawnSync
}) {
  const binary = absolutePath(ghPath, "GH_ATTESTATION_BINARY_PATH_INVALID");
  if (typeof ghToken !== "string" || ghToken.length === 0) {
    reject("GH_ATTESTATION_AUTH_TOKEN_MISSING");
  }
  assertPinnedGhCliToolchain({ version: ghVersion, archiveSha256 });

  const args = buildGhAttestationVerifyArgs({
    artifactPath,
    repository,
    signerWorkflowSha,
    sourceRepositorySha,
    sourceRef
  });
  const result = spawnSyncImpl(binary, args, {
    encoding: "utf8",
    maxBuffer: MAX_OUTPUT_BYTES,
    shell: false,
    windowsHide: true,
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      GH_TOKEN: ghToken
    }
  });

  if (result?.error || result?.signal || result?.status !== 0) {
    reject("GH_ATTESTATION_CRYPTO_VERIFIER_FAILED");
  }
  if (typeof result.stdout !== "string" || result.stdout.length === 0) {
    reject("GH_ATTESTATION_VERIFIER_OUTPUT_MISSING");
  }
  return Object.freeze({
    exitCode: 0,
    output: result.stdout,
    ghVersion: GH_CLI_PIN.version,
    authority: "NONE",
    provenanceStatus: "NOT_VERIFIED",
    dispatch: false,
    executionAuthorized: false
  });
}
