const PAIRING_TTL_SECONDS = 300;
const INITDATA_MAX_AGE_SECONDS = 600;
const INITDATA_CLOCK_SKEW_SECONDS = 30;
const TOKEN_BYTES = 32;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/;
const DECIMAL_SUBJECT = /^[1-9][0-9]{0,19}$/;
const SAFE_RESULT = Object.freeze({ dispatch: false, executionAuthorized: false, credentialsIssued: false });

const result = (decision, extra = {}) => ({ decision, ...extra, ...SAFE_RESULT });
const deny = (reason) => result("DENY", { reason });

function validNow(nowSeconds) {
  return Number.isSafeInteger(nowSeconds) && nowSeconds > 0;
}

function randomHex(length) {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map(value => value.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(value) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
}

async function authenticateOwner(sessionCredential, authenticateOwnerSession) {
  if (typeof authenticateOwnerSession !== "function" || sessionCredential === undefined || sessionCredential === null) return null;
  try {
    const principal = await authenticateOwnerSession(sessionCredential);
    if (!principal || principal.authenticated !== true ||
        principal.issuer !== "cloud-pool.owner-session" ||
        principal.role !== "owner" ||
        typeof principal.subject !== "string" ||
        principal.subject.trim().length === 0 ||
        principal.subject.length > 256) return null;
    return principal;
  } catch {
    return null;
  }
}

function primarySession(db) {
  if (!db || typeof db.withSession !== "function") return null;
  try { return db.withSession("first-primary"); } catch { return null; }
}

async function readPairing(db, pairingId) {
  const session = primarySession(db);
  if (!session) return null;
  return session.prepare(`
    SELECT pairing_id, owner_subject, challenge_token_sha256, status, created_at,
           expires_at, telegram_subject, telegram_auth_date, init_data_sha256,
           linked_at, closed_at, dispatch_enabled
      FROM pool_telegram_owner_pairings
     WHERE pairing_id = ?
  `).bind(pairingId).first();
}

function sameLinkedProof(row, tokenDigest, proofDigest, identity) {
  return Boolean(row && row.status === "linked" &&
    row.challenge_token_sha256 === tokenDigest &&
    row.telegram_subject === identity.subject &&
    row.telegram_auth_date === identity.authDate &&
    row.init_data_sha256 === proofDigest &&
    row.dispatch_enabled === 0);
}

async function verifiedIdentity(rawInitData, verifyTelegramInitData, nowSeconds) {
  if (typeof verifyTelegramInitData !== "function") return null;
  try {
    const verified = await verifyTelegramInitData(rawInitData, nowSeconds);
    if (!verified || verified.ok !== true ||
        verified.decision !== "IDENTITY_VERIFIED_PENDING_OWNER_LINK" ||
        verified.ownerAuthorized !== false ||
        verified.dispatch !== false ||
        verified.executionAuthorized !== false ||
        verified.credentialsIssued !== false ||
        verified.identity?.provider !== "telegram" ||
        typeof verified.identity.subject !== "string" ||
        !DECIMAL_SUBJECT.test(verified.identity.subject) ||
        !Number.isSafeInteger(verified.identity.authDate) ||
        verified.identity.authDate <= 0 ||
        verified.identity.authDate > nowSeconds + INITDATA_CLOCK_SKEW_SECONDS ||
        nowSeconds - verified.identity.authDate > INITDATA_MAX_AGE_SECONDS) return null;
    return verified.identity;
  } catch {
    return null;
  }
}

/**
 * Creates a one-time pairing challenge from an already authenticated Cloud Pool
 * owner session. The runtime must inject its trusted session verifier; request
 * fields never act as owner proof. Only the challenge token's SHA-256 is persisted.
 */
export async function createTelegramPairingChallenge({
  db, sessionCredential, authenticateOwnerSession, nowSeconds
}) {
  if (!validNow(nowSeconds)) return deny("TRUSTED_TIME_INVALID");
  const principal = await authenticateOwner(sessionCredential, authenticateOwnerSession);
  if (!principal) return deny("OWNER_SESSION_NOT_AUTHENTICATED");
  if (!db || typeof db.prepare !== "function" || typeof db.withSession !== "function") {
    return deny("PAIRING_STORAGE_UNAVAILABLE");
  }

  let pairingId;
  let pairingToken;
  let tokenDigest;
  try {
    pairingId = globalThis.crypto.randomUUID();
    pairingToken = randomHex(TOKEN_BYTES);
    tokenDigest = await sha256Hex(pairingToken);
  } catch {
    return deny("PAIRING_CRYPTO_UNAVAILABLE");
  }
  const expiresAt = nowSeconds + PAIRING_TTL_SECONDS;

  try {
    await db.prepare(`
      UPDATE pool_telegram_owner_pairings
         SET status = 'expired', closed_at = ?
       WHERE owner_subject = ? AND status = 'pending' AND expires_at <= ?
    `).bind(nowSeconds, principal.subject, nowSeconds).run();

    const active = await readActiveOwnerPairing(db, principal.subject);
    if (active) return deny("OWNER_TELEGRAM_IDENTITY_ALREADY_LINKED");

    const pending = await db.prepare(`
      SELECT pairing_id FROM pool_telegram_owner_pairings
       WHERE owner_subject = ? AND status = 'pending' AND expires_at > ? LIMIT 1
    `).bind(principal.subject, nowSeconds).first();
    if (pending) return deny("PAIRING_ALREADY_PENDING");

    await db.prepare(`
      INSERT INTO pool_telegram_owner_pairings (
        pairing_id, owner_subject, challenge_token_sha256, status,
        created_at, expires_at, dispatch_enabled
      ) VALUES (?, ?, ?, 'pending', ?, ?, 0)
    `).bind(pairingId, principal.subject, tokenDigest, nowSeconds, expiresAt).run();

    const persisted = await readPairing(db, pairingId);
    if (!persisted || persisted.status !== "pending" ||
        persisted.challenge_token_sha256 !== tokenDigest ||
        persisted.owner_subject !== principal.subject || persisted.dispatch_enabled !== 0) {
      return deny("PAIRING_CREATE_OUTCOME_UNCONFIRMED");
    }
    return result("PAIRING_CHALLENGE_CREATED", {
      pairingId, pairingToken, expiresAt, ownerSessionVerified: true
    });
  } catch {
    try {
      const pending = await readOwnerPendingPairing(db, principal.subject, nowSeconds);
      if (pending) return deny("PAIRING_ALREADY_PENDING");
    } catch { /* Storage uncertainty must not be represented as success. */ }
    return deny("PAIRING_CREATE_OUTCOME_UNCONFIRMED");
  }
}

async function readActiveOwnerPairing(db, ownerSubject) {
  const session = primarySession(db);
  if (!session) return null;
  return session.prepare(`
    SELECT pairing_id FROM pool_telegram_owner_pairings
     WHERE owner_subject = ? AND status = 'linked' LIMIT 1
  `).bind(ownerSubject).first();
}

async function readOwnerPendingPairing(db, ownerSubject, nowSeconds) {
  const session = primarySession(db);
  if (!session) return null;
  return session.prepare(`
    SELECT pairing_id FROM pool_telegram_owner_pairings
     WHERE owner_subject = ? AND status = 'pending' AND expires_at > ? LIMIT 1
  `).bind(ownerSubject, nowSeconds).first();
}

/**
 * Completes the pairing only after re-verifying raw Mini App initData through a
 * verifier function fixed by trusted runtime wiring. A client-supplied user object
 * or boolean signature flag is never accepted. Exact retries reconcile by the
 * persisted token/proof digests; no task admission or dispatch is performed.
 */
export async function completeTelegramPairing({
  db, pairingId, pairingToken, rawInitData, verifyTelegramInitData, nowSeconds
}) {
  if (!validNow(nowSeconds)) return deny("TRUSTED_TIME_INVALID");
  if (typeof pairingId !== "string" || !UUID.test(pairingId) ||
      typeof pairingToken !== "string" || !TOKEN.test(pairingToken) ||
      typeof rawInitData !== "string" || rawInitData.length === 0 ||
      rawInitData.length > 16_384) return deny("PAIRING_INPUT_INVALID");
  if (!db || typeof db.withSession !== "function" || typeof db.prepare !== "function") {
    return deny("PAIRING_STORAGE_UNAVAILABLE");
  }

  let tokenDigest;
  let proofDigest;
  try {
    tokenDigest = await sha256Hex(pairingToken);
    proofDigest = await sha256Hex(rawInitData);
  } catch {
    return deny("PAIRING_DIGEST_UNAVAILABLE");
  }

  const current = await readPairing(db, pairingId);
  if (!current) return deny("PAIRING_NOT_FOUND");
  if (current.challenge_token_sha256 !== tokenDigest) return deny("PAIRING_TOKEN_INVALID");

  const candidateIdentity = {
    subject: current.telegram_subject ?? "",
    authDate: current.telegram_auth_date
  };
  if (current.status === "linked") {
    if (sameLinkedProof(current, tokenDigest, proofDigest, candidateIdentity)) {
      return result("PAIRING_ALREADY_LINKED", {
        pairingId, telegramSubject: current.telegram_subject, linkedAt: current.linked_at
      });
    }
    return deny("PAIRING_ALREADY_CONSUMED");
  }
  if (current.status === "revoked") return deny("PAIRING_REVOKED");
  if (current.status === "expired" || current.expires_at <= nowSeconds) {
    if (current.status === "pending") {
      try {
        await db.prepare(`
          UPDATE pool_telegram_owner_pairings
             SET status = 'expired', closed_at = ?
           WHERE pairing_id = ? AND status = 'pending' AND expires_at <= ?
        `).bind(nowSeconds, pairingId, nowSeconds).run();
      } catch { /* The terminal state is read back below; otherwise fail closed. */ }
      const expired = await readPairing(db, pairingId);
      if (expired?.status !== "expired") return deny("PAIRING_EXPIRY_OUTCOME_UNCONFIRMED");
    }
    return deny("PAIRING_EXPIRED");
  }
  if (current.status !== "pending" || current.dispatch_enabled !== 0) return deny("PAIRING_STATE_INVALID");

  const identity = await verifiedIdentity(rawInitData, verifyTelegramInitData, nowSeconds);
  if (!identity) return deny("TELEGRAM_IDENTITY_VERIFICATION_FAILED");

  try {
    await db.prepare(`
      UPDATE pool_telegram_owner_pairings
         SET status = 'linked', telegram_subject = ?, telegram_auth_date = ?,
             init_data_sha256 = ?, linked_at = ?
       WHERE pairing_id = ? AND owner_subject = ? AND challenge_token_sha256 = ?
         AND status = 'pending' AND expires_at > ? AND dispatch_enabled = 0
    `).bind(identity.subject, identity.authDate, proofDigest, nowSeconds,
      pairingId, current.owner_subject, tokenDigest, nowSeconds).run();
  } catch {
    const afterAmbiguous = await readPairing(db, pairingId);
    if (sameLinkedProof(afterAmbiguous, tokenDigest, proofDigest, identity)) {
      return result("PAIRING_ALREADY_LINKED", {
        pairingId, telegramSubject: identity.subject, linkedAt: afterAmbiguous.linked_at
      });
    }
    return deny(await conflictReason(db, identity.subject, current.owner_subject));
  }

  const persisted = await readPairing(db, pairingId);
  if (sameLinkedProof(persisted, tokenDigest, proofDigest, identity)) {
    return result("PAIRING_LINKED", {
      pairingId, telegramSubject: identity.subject, linkedAt: persisted.linked_at
    });
  }
  return deny(await conflictReason(db, identity.subject, current.owner_subject));
}

async function conflictReason(db, telegramSubject, ownerSubject) {
  try {
    const session = primarySession(db);
    if (!session) return "PAIRING_OUTCOME_UNCONFIRMED";
    const owner = await session.prepare(`
      SELECT pairing_id FROM pool_telegram_owner_pairings
       WHERE owner_subject = ? AND status = 'linked' LIMIT 1
    `).bind(ownerSubject).first();
    if (owner) return "OWNER_TELEGRAM_IDENTITY_ALREADY_LINKED";
    const telegram = await session.prepare(`
      SELECT pairing_id FROM pool_telegram_owner_pairings
       WHERE telegram_subject = ? AND status = 'linked' LIMIT 1
    `).bind(telegramSubject).first();
    if (telegram) return "TELEGRAM_IDENTITY_ALREADY_LINKED";
  } catch {
    return "PAIRING_OUTCOME_UNCONFIRMED";
  }
  return "PAIRING_OUTCOME_UNCONFIRMED";
}

/**
 * Revocation requires a freshly authenticated owner session and is scoped to
 * that session subject. Historical link evidence is retained; deletion is denied.
 */
export async function revokeTelegramPairing({
  db, pairingId, sessionCredential, authenticateOwnerSession, nowSeconds
}) {
  if (!validNow(nowSeconds)) return deny("TRUSTED_TIME_INVALID");
  if (typeof pairingId !== "string" || !UUID.test(pairingId)) return deny("PAIRING_ID_INVALID");
  const principal = await authenticateOwner(sessionCredential, authenticateOwnerSession);
  if (!principal) return deny("OWNER_SESSION_NOT_AUTHENTICATED");
  if (!db || typeof db.prepare !== "function" || typeof db.withSession !== "function") {
    return deny("PAIRING_STORAGE_UNAVAILABLE");
  }
  const current = await readPairing(db, pairingId);
  if (!current || current.owner_subject !== principal.subject) return deny("PAIRING_NOT_FOUND");
  if (current.status === "revoked") return result("PAIRING_ALREADY_REVOKED", { pairingId });
  if (current.status === "expired") return deny("PAIRING_ALREADY_CLOSED");
  if (!["pending", "linked"].includes(current.status)) return deny("PAIRING_STATE_INVALID");

  try {
    await db.prepare(`
      UPDATE pool_telegram_owner_pairings
         SET status = 'revoked', closed_at = ?
       WHERE pairing_id = ? AND owner_subject = ? AND status = ?
    `).bind(nowSeconds, pairingId, principal.subject, current.status).run();
  } catch {
    const afterAmbiguous = await readPairing(db, pairingId);
    if (afterAmbiguous?.status === "revoked" &&
        afterAmbiguous.owner_subject === principal.subject) {
      return result("PAIRING_ALREADY_REVOKED", { pairingId });
    }
    return deny("PAIRING_REVOCATION_UNCONFIRMED");
  }

  const persisted = await readPairing(db, pairingId);
  if (persisted?.status === "revoked" && persisted.owner_subject === principal.subject &&
      persisted.closed_at === nowSeconds) {
    return result("PAIRING_REVOKED", { pairingId });
  }
  return deny("PAIRING_REVOCATION_UNCONFIRMED");
}
