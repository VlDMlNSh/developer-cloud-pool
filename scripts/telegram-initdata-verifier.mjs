const DEFAULT_MAX_AGE_SECONDS = 600;
const DEFAULT_CLOCK_SKEW_SECONDS = 30;
const DEFAULT_MAX_BYTES = 16 * 1024;
const MAX_ALLOWED_AGE_SECONDS = 24 * 60 * 60;
const MAX_ALLOWED_CLOCK_SKEW_SECONDS = 5 * 60;
const MAX_ALLOWED_BYTES = 64 * 1024;
const encoder = new TextEncoder();

const rejected = (reason) => ({
  ok: false,
  decision: "REJECT",
  reason,
  ownerAuthorized: false,
  dispatch: false,
  executionAuthorized: false,
  credentialsIssued: false,
});

function parseOptions(options) {
  if (!options || typeof options !== "object" || Array.isArray(options)) return null;
  const allowed = new Set(["nowSeconds", "maxAgeSeconds", "clockSkewSeconds", "maxBytes"]);
  if (Object.keys(options).some((key) => !allowed.has(key))) return null;
  const parsed = {
    nowSeconds: options.nowSeconds ?? Math.floor(Date.now() / 1000),
    maxAgeSeconds: options.maxAgeSeconds ?? DEFAULT_MAX_AGE_SECONDS,
    clockSkewSeconds: options.clockSkewSeconds ?? DEFAULT_CLOCK_SKEW_SECONDS,
    maxBytes: options.maxBytes ?? DEFAULT_MAX_BYTES,
  };
  if (!Number.isSafeInteger(parsed.nowSeconds) || parsed.nowSeconds < 0 ||
      !Number.isSafeInteger(parsed.maxAgeSeconds) || parsed.maxAgeSeconds < 1 ||
      parsed.maxAgeSeconds > MAX_ALLOWED_AGE_SECONDS ||
      !Number.isSafeInteger(parsed.clockSkewSeconds) || parsed.clockSkewSeconds < 0 ||
      parsed.clockSkewSeconds > MAX_ALLOWED_CLOCK_SKEW_SECONDS ||
      !Number.isSafeInteger(parsed.maxBytes) || parsed.maxBytes < 256 ||
      parsed.maxBytes > MAX_ALLOWED_BYTES) return null;
  return parsed;
}

function parseRawQuery(raw) {
  if (/%(?![0-9a-fA-F]{2})/.test(raw)) return null;
  const entries = [];
  const seen = new Set();
  for (const part of raw.split("&")) {
    if (part.length === 0) return null;
    const equalsAt = part.indexOf("=");
    if (equalsAt <= 0) return null;
    let key;
    let value;
    try {
      key = decodeURIComponent(part.slice(0, equalsAt).replace(/\+/g, " "));
      value = decodeURIComponent(part.slice(equalsAt + 1).replace(/\+/g, " "));
    } catch {
      return null;
    }
    if (!/^[A-Za-z0-9_]+$/.test(key) || seen.has(key)) return null;
    seen.add(key);
    entries.push([key, value]);
  }
  return entries;
}

function hexToBytes(value) {
  if (typeof value !== "string" || !/^[0-9a-fA-F]{64}$/.test(value)) return null;
  const bytes = new Uint8Array(32);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Verify Telegram Mini App initData using Telegram's bot-token HMAC scheme.
 *
 * This function authenticates the Telegram-signed data only. It does not link the
 * Telegram subject to a Cloud Pool owner, create a session, persist replay state,
 * admit a task, or authorize execution.
 */
export async function verifyTelegramMiniAppInitData(rawInitData, botToken, options = {}) {
  if (typeof rawInitData !== "string" || rawInitData.length === 0) return rejected("INITDATA_MISSING");
  const config = parseOptions(options);
  if (!config) return rejected("VALIDATION_OPTIONS_INVALID");
  if (typeof botToken !== "string" || botToken.length === 0 || botToken.length > 512) {
    return rejected("BOT_CREDENTIAL_UNAVAILABLE");
  }
  if (rawInitData.length > config.maxBytes || encoder.encode(rawInitData).byteLength > config.maxBytes) return rejected("INITDATA_TOO_LARGE");
  if (!globalThis.crypto?.subtle) return rejected("WEBCRYPTO_UNAVAILABLE");

  const entries = parseRawQuery(rawInitData);
  if (!entries) return rejected("INITDATA_QUERY_INVALID");
  const fields = new Map(entries);
  const receivedHash = hexToBytes(fields.get("hash"));
  if (!receivedHash) return rejected("INITDATA_HASH_INVALID");

  const authDateRaw = fields.get("auth_date");
  if (typeof authDateRaw !== "string" || !/^\d{1,12}$/.test(authDateRaw)) {
    return rejected("AUTH_DATE_INVALID");
  }
  const authDate = Number(authDateRaw);
  if (!Number.isSafeInteger(authDate)) return rejected("AUTH_DATE_INVALID");
  if (authDate - config.nowSeconds > config.clockSkewSeconds) return rejected("AUTH_DATE_IN_FUTURE");
  if (config.nowSeconds - authDate > config.maxAgeSeconds) return rejected("INITDATA_EXPIRED");

  const dataCheckString = entries
    .filter(([key]) => key !== "hash")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  try {
    const derivationKey = await globalThis.crypto.subtle.importKey(
      "raw", encoder.encode("WebAppData"),
      { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    const secretKeyBytes = await globalThis.crypto.subtle.sign(
      "HMAC", derivationKey, encoder.encode(botToken)
    );
    const verificationKey = await globalThis.crypto.subtle.importKey(
      "raw", secretKeyBytes,
      { name: "HMAC", hash: "SHA-256" }, false, ["verify"]
    );
    const signatureValid = await globalThis.crypto.subtle.verify(
      "HMAC", verificationKey, receivedHash, encoder.encode(dataCheckString)
    );
    if (!signatureValid) return rejected("INITDATA_SIGNATURE_INVALID");
  } catch {
    return rejected("WEBCRYPTO_VERIFICATION_FAILED");
  }

  let user;
  try {
    user = JSON.parse(fields.get("user") ?? "");
  } catch {
    return rejected("INITDATA_USER_INVALID");
  }
  if (!user || typeof user !== "object" || Array.isArray(user) ||
      !Number.isSafeInteger(user.id) || user.id <= 0) {
    return rejected("INITDATA_USER_INVALID");
  }

  return {
    ok: true,
    decision: "IDENTITY_VERIFIED_PENDING_OWNER_LINK",
    identity: { provider: "telegram", subject: String(user.id), authDate },
    ownerAuthorized: false,
    dispatch: false,
    executionAuthorized: false,
    credentialsIssued: false,
  };
}
