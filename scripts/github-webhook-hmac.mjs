const SIGNATURE_PREFIX = "sha256=";
const SHA256_HEX_PATTERN = /^[0-9a-fA-F]{64}$/;

/**
 * Verify GitHub's X-Hub-Signature-256 value against the exact request bytes.
 *
 * The caller must enforce an HTTP body-size limit and pass the original bytes
 * before JSON parsing, decoding, normalization, or re-serialization.
 *
 * This function intentionally performs no parsing, logging, storage, replay
 * handling, event authorization, or dispatch.
 *
 * @param {{ secret?: unknown, signatureHeader?: unknown, rawBody?: unknown } | null} input
 * @returns {Promise<boolean>} false for malformed input or any verification error
 */
export async function verifyGitHubWebhookSignature(input = {}) {
  try {
    if (input === null || typeof input !== "object") return false;

    const { secret, signatureHeader, rawBody } = input;
    if (typeof secret !== "string" || secret.length === 0) return false;
    if (typeof signatureHeader !== "string" ||
        !signatureHeader.startsWith(SIGNATURE_PREFIX)) return false;

    const digestHex = signatureHeader.slice(SIGNATURE_PREFIX.length);
    if (!SHA256_HEX_PATTERN.test(digestHex)) return false;

    const isArrayBuffer = rawBody instanceof ArrayBuffer;
    const isArrayBufferView = ArrayBuffer.isView(rawBody) &&
      rawBody.buffer instanceof ArrayBuffer;
    if (!isArrayBuffer && !isArrayBufferView) return false;

    const subtle = globalThis.crypto?.subtle;
    if (!subtle || typeof subtle.importKey !== "function" ||
        typeof subtle.verify !== "function") return false;

    const signature = new Uint8Array(32);
    for (let index = 0; index < signature.length; index += 1) {
      const offset = index * 2;
      signature[index] = Number.parseInt(digestHex.slice(offset, offset + 2), 16);
    }

    const key = await subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    return await subtle.verify("HMAC", key, signature, rawBody);
  } catch {
    // Fail closed. Never log the secret, signature, or request body.
    return false;
  }
}
