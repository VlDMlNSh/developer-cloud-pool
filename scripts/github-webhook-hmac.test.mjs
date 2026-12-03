import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { verifyGitHubWebhookSignature } from "./github-webhook-hmac.mjs";

const subtle = webcrypto.subtle;
const encoder = new TextEncoder();
const officialSecret = "It's a Secret to Everybody";
const officialPayload = encoder.encode("Hello, World!");
const officialHeader = "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17";

function toHex(bytes) {
  return [...new Uint8Array(bytes)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

async function sign(secret, bytes) {
  const key = await subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return "sha256=" + toHex(await subtle.sign("HMAC", key, bytes));
}

test("accepts GitHub's published HMAC-SHA256 interoperability vector", async () => {
  assert.equal(await verifyGitHubWebhookSignature({
    secret: officialSecret,
    signatureHeader: officialHeader,
    rawBody: officialPayload
  }), true);
});

test("rejects a one-byte payload mutation", async () => {
  const changed = officialPayload.slice();
  changed[0] ^= 0x01;

  assert.equal(await verifyGitHubWebhookSignature({
    secret: officialSecret,
    signatureHeader: officialHeader,
    rawBody: changed
  }), false);
});

test("rejects a signature generated with a different secret", async () => {
  assert.equal(await verifyGitHubWebhookSignature({
    secret: "a different secret",
    signatureHeader: officialHeader,
    rawBody: officialPayload
  }), false);
});

test("rejects a modified signature digest", async () => {
  const changedHeader = officialHeader.slice(0, -1) +
    (officialHeader.endsWith("0") ? "1" : "0");

  assert.equal(await verifyGitHubWebhookSignature({
    secret: officialSecret,
    signatureHeader: changedHeader,
    rawBody: officialPayload
  }), false);
});

test("accepts uppercase hexadecimal digits in an otherwise valid header", async () => {
  assert.equal(await verifyGitHubWebhookSignature({
    secret: officialSecret,
    signatureHeader: "sha256=" + officialHeader.slice(7).toUpperCase(),
    rawBody: officialPayload
  }), true);
});

test("rejects absent, empty, and non-string secrets", async () => {
  for (const secret of [undefined, null, "", 123]) {
    assert.equal(await verifyGitHubWebhookSignature({
      secret,
      signatureHeader: officialHeader,
      rawBody: officialPayload
    }), false);
  }
});

test("rejects malformed, missing, ambiguous, or non-canonical signature headers", async (t) => {
  const headers = [
    ["missing", undefined],
    ["empty", ""],
    ["wrong algorithm", "sha1=" + officialHeader.slice(7)],
    ["wrong prefix case", "SHA256=" + officialHeader.slice(7)],
    ["truncated digest", "sha256=" + officialHeader.slice(7, -2)],
    ["extended digest", officialHeader + "00"],
    ["non-hex digest", "sha256=" + "g".repeat(64)],
    ["leading whitespace", " " + officialHeader],
    ["trailing whitespace", officialHeader + " "],
    ["multiple values", officialHeader + "," + officialHeader]
  ];

  for (const [name, signatureHeader] of headers) {
    await t.test(name, async () => {
      assert.equal(await verifyGitHubWebhookSignature({
        secret: officialSecret,
        signatureHeader,
        rawBody: officialPayload
      }), false);
    });
  }
});

test("fails closed for null, primitive, and throwing input values", async () => {
  for (const input of [null, 123, "payload"]) {
    assert.equal(await verifyGitHubWebhookSignature(input), false);
  }

  const throwingInput = Object.defineProperty({}, "secret", {
    get() { throw new Error("injected getter failure"); }
  });
  assert.equal(await verifyGitHubWebhookSignature(throwingInput), false);
});

test("rejects strings, arrays, and missing raw-body values", async () => {
  for (const rawBody of [undefined, null, "Hello, World!", [72, 101, 108, 108, 111]]) {
    assert.equal(await verifyGitHubWebhookSignature({
      secret: officialSecret,
      signatureHeader: officialHeader,
      rawBody
    }), false);
  }
});

test("accepts an ArrayBuffer request body", async () => {
  assert.equal(await verifyGitHubWebhookSignature({
    secret: officialSecret,
    signatureHeader: officialHeader,
    rawBody: officialPayload.buffer.slice(
      officialPayload.byteOffset,
      officialPayload.byteOffset + officialPayload.byteLength
    )
  }), true);
});

test("honors byteOffset and byteLength for a raw-body view", async () => {
  const padded = new Uint8Array(officialPayload.length + 2);
  padded.set(officialPayload, 1);
  const exactView = padded.subarray(1, padded.length - 1);

  assert.equal(await verifyGitHubWebhookSignature({
    secret: officialSecret,
    signatureHeader: officialHeader,
    rawBody: exactView
  }), true);
});

test("accepts a DataView over the exact signed request bytes", async () => {
  const backing = new Uint8Array(officialPayload.length + 4);
  backing.set(officialPayload, 2);
  const exactView = new DataView(backing.buffer, 2, officialPayload.length);

  assert.equal(await verifyGitHubWebhookSignature({
    secret: officialSecret,
    signatureHeader: officialHeader,
    rawBody: exactView
  }), true);
});

test("verifies UTF-8 bytes exactly without Unicode normalization", async () => {
  const secret = "test-secret-with-unicode";
  const composed = encoder.encode('{"message":"café — привет"}');
  const decomposed = encoder.encode('{"message":"cafe\u0301 — привет"}');
  const signatureHeader = await sign(secret, composed);

  assert.equal(await verifyGitHubWebhookSignature({
    secret,
    signatureHeader,
    rawBody: composed
  }), true);
  assert.equal(await verifyGitHubWebhookSignature({
    secret,
    signatureHeader,
    rawBody: decomposed
  }), false);
});

test("fails closed when Web Crypto is unavailable", async () => {
  const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");

  try {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: undefined
    });

    assert.equal(await verifyGitHubWebhookSignature({
      secret: officialSecret,
      signatureHeader: officialHeader,
      rawBody: officialPayload
    }), false);
  } finally {
    if (originalCrypto) {
      Object.defineProperty(globalThis, "crypto", originalCrypto);
    } else {
      delete globalThis.crypto;
    }
  }
});

test("fails closed when Web Crypto import or verify raises", async (t) => {
  const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");

  try {
    await t.test("key import failure", async () => {
      Object.defineProperty(globalThis, "crypto", {
        configurable: true,
        value: { subtle: { importKey: async () => { throw new Error("injected"); } } }
      });
      assert.equal(await verifyGitHubWebhookSignature({
        secret: officialSecret,
        signatureHeader: officialHeader,
        rawBody: officialPayload
      }), false);
    });

    await t.test("signature verify failure", async () => {
      Object.defineProperty(globalThis, "crypto", {
        configurable: true,
        value: {
          subtle: {
            importKey: async () => ({}),
            verify: async () => { throw new Error("injected"); }
          }
        }
      });
      assert.equal(await verifyGitHubWebhookSignature({
        secret: officialSecret,
        signatureHeader: officialHeader,
        rawBody: officialPayload
      }), false);
    });
  } finally {
    if (originalCrypto) {
      Object.defineProperty(globalThis, "crypto", originalCrypto);
    } else {
      delete globalThis.crypto;
    }
  }
});
