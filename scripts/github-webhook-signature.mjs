const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;
const SIGNATURE_PATTERN = /^sha256=([0-9a-f]{64})$/i;
const DELIVERY_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_EVENT = "issue_comment";

const deny = (reason) => Object.freeze({
  decision: "DENY",
  dispatch: false,
  executionAuthorized: false,
  reason
});

function snapshotBytes(value) {
  let view;
  if (value instanceof ArrayBuffer) {
    view = new Uint8Array(value);
  } else if (ArrayBuffer.isView(value)) {
    view = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  } else {
    return null;
  }

  // Copy once so verification and digest calculation observe the same bytes,
  // even if the caller later mutates its input buffer.
  return Uint8Array.from(view);
}

function decodeHex(value) {
  const result = new Uint8Array(value.length / 2);
  for (let index = 0; index < result.length; index += 1) {
    result[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  }
  return result;
}

function toHex(value) {
  return [...new Uint8Array(value)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Verify a GitHub HTTP webhook delivery before parsing its JSON payload.
 *
 * The caller must pass the original request-body bytes, not parsed/re-serialized
 * JSON. The secret is injected by a trusted receiver and is never read from the
 * request, payload, repository content, or task data.
 *
 * This function verifies transport authenticity only. It does not parse or
 * authorize an Issue #96 command, persist a receipt, deduplicate deliveries,
 * or dispatch work.
 */
export async function verifyGitHubWebhookDelivery({
  rawBody,
  signatureHeader,
  deliveryId,
  eventName,
  secret
} = {}) {
  const body = snapshotBytes(rawBody);
  if (!body) return deny("WEBHOOK_RAW_BODY_INVALID");
  if (body.byteLength > MAX_WEBHOOK_BODY_BYTES) {
    return deny("WEBHOOK_BODY_TOO_LARGE");
  }

  if (typeof secret !== "string" || secret.length === 0 || secret.length > 4096) {
    return deny("WEBHOOK_SECRET_UNAVAILABLE");
  }

  if (typeof deliveryId !== "string" || !DELIVERY_ID_PATTERN.test(deliveryId)) {
    return deny("WEBHOOK_DELIVERY_ID_INVALID");
  }

  if (eventName !== ALLOWED_EVENT) {
    return deny("WEBHOOK_EVENT_NOT_ALLOWED");
  }

  if (typeof signatureHeader !== "string") {
    return deny("WEBHOOK_SIGNATURE_MISSING");
  }
  const signatureMatch = SIGNATURE_PATTERN.exec(signatureHeader);
  if (!signatureMatch) return deny("WEBHOOK_SIGNATURE_MALFORMED");

  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.importKey !== "function" ||
      typeof subtle.verify !== "function" || typeof subtle.digest !== "function") {
    return deny("WEBHOOK_CRYPTO_UNAVAILABLE");
  }

  let signatureValid;
  let payloadDigest;
  try {
    const key = await subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    signatureValid = await subtle.verify(
      "HMAC",
      key,
      decodeHex(signatureMatch[1]),
      body
    );
    if (!signatureValid) return deny("WEBHOOK_SIGNATURE_INVALID");

    payloadDigest = toHex(await subtle.digest("SHA-256", body));
  } catch {
    return deny("WEBHOOK_CRYPTO_VERIFICATION_FAILED");
  }

  return Object.freeze({
    decision: "TRANSPORT_VERIFIED",
    deliveryId: deliveryId.toLowerCase(),
    eventName: ALLOWED_EVENT,
    signatureScheme: "HMAC-SHA256",
    payloadSha256: payloadDigest,
    commandIdempotencyKey: null,
    commandAdmission: "NOT_EVALUATED",
    dispatch: false,
    executionAuthorized: false
  });
}

export const GITHUB_WEBHOOK_INGRESS_LIMITS = Object.freeze({
  maxBodyBytes: MAX_WEBHOOK_BODY_BYTES,
  allowedEvent: ALLOWED_EVENT,
  signatureHeader: "X-Hub-Signature-256",
  deliveryHeader: "X-GitHub-Delivery"
});
