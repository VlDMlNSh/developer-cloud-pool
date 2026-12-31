import { assertValidTaskContract } from "./task-contract.mjs";
import { assertNoDuplicateJsonKeys } from "./owner-next-envelope.mjs";

export const TASK_CONTRACT_SEAL_SCHEMA = "cloud-pool.development-task-contract-seal";
export const TASK_CONTRACT_SEAL_VERSION = 1;
export const TASK_CONTRACT_MAX_JSON_BYTES = 64 * 1024;

const DOMAIN = "cloud-pool.development-task-contract/v1\u0000";
const SHA256 = /^[a-f0-9]{64}$/;

function reject(code) {
  const error = new TypeError(code);
  error.code = code;
  throw error;
}

function parseTaskContractJson(sourceJson) {
  if (typeof sourceJson !== "string") reject("TASK_CONTRACT_JSON_INVALID");
  const sourceBytes = new TextEncoder().encode(sourceJson);
  if (sourceBytes.byteLength > TASK_CONTRACT_MAX_JSON_BYTES) {
    reject("TASK_CONTRACT_JSON_TOO_LARGE");
  }

  try {
    assertNoDuplicateJsonKeys(sourceJson);
  } catch (error) {
    if (error?.code === "DUPLICATE_JSON_KEY") {
      reject("TASK_CONTRACT_DUPLICATE_JSON_KEY");
    }
    reject("TASK_CONTRACT_JSON_INVALID");
  }

  let contract;
  try {
    contract = JSON.parse(sourceJson);
  } catch {
    reject("TASK_CONTRACT_JSON_INVALID");
  }

  try {
    assertValidTaskContract(contract);
  } catch {
    reject("TASK_CONTRACT_SCHEMA_INVALID");
  }
  return contract;
}

function assertUnicodeScalarString(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        reject("TASK_CONTRACT_UNICODE_INVALID");
      }
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      reject("TASK_CONTRACT_UNICODE_INVALID");
    }
  }
}

function canonicalizeJsonValue(value) {
  if (value === null) return "null";

  if (typeof value === "string") {
    assertUnicodeScalarString(value);
    return JSON.stringify(value);
  }

  if (typeof value === "boolean") return value ? "true" : "false";

  if (typeof value === "number") {
    if (!Number.isFinite(value)) reject("TASK_CONTRACT_NUMBER_INVALID");
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }

  if (Array.isArray(value)) {
    return "[" + value.map(canonicalizeJsonValue).join(",") + "]";
  }

  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      reject("TASK_CONTRACT_OBJECT_INVALID");
    }

    const keys = Object.keys(value).sort();
    for (const key of keys) assertUnicodeScalarString(key);
    return "{" + keys.map((key) =>
      JSON.stringify(key) + ":" + canonicalizeJsonValue(value[key])
    ).join(",") + "}";
  }

  reject("TASK_CONTRACT_VALUE_INVALID");
}

async function digestCanonicalJson(canonicalJson) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== "function") {
    reject("TASK_CONTRACT_CRYPTO_UNAVAILABLE");
  }
  const bytes = new TextEncoder().encode(DOMAIN + canonicalJson);
  const digest = await subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Parse, validate and serialize a bounded Task Contract using deterministic
 * recursive key ordering. This is a versioned Cloud Pool canonical format,
 * not an authorization or signature mechanism.
 */
export function canonicalizeTaskContractJson(sourceJson) {
  const contract = parseTaskContractJson(sourceJson);
  return canonicalizeJsonValue(contract);
}

export async function sealTaskContract(sourceJson) {
  const canonicalJson = canonicalizeTaskContractJson(sourceJson);
  const digest = await digestCanonicalJson(canonicalJson);
  return Object.freeze({
    schema: TASK_CONTRACT_SEAL_SCHEMA,
    version: TASK_CONTRACT_SEAL_VERSION,
    canonicalJson,
    digest
  });
}

export async function verifyTaskContractSeal(sourceJson, suppliedDigest) {
  if (typeof suppliedDigest !== "string" || !SHA256.test(suppliedDigest)) {
    reject("TASK_CONTRACT_DIGEST_INVALID");
  }
  const canonicalJson = canonicalizeTaskContractJson(sourceJson);
  const actualDigest = await digestCanonicalJson(canonicalJson);
  if (actualDigest !== suppliedDigest) {
    reject("TASK_CONTRACT_DIGEST_MISMATCH");
  }
  return Object.freeze({
    decision: "VERIFIED",
    schema: TASK_CONTRACT_SEAL_SCHEMA,
    version: TASK_CONTRACT_SEAL_VERSION,
    canonicalJson,
    digest: actualDigest
  });
}
