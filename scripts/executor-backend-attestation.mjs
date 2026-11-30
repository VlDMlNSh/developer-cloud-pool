import { createHash, createPublicKey, verify as verifySignature } from "node:crypto";
import { REQUIRED_CAPABILITIES, REQUIRED_EVIDENCE } from "./executor-backend-policy.mjs";

export const EXECUTOR_BACKEND_ATTESTATION_DOMAIN = "cloud-pool.executor-backend-attestation/v1";
export const EXECUTOR_BACKEND_SIGNATURE_DOMAIN = "cloud-pool.executor-backend-attestation.signature/v1";
export const EXECUTOR_BACKEND_ATTESTATION_ISSUER = "pool-backend-attestor-v1";

const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const SIGNATURE = /^[A-Za-z0-9_-]{86}$/;
const RECORD_KEYS = Object.freeze([
  "schemaVersion", "issuer", "keyId", "signature", "backendId", "hostId",
  "profileId", "qualificationStatus", "isolationClass", "runtimeDigest",
  "observedAt", "validUntil", "capabilities", "evidence", "attestationDigest"
]);
const TRUST_KEY_KEYS = Object.freeze(["issuer", "keyId", "publicKeyPem"]);
const EXCLUDED_DIGEST_KEYS = new Set(["signature", "attestationDigest"]);

function reject(code) {
  const error = new TypeError(code);
  error.code = code;
  throw error;
}

function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function assertExactDataRecord(value, expectedKeys, code) {
  if (!isPlainRecord(value)) reject(code);
  let keys;
  let descriptors;
  try {
    keys = Reflect.ownKeys(value);
    descriptors = Object.getOwnPropertyDescriptors(value);
  } catch {
    reject(code);
  }
  if (keys.length !== expectedKeys.length ||
      keys.some((key) => typeof key !== "string" || !expectedKeys.includes(key)) ||
      expectedKeys.some((key) => !Object.prototype.hasOwnProperty.call(descriptors, key))) {
    reject(code);
  }
  for (const key of expectedKeys) {
    const descriptor = descriptors[key];
    if (!descriptor || descriptor.enumerable !== true ||
        !Object.prototype.hasOwnProperty.call(descriptor, "value")) {
      reject(code);
    }
  }
}

function assertUnicodeScalarString(value) {
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) reject("ATTESTATION_UNICODE_INVALID");
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      reject("ATTESTATION_UNICODE_INVALID");
    }
  }
}

function canonicalJson(value, depth = 0) {
  if (depth > 8) reject("ATTESTATION_NESTING_TOO_DEEP");
  if (value === null) return "null";
  if (typeof value === "string") {
    assertUnicodeScalarString(value);
    return JSON.stringify(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) reject("ATTESTATION_NUMBER_INVALID");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) reject("ATTESTATION_ARRAY_FORBIDDEN");
  if (!isPlainRecord(value)) reject("ATTESTATION_OBJECT_INVALID");

  let keys;
  let descriptors;
  try {
    keys = Reflect.ownKeys(value);
    descriptors = Object.getOwnPropertyDescriptors(value);
  } catch {
    reject("ATTESTATION_OBJECT_INVALID");
  }
  if (keys.some((key) => typeof key !== "string")) reject("ATTESTATION_PROPERTY_INVALID");
  keys.sort();
  const members = [];
  for (const key of keys) {
    assertUnicodeScalarString(key);
    const descriptor = descriptors[key];
    if (!descriptor || descriptor.enumerable !== true ||
        !Object.prototype.hasOwnProperty.call(descriptor, "value")) {
      reject("ATTESTATION_PROPERTY_INVALID");
    }
    members.push(JSON.stringify(key) + ":" + canonicalJson(descriptor.value, depth + 1));
  }
  return "{" + members.join(",") + "}";
}

function validateRecordShape(record) {
  assertExactDataRecord(record, RECORD_KEYS, "ATTESTATION_SCHEMA_INVALID");
  if (record.schemaVersion !== 1 ||
      record.issuer !== EXECUTOR_BACKEND_ATTESTATION_ISSUER ||
      !ID.test(record.keyId || "") ||
      typeof record.signature !== "string" ||
      !SIGNATURE.test(record.signature) ||
      !ID.test(record.backendId || "") ||
      !ID.test(record.hostId || "") ||
      !ID.test(record.profileId || "") ||
      typeof record.qualificationStatus !== "string" ||
      typeof record.isolationClass !== "string" ||
      !SHA256.test(record.runtimeDigest || "") ||
      !Number.isSafeInteger(record.observedAt) ||
      !Number.isSafeInteger(record.validUntil) ||
      !SHA256.test(record.attestationDigest || "")) {
    reject("ATTESTATION_FIELDS_INVALID");
  }
  assertExactDataRecord(record.capabilities, REQUIRED_CAPABILITIES, "ATTESTATION_CAPABILITIES_INVALID");
  for (const key of REQUIRED_CAPABILITIES) {
    if (typeof record.capabilities[key] !== "boolean") reject("ATTESTATION_CAPABILITIES_INVALID");
  }
  assertExactDataRecord(record.evidence, REQUIRED_EVIDENCE, "ATTESTATION_EVIDENCE_INVALID");
  for (const key of REQUIRED_EVIDENCE) {
    if (!SHA256.test(record.evidence[key] || "")) reject("ATTESTATION_EVIDENCE_INVALID");
  }
}

function digestPayload(record) {
  const payload = {};
  for (const key of RECORD_KEYS) {
    if (!EXCLUDED_DIGEST_KEYS.has(key)) payload[key] = record[key];
  }
  const canonical = Buffer.from(canonicalJson(payload), "utf8");
  return createHash("sha256")
    .update(EXECUTOR_BACKEND_ATTESTATION_DOMAIN, "utf8")
    .update("\0", "utf8")
    .update(canonical)
    .digest("hex");
}

function signatureMessage(digest) {
  return Buffer.from(EXECUTOR_BACKEND_SIGNATURE_DOMAIN + "\0" + digest, "utf8");
}

/**
 * Compute the domain-separated digest for an attestation payload.
 * The signature and attestationDigest fields are excluded from the payload.
 */
export function computeExecutorBackendAttestationDigest(record) {
  validateRecordShape(record);
  return digestPayload(record);
}

/**
 * Return the exact bytes that the backend attestor must sign with Ed25519.
 * The caller must set attestationDigest to the value returned by
 * computeExecutorBackendAttestationDigest before requesting these bytes.
 */
export function executorBackendAttestationSigningBytes(record) {
  const digest = computeExecutorBackendAttestationDigest(record);
  if (record.attestationDigest !== digest) reject("ATTESTATION_DIGEST_MISMATCH");
  return signatureMessage(digest);
}

/**
 * Build a verifier from an already trusted issuer/key registry.
 *
 * IMPORTANT: trustedKeys must come from an independently authenticated,
 * owner-approved trust registry. Never build this list from the attestation,
 * task payload, GitHub comment, or agent output. This module intentionally
 * ships with no production trust roots.
 */
export function createExecutorBackendAttestationVerifier(trustedKeys) {
  if (!Array.isArray(trustedKeys)) reject("TRUSTED_KEY_REGISTRY_INVALID");
  const keys = new Map();

  for (const entry of trustedKeys) {
    assertExactDataRecord(entry, TRUST_KEY_KEYS, "TRUSTED_KEY_REGISTRY_INVALID");
    if (entry.issuer !== EXECUTOR_BACKEND_ATTESTATION_ISSUER ||
        !ID.test(entry.keyId || "") ||
        typeof entry.publicKeyPem !== "string" ||
        !entry.publicKeyPem.startsWith("-----BEGIN PUBLIC KEY-----") ||
        entry.publicKeyPem.includes("PRIVATE KEY")) {
      reject("TRUSTED_KEY_ENTRY_INVALID");
    }
    let publicKey;
    try {
      publicKey = createPublicKey({ key: entry.publicKeyPem, format: "pem", type: "spki" });
    } catch {
      reject("TRUSTED_KEY_ENTRY_INVALID");
    }
    if (publicKey.type !== "public" || publicKey.asymmetricKeyType !== "ed25519") {
      reject("TRUSTED_KEY_ALGORITHM_INVALID");
    }
    const identity = entry.issuer + "\0" + entry.keyId;
    if (keys.has(identity)) reject("TRUSTED_KEY_DUPLICATE");
    keys.set(identity, publicKey);
  }

  return function verifyExecutorBackendAttestation(record) {
    try {
      validateRecordShape(record);
      const publicKey = keys.get(record.issuer + "\0" + record.keyId);
      if (!publicKey) return false;
      const actualDigest = digestPayload(record);
      if (actualDigest !== record.attestationDigest) return false;
      const signature = Buffer.from(record.signature, "base64url");
      if (signature.length !== 64 || signature.toString("base64url") !== record.signature) return false;
      return verifySignature(null, signatureMessage(actualDigest), publicKey, signature);
    } catch {
      return false;
    }
  };
}

