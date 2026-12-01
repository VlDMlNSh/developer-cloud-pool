import {
  createHash,
  createPublicKey,
  verify as verifySignature
} from "node:crypto";
import { TRUSTED_BACKEND_ATTESTOR_KEYS } from "./trusted-backend-attestor-keyring.mjs";

const ATTESTATION_DOMAIN = "cloud-pool.executor-backend-attestation/v1";
const ATTESTATION_ISSUER = "pool-backend-attestor-v1";
const SIGNATURE_BYTES = 64;
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SHA256 = /^[a-f0-9]{64}$/;

const SIGNED_FIELDS = Object.freeze([
  "schemaVersion",
  "issuer",
  "keyId",
  "backendId",
  "hostId",
  "profileId",
  "qualificationStatus",
  "isolationClass",
  "runtimeDigest",
  "observedAt",
  "validUntil"
]);

const RECORD_FIELDS = Object.freeze([
  ...SIGNED_FIELDS,
  "signature",
  "capabilities",
  "evidence",
  "attestationDigest"
]);

const KEY_FIELDS = Object.freeze([
  "issuer",
  "algorithm",
  "publicKeyPem",
  "notBefore",
  "notAfter",
  "revokedAt"
]);

const CAPABILITY_FIELDS = Object.freeze([
  "kernelIsolation",
  "ephemeralWorkspace",
  "processTreeContainment",
  "networkEgressDeny",
  "filesystemIsolation",
  "nonRootExecution",
  "resourceLimits",
  "secretIsolation",
  "auditProvenance"
]);

const EVIDENCE_FIELDS = Object.freeze([
  "runtimeProbe",
  "egressDeny",
  "processContainment",
  "independentReview",
  "auditTrail"
]);

function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasExactOwnKeys(value, expected) {
  if (!isPlainRecord(value)) return false;
  const keys = Object.keys(value);
  return keys.length === expected.length &&
    expected.every((key) => Object.prototype.hasOwnProperty.call(value, key)) &&
    keys.every((key) => expected.includes(key));
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

/**
 * Return the canonical tuple that is signed by the attestor.
 *
 * The tuple's fixed position and nested ordered capability/evidence pairs avoid
 * object-key ordering ambiguity. signature and attestationDigest are not part
 * of the signed tuple. The digest is SHA-256(tuple); the Ed25519 signature is
 * over these exact UTF-8 bytes.
 */
export function buildBackendAttestationSigningBytes(record) {
  if (!isPlainRecord(record) ||
      SIGNED_FIELDS.some((key) => !hasOwn(record, key)) ||
      !hasExactOwnKeys(record.capabilities, CAPABILITY_FIELDS) ||
      !hasExactOwnKeys(record.evidence, EVIDENCE_FIELDS)) {
    throw new TypeError("BACKEND_ATTESTATION_PAYLOAD_INVALID");
  }

  const tuple = [
    ATTESTATION_DOMAIN,
    ...SIGNED_FIELDS.map((key) => record[key]),
    CAPABILITY_FIELDS.map((key) => [key, record.capabilities[key]]),
    EVIDENCE_FIELDS.map((key) => [key, record.evidence[key]])
  ];
  return Buffer.from(JSON.stringify(tuple), "utf8");
}

export function computeBackendAttestationDigest(record) {
  return createHash("sha256")
    .update(buildBackendAttestationSigningBytes(record))
    .digest("hex");
}

/**
 * Verify a raw Ed25519 signature over exact message bytes. Signature input is
 * canonical unpadded base64url containing exactly 64 bytes.
 */
export function verifyEd25519SignatureBytes(message, signatureBase64Url, publicKeyPem) {
  try {
    if (!(Buffer.isBuffer(message) || message instanceof Uint8Array) ||
        typeof signatureBase64Url !== "string" ||
        typeof publicKeyPem !== "string" || publicKeyPem.length < 1 || publicKeyPem.length > 4096) {
      return false;
    }
    const signatureBytes = Buffer.from(signatureBase64Url, "base64url");
    if (signatureBytes.length !== SIGNATURE_BYTES ||
        signatureBytes.toString("base64url") !== signatureBase64Url) return false;
    const publicKey = createPublicKey(publicKeyPem);
    if (publicKey.asymmetricKeyType !== "ed25519") return false;
    return verifySignature(null, Buffer.from(message), publicKey, signatureBytes) === true;
  } catch {
    return false;
  }
}

/**
 * Verify a controller-fetched attestation against an explicit trusted keyring.
 * The keyring is trust material and must come only from controller-owned,
 * reviewed configuration. A caller must never pass a task/agent-supplied map.
 */
export function verifyBackendAttestationSignature(record, keyRegistry, trustedNow) {
  try {
    if (!hasExactOwnKeys(record, RECORD_FIELDS) ||
        !isPlainRecord(keyRegistry) ||
        !Number.isSafeInteger(trustedNow) || trustedNow <= 0) return false;

    if (record.schemaVersion !== 1 ||
        record.issuer !== ATTESTATION_ISSUER ||
        !ID.test(record.keyId || "") ||
        !ID.test(record.backendId || "") ||
        !ID.test(record.hostId || "") ||
        !SHA256.test(record.runtimeDigest || "") ||
        !SHA256.test(record.attestationDigest || "") ||
        typeof record.signature !== "string") return false;

    if (!hasOwn(keyRegistry, record.keyId)) return false;
    const keyRecord = keyRegistry[record.keyId];
    if (!hasExactOwnKeys(keyRecord, KEY_FIELDS) ||
        keyRecord.issuer !== record.issuer ||
        keyRecord.algorithm !== "Ed25519" ||
        typeof keyRecord.publicKeyPem !== "string" ||
        keyRecord.publicKeyPem.length < 1 ||
        keyRecord.publicKeyPem.length > 4096 ||
        !Number.isSafeInteger(keyRecord.notBefore) ||
        !Number.isSafeInteger(keyRecord.notAfter) ||
        keyRecord.notBefore > trustedNow ||
        keyRecord.notAfter <= trustedNow ||
        !(keyRecord.revokedAt === null ||
          (Number.isSafeInteger(keyRecord.revokedAt) && keyRecord.revokedAt > trustedNow))) {
      return false;
    }

    const signingBytes = buildBackendAttestationSigningBytes(record);
    const expectedDigest = createHash("sha256").update(signingBytes).digest("hex");
    if (expectedDigest !== record.attestationDigest) return false;

    return verifyEd25519SignatureBytes(signingBytes, record.signature, keyRecord.publicKeyPem);
  } catch {
    return false;
  }
}

/**
 * Construct the callback expected by evaluateExecutorBackendAdmission.
 * The default keyring is deliberately empty, so production admission fails
 * closed until an approved public key is installed in controller-owned code.
 */
/**
 * Build the invocation-time verifier callback expected by the D1 lease
 * authority contract. The supplied registry must be controller-owned,
 * reviewed trust material; never derive it from task, runner or artifact data.
 *
 * The trusted clock sample is deliberately a per-call argument. Capturing a
 * timestamp when the callback is constructed can make key lifecycle checks
 * (notBefore, notAfter and revokedAt) use a stale or unrelated instant.
 */
export function createBackendAttestationVerifier(keyRegistry) {
  return (record, trustedNow) => verifyBackendAttestationSignature(
    record, keyRegistry, trustedNow
  );
}

/**
 * Return the production callback bound to the controller-owned trust root.
 * The root remains empty until an approved out-of-band key ceremony.
 */
export function createTrustedBackendAttestationVerifier() {
  return createBackendAttestationVerifier(TRUSTED_BACKEND_ATTESTOR_KEYS);
}

export { ATTESTATION_DOMAIN, ATTESTATION_ISSUER, TRUSTED_BACKEND_ATTESTOR_KEYS };
