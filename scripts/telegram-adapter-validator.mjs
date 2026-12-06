const MAX_PAYLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_PAYLOAD_TYPES = new Set(["text", "photo", "document", "video", "audio"]);

const reject = (reason) => ({ type: "rejected", decision: "REJECT", reason, dispatch: false, executionAuthorized: false, credentialsIssued: false });
const hasOnlyKeys = (value, allowed) => Object.keys(value).every((key) => allowed.has(key));
const BOT_KEYS = new Set(["update_id","chat_type","sender_id","chat_id","paired_owner","bot_identity_valid",
  "payload_type","payload_bytes","receipt_exists","pairing_revoked","requests_in_window","limit"]);
const INPUT_KEYS = {
  bot_update: BOT_KEYS,
  mini_app: new Set(["signature_valid","auth_date_age_seconds","user_id","paired_owner"]),
  telegram_login_oidc: new Set(["signature_valid","issuer_valid","audience_valid","state_valid","nonce_valid","pkce_valid"]),
  business_update: new Set(["business_rights_valid","explicit_third_party_consent","provider_forward_requested"]),
  bot_to_bot: new Set(["sender_bot_allowed","recipient_bot_allowed","interaction_depth","max_depth","correlation_seen"]),
  cloud_pool_api: new Set(["request_submitted","acknowledgement","durable_receipt_lookup","api_available"]),
  account_pairing: new Set(["pairing_exists","pairing_revoked","owner_session_valid"])
};

/**
 * Pure Telegram ingress validator. No network, persistence, secrets, or dispatch.
 * state is a caller-supplied read-only snapshot; persistence/reconciliation belongs
 * to the trusted Cloud Pool admission service.
 */
export function validateTelegramIngress(envelope, state = {}) {
  if (!envelope || typeof envelope !== "object" || Array.isArray(envelope)) return reject("INVALID_ENVELOPE");
  if (!state || typeof state !== "object" || Array.isArray(state) ||
      !hasOnlyKeys(state, new Set(["lastUpdateId", "seenUpdateIds", "pairingRevoked"]))) return reject("INVALID_STATE");
  if (state.lastUpdateId !== undefined && (!Number.isSafeInteger(state.lastUpdateId) || state.lastUpdateId < 0)) return reject("INVALID_STATE");
  if (state.seenUpdateIds !== undefined && (!Array.isArray(state.seenUpdateIds) || !state.seenUpdateIds.every(Number.isSafeInteger))) return reject("INVALID_STATE");
  if (!hasOnlyKeys(envelope, new Set(["kind", "input"]))) return reject("PRIVILEGED_OR_UNKNOWN_ENVELOPE_FIELD");
  const input = envelope.input;
  if (!input || typeof input !== "object" || Array.isArray(input)) return reject("INVALID_INPUT");
  if (typeof envelope.kind !== "string" || !Object.hasOwn(INPUT_KEYS, envelope.kind)) return reject("UNSUPPORTED_UPDATE_KIND");
  if (!hasOnlyKeys(input, INPUT_KEYS[envelope.kind])) return reject("UNKNOWN_INPUT_FIELD");

  switch (envelope.kind) {
    case "bot_update": {
      if (!Number.isSafeInteger(input.update_id) || input.update_id < 0) return reject("INVALID_UPDATE_ID");
      if (state.lastUpdateId !== undefined && input.update_id <= state.lastUpdateId) return reject("OUT_OF_ORDER_UPDATE");
      if (input.receipt_exists === true || state.seenUpdateIds?.includes(input.update_id)) return reject("UPDATE_REPLAY");
      if (input.payload_type !== undefined && !ALLOWED_PAYLOAD_TYPES.has(input.payload_type)) return reject("UNSUPPORTED_PAYLOAD");
      if (input.payload_bytes !== undefined && (!Number.isSafeInteger(input.payload_bytes) ||
          input.payload_bytes < 0 || input.payload_bytes > MAX_PAYLOAD_BYTES)) return reject("PAYLOAD_LIMIT_EXCEEDED");
      if (input.requests_in_window !== undefined &&
          (!Number.isSafeInteger(input.requests_in_window) || input.requests_in_window < 0 ||
           !Number.isSafeInteger(input.limit) || input.limit < 0 || input.requests_in_window > input.limit)) return reject("RATE_LIMITED");
      if (input.bot_identity_valid !== true) return reject("BOT_IDENTITY_INVALID");
      if (input.chat_type !== "private") return reject("PRIVATE_CHAT_REQUIRED");
      if (input.pairing_revoked === true || state.pairingRevoked === true) return reject("PAIRING_REVOKED");
      if (input.paired_owner !== true || !/^\d+$/.test(String(input.sender_id ?? "")) ||
          String(input.sender_id) !== String(input.chat_id)) return reject("OWNER_PAIRING_REQUIRED");
      return {
        type: "pending_request",
        decision: "PENDING_REQUEST_ONLY",
        request: { source: "telegram", updateId: input.update_id, idempotencyKey: `telegram:${input.update_id}` },
        dispatch: false, executionAuthorized: false, credentialsIssued: false
      };
    }
    case "mini_app":
      if (input.signature_valid !== true) return reject("INITDATA_SIGNATURE_INVALID");
      if (!Number.isFinite(input.auth_date_age_seconds) || input.auth_date_age_seconds < 0 ||
          input.auth_date_age_seconds > 86400) return reject("INITDATA_EXPIRED");
      if (input.paired_owner !== true || !/^\d+$/.test(String(input.user_id ?? ""))) return reject("OWNER_PAIRING_REQUIRED");
      return { type: "pending_request", decision: "PENDING_REQUEST_ONLY",
        request: { source: "telegram_mini_app", subject: String(input.user_id) },
        dispatch: false, executionAuthorized: false, credentialsIssued: false };
    case "telegram_login_oidc":
      for (const [field, reason] of [["signature_valid","OIDC_SIGNATURE_INVALID"],["issuer_valid","OIDC_ISSUER_INVALID"],
        ["audience_valid","OIDC_AUDIENCE_INVALID"],["state_valid","OIDC_STATE_MISMATCH"],
        ["nonce_valid","OIDC_NONCE_MISMATCH"],["pkce_valid","OIDC_PKCE_INVALID"]]) {
        if (input[field] !== true) return reject(reason);
      }
      return { type: "pending_request", decision: "PENDING_REQUEST_ONLY",
        request: { source: "telegram_oidc" }, dispatch: false, executionAuthorized: false, credentialsIssued: false };
    case "business_update":
      if (input.provider_forward_requested === true && input.explicit_third_party_consent !== true) return reject("THIRD_PARTY_CONSENT_REQUIRED");
      return reject("BUSINESS_UPDATE_NOT_ADMITTED");
    case "bot_to_bot":
      if (input.sender_bot_allowed !== true || input.recipient_bot_allowed !== true ||
          !Number.isSafeInteger(input.interaction_depth) || !Number.isSafeInteger(input.max_depth) ||
          input.interaction_depth > input.max_depth || input.correlation_seen === true) return reject("BOT_LOOP_OR_DEPTH_LIMIT");
      return reject("BOT_TO_BOT_NOT_ADMITTED");
    case "cloud_pool_api":
      if (input.api_available === false) {
        return { type: "pending_reconciliation", decision: "PENDING_RECONCILIATION",
          reason: "CLOUD_POOL_API_UNAVAILABLE", retryMustBeIdempotent: true,
          dispatch: false, executionAuthorized: false, credentialsIssued: false };
      }
      if (input.acknowledgement === "timeout" || input.durable_receipt_lookup === "unknown") {
        return { type: "pending_reconciliation", decision: "PENDING_RECONCILIATION",
          reason: "ACKNOWLEDGEMENT_AMBIGUOUS", retryMustBeIdempotent: true,
          dispatch: false, executionAuthorized: false, credentialsIssued: false };
      }
      return reject("CLOUD_POOL_API_NOT_ADMITTED");
    case "account_pairing":
      if (input.pairing_revoked === true) return reject("PAIRING_REVOKED");
      return reject("PAIRING_REQUIRES_OWNER_SESSION");
    default:
      return reject("UNSUPPORTED_UPDATE_KIND");
  }
}
