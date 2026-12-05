import { describe, expect, it } from "vitest";
import { env } from "cloudflare:workers";
import {
  completeTelegramPairing,
  createTelegramPairingChallenge,
  revokeTelegramPairing
} from "../src/telegram-owner-pairing.mjs";

const db = env.POOL_DB;
const NOW = 1_800_000_000;
const ownerSession = subject => ({ syntheticSession: true, subject });
const authenticateOwnerSession = async session => {
  if (!session || session.syntheticSession !== true || typeof session.subject !== "string") return null;
  return {
    authenticated: true,
    issuer: "cloud-pool.owner-session",
    role: "owner",
    subject: session.subject
  };
};
const validTelegramVerifier = (subject, authDate = NOW - 60) => {
  let calls = 0;
  const raw = `synthetic-valid-initdata:${subject}:${authDate}`;
  return {
    raw,
    get calls() { return calls; },
    verify: async (rawInitData, nowSeconds) => {
      calls += 1;
      if (rawInitData !== raw) return { ok: false, decision: "REJECT" };
      return {
        ok: true,
        decision: "IDENTITY_VERIFIED_PENDING_OWNER_LINK",
        identity: { provider: "telegram", subject, authDate },
        ownerAuthorized: false,
        dispatch: false,
        executionAuthorized: false,
        credentialsIssued: false,
        verifiedAt: nowSeconds
      };
    }
  };
};

async function create(owner, nowSeconds = NOW) {
  return createTelegramPairingChallenge({
    db, sessionCredential: ownerSession(owner), authenticateOwnerSession, nowSeconds
  });
}

async function row(pairingId) {
  return db.prepare("SELECT * FROM pool_telegram_owner_pairings WHERE pairing_id = ?")
    .bind(pairingId).first();
}

describe("migration 0019 — durable Telegram owner pairing ledger", () => {
  it("creates the pairing table, partial uniqueness indexes and immutable-history guards", async () => {
    const table = await db.prepare(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'pool_telegram_owner_pairings'"
    ).first();
    expect(table?.sql).toContain("challenge_token_sha256");
    expect(table?.sql).toContain("dispatch_enabled INTEGER NOT NULL DEFAULT 0 CHECK (dispatch_enabled = 0)");

    const indexes = await db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name IN (" +
      "'pool_telegram_pairing_one_active_owner'," +
      "'pool_telegram_pairing_one_active_telegram'," +
      "'pool_telegram_pairing_one_pending_owner'," +
      "'pool_telegram_pairing_initdata_once')"
    ).all();
    expect(new Set((indexes.results ?? []).map(value => value.name))).toEqual(new Set([
      "pool_telegram_pairing_one_active_owner",
      "pool_telegram_pairing_one_active_telegram",
      "pool_telegram_pairing_one_pending_owner",
      "pool_telegram_pairing_initdata_once"
    ]));

    const triggers = await db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'pool_telegram_pairing_%'"
    ).all();
    expect(new Set((triggers.results ?? []).map(value => value.name))).toEqual(new Set([
      "pool_telegram_pairing_insert_pending_only",
      "pool_telegram_pairing_identity_immutable",
      "pool_telegram_pairing_state_transition_guard",
      "pool_telegram_pairing_no_delete"
    ]));
  });

  it("creates a short-lived challenge only from a verified owner session and stores only its digest", async () => {
    const created = await create("owner-pass206-create");
    expect(created).toMatchObject({
      decision: "PAIRING_CHALLENGE_CREATED",
      ownerSessionVerified: true,
      dispatch: false, executionAuthorized: false, credentialsIssued: false
    });
    expect(created.pairingId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(created.pairingToken).toMatch(/^[0-9a-f]{64}$/);
    expect(created.expiresAt).toBe(NOW + 300);

    const persisted = await row(created.pairingId);
    expect(persisted).toMatchObject({
      owner_subject: "owner-pass206-create",
      status: "pending",
      created_at: NOW,
      expires_at: NOW + 300,
      dispatch_enabled: 0
    });
    expect(persisted.challenge_token_sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(persisted.challenge_token_sha256).not.toBe(created.pairingToken);

    const duplicate = await createTelegramPairingChallenge({
      db, sessionCredential: ownerSession("owner-pass206-create"),
      authenticateOwnerSession, nowSeconds: NOW + 1
    });
    expect(duplicate).toMatchObject({
      decision: "DENY", reason: "PAIRING_ALREADY_PENDING",
      dispatch: false, executionAuthorized: false, credentialsIssued: false
    });
  });

  it("fails closed before database access when the owner-session verifier is missing or rejects", async () => {
    let touched = false;
    const guardedDb = {
      prepare() { touched = true; throw new Error("database must not be touched"); },
      withSession() { touched = true; throw new Error("database must not be touched"); }
    };
    const missing = await createTelegramPairingChallenge({
      db: guardedDb, sessionCredential: ownerSession("owner"),
      nowSeconds: NOW
    });
    expect(missing).toMatchObject({ decision: "DENY", reason: "OWNER_SESSION_NOT_AUTHENTICATED" });

    const rejected = await createTelegramPairingChallenge({
      db: guardedDb, sessionCredential: ownerSession("owner"),
      authenticateOwnerSession: async () => ({ authenticated: true, role: "owner", subject: "forged" }),
      nowSeconds: NOW
    });
    expect(rejected).toMatchObject({ decision: "DENY", reason: "OWNER_SESSION_NOT_AUTHENTICATED" });
    expect(touched).toBe(false);
  });

  it("links a cryptographically verified Telegram subject and makes exact retries idempotent", async () => {
    const challenge = await create("owner-pass206-link");
    const verifier = validTelegramVerifier("700001234");
    const input = {
      db, pairingId: challenge.pairingId, pairingToken: challenge.pairingToken,
      rawInitData: verifier.raw,
      verifyTelegramInitData: verifier.verify, nowSeconds: NOW
    };
    const linked = await completeTelegramPairing(input);
    expect(linked).toMatchObject({
      decision: "PAIRING_LINKED",
      pairingId: challenge.pairingId,
      telegramSubject: "700001234",
      linkedAt: NOW,
      dispatch: false, executionAuthorized: false, credentialsIssued: false
    });
    expect(verifier.calls).toBe(1);

    const persisted = await row(challenge.pairingId);
    expect(persisted).toMatchObject({
      status: "linked",
      owner_subject: "owner-pass206-link",
      telegram_subject: "700001234",
      telegram_auth_date: NOW - 60,
      linked_at: NOW,
      closed_at: null,
      dispatch_enabled: 0
    });
    expect(persisted.init_data_sha256).toMatch(/^[0-9a-f]{64}$/);

    const retry = await completeTelegramPairing({
      ...input,
      nowSeconds: NOW + 1000
    });
    expect(retry).toMatchObject({
      decision: "PAIRING_ALREADY_LINKED",
      pairingId: challenge.pairingId,
      telegramSubject: "700001234",
      dispatch: false, executionAuthorized: false, credentialsIssued: false
    });
    expect(verifier.calls).toBe(1);
  });

  it("rejects a wrong pairing token and a verifier result that claims privileged authority", async () => {
    const challenge = await create("owner-pass206-forged");
    const wrongToken = await completeTelegramPairing({
      db, pairingId: challenge.pairingId, pairingToken: "f".repeat(64),
      rawInitData: "synthetic-for-wrong-token",
      verifyTelegramInitData: validTelegramVerifier("700001235").verify,
      nowSeconds: NOW
    });
    expect(wrongToken).toMatchObject({ decision: "DENY", reason: "PAIRING_TOKEN_INVALID" });

    const forged = await completeTelegramPairing({
      db, pairingId: challenge.pairingId, pairingToken: challenge.pairingToken,
      rawInitData: "synthetic-forged-verifier",
      verifyTelegramInitData: async () => ({
        ok: true, decision: "IDENTITY_VERIFIED_PENDING_OWNER_LINK",
        identity: { provider: "telegram", subject: "700001235", authDate: NOW - 10 },
        ownerAuthorized: true, dispatch: false,
        executionAuthorized: false, credentialsIssued: false
      }),
      nowSeconds: NOW
    });
    expect(forged).toMatchObject({ decision: "DENY", reason: "TELEGRAM_IDENTITY_VERIFICATION_FAILED" });
    expect(await row(challenge.pairingId)).toMatchObject({ status: "pending" });
  });

  it("expires an unused challenge and never links a stale identity", async () => {
    const challenge = await create("owner-pass206-expired", NOW + 100);
    const verifier = validTelegramVerifier("700001236", NOW + 100);
    const expired = await completeTelegramPairing({
      db, pairingId: challenge.pairingId, pairingToken: challenge.pairingToken,
      rawInitData: verifier.raw,
      verifyTelegramInitData: verifier.verify,
      nowSeconds: NOW + 401
    });
    expect(expired).toMatchObject({ decision: "DENY", reason: "PAIRING_EXPIRED" });
    expect(verifier.calls).toBe(0);
    expect(await row(challenge.pairingId)).toMatchObject({
      status: "expired", closed_at: NOW + 401, telegram_subject: null
    });
  });

  it("enforces one active link per owner and Telegram subject, then allows owner revocation", async () => {
    const ownerA = await create("owner-pass206-a");
    const verifierA = validTelegramVerifier("700001237");
    const linkedA = await completeTelegramPairing({
      db, pairingId: ownerA.pairingId, pairingToken: ownerA.pairingToken,
      rawInitData: verifierA.raw,
      verifyTelegramInitData: verifierA.verify,
      nowSeconds: NOW
    });
    expect(linkedA.decision).toBe("PAIRING_LINKED");

    const duplicateOwner = await create("owner-pass206-a", NOW + 10);
    expect(duplicateOwner).toMatchObject({
      decision: "DENY", reason: "OWNER_TELEGRAM_IDENTITY_ALREADY_LINKED"
    });

    const ownerB = await create("owner-pass206-b", NOW + 10);
    const duplicateTelegram = await completeTelegramPairing({
      db, pairingId: ownerB.pairingId, pairingToken: ownerB.pairingToken,
      rawInitData: (() => { const v = validTelegramVerifier("700001237", NOW - 50); return v.raw; })(),
      verifyTelegramInitData: validTelegramVerifier("700001237", NOW - 50).verify,
      nowSeconds: NOW + 10
    });
    expect(duplicateTelegram).toMatchObject({
      decision: "DENY", reason: "TELEGRAM_IDENTITY_ALREADY_LINKED",
      dispatch: false, executionAuthorized: false
    });

    const wrongOwnerRevoke = await revokeTelegramPairing({
      db, pairingId: ownerA.pairingId, sessionCredential: ownerSession("owner-pass206-b"),
      authenticateOwnerSession, nowSeconds: NOW + 20
    });
    expect(wrongOwnerRevoke).toMatchObject({ decision: "DENY", reason: "PAIRING_NOT_FOUND" });
    expect(await row(ownerA.pairingId)).toMatchObject({ status: "linked" });

    const revoked = await revokeTelegramPairing({
      db, pairingId: ownerA.pairingId, sessionCredential: ownerSession("owner-pass206-a"),
      authenticateOwnerSession, nowSeconds: NOW + 20
    });
    expect(revoked).toMatchObject({ decision: "PAIRING_REVOKED", pairingId: ownerA.pairingId });
    expect(await row(ownerA.pairingId)).toMatchObject({
      status: "revoked", telegram_subject: "700001237", closed_at: NOW + 20
    });
  });

  it("reconciles a commit with a lost acknowledgement using exact primary readback", async () => {
    const challenge = await create("owner-pass206-ambiguous");
    const verifier = validTelegramVerifier("700001238");
    const wrappedDb = {
      withSession: consistency => db.withSession(consistency),
      prepare(sql) {
        const statement = db.prepare(sql);
        if (!sql.includes("SET status = 'linked'")) return statement;
        return {
          bind(...values) {
            const bound = statement.bind(...values);
            return {
              async run() {
                await bound.run();
                throw new Error("synthetic acknowledgement lost after commit");
              }
            };
          }
        };
      }
    };
    const result = await completeTelegramPairing({
      db: wrappedDb, pairingId: challenge.pairingId, pairingToken: challenge.pairingToken,
      rawInitData: verifier.raw,
      verifyTelegramInitData: verifier.verify,
      nowSeconds: NOW
    });
    expect(result).toMatchObject({
      decision: "PAIRING_ALREADY_LINKED",
      telegramSubject: "700001238",
      dispatch: false, executionAuthorized: false, credentialsIssued: false
    });
  });

  it("retains historical pairing evidence and rejects direct mutation or deletion", async () => {
    const challenge = await create("owner-pass206-immutable");
    await expect(db.prepare(`
      UPDATE pool_telegram_owner_pairings SET owner_subject = 'attacker'
       WHERE pairing_id = ?
    `).bind(challenge.pairingId).run()).rejects.toThrow();
    expect(await row(challenge.pairingId)).toMatchObject({
      owner_subject: "owner-pass206-immutable", status: "pending"
    });

    await expect(db.prepare(
      "DELETE FROM pool_telegram_owner_pairings WHERE pairing_id = ?"
    ).bind(challenge.pairingId).run()).rejects.toThrow("TELEGRAM_PAIRING_LEDGER_APPEND_ONLY");

    const count = await db.prepare(
      "SELECT COUNT(*) AS count FROM pool_telegram_owner_pairings WHERE pairing_id = ?"
    ).bind(challenge.pairingId).first();
    expect(count).toMatchObject({ count: 1 });
  });
});
