import { DurableObject } from "cloudflare:workers";
import {
  OAUTH_START_WINDOW_MS, OAUTH_START_GLOBAL_LIMIT, OAUTH_STATE_TTL_SECONDS, SESSION_TTL_SECONDS,
  TURNSTILE_TOKEN_TTL_MS, evaluateOAuthStartRateLimit, isOpaqueToken
} from "./auth-policy.mjs";

const SHA256_HEX = /^[a-f0-9]{64}$/;
const GITHUB_ID = /^[1-9][0-9]{0,19}$/;
const GITHUB_LOGIN = /^[A-Za-z0-9-]{1,39}$/;

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export class OwnerAuthStore extends DurableObject {
  rateLimitHmacKey = null;

  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const sql = ctx.storage.sql;
      sql.exec("CREATE TABLE IF NOT EXISTS oauth_states (state_hash TEXT PRIMARY KEY NOT NULL, code_verifier TEXT NOT NULL, expires_at INTEGER NOT NULL)");
      sql.exec("CREATE INDEX IF NOT EXISTS oauth_states_expiry ON oauth_states(expires_at)");
      sql.exec("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY NOT NULL, owner_id TEXT NOT NULL, owner_login TEXT NOT NULL, issued_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER)");
      sql.exec("CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at)");
      sql.exec("CREATE TABLE IF NOT EXISTS turnstile_tokens (token_hash TEXT PRIMARY KEY NOT NULL, expires_at INTEGER NOT NULL)");
      sql.exec("CREATE INDEX IF NOT EXISTS turnstile_tokens_expiry ON turnstile_tokens(expires_at)");
      sql.exec("CREATE TABLE IF NOT EXISTS oauth_start_events (event_id INTEGER PRIMARY KEY AUTOINCREMENT, client_hash TEXT NOT NULL, created_at INTEGER NOT NULL)");
      sql.exec("CREATE INDEX IF NOT EXISTS oauth_start_events_created_at ON oauth_start_events(created_at)");
      sql.exec("CREATE INDEX IF NOT EXISTS oauth_start_events_client ON oauth_start_events(client_hash, created_at)");
      let key = await ctx.storage.get("oauth_start_ip_hmac_key");
      if (!(key instanceof Uint8Array) || key.length !== 32) {
        key = crypto.getRandomValues(new Uint8Array(32));
        await ctx.storage.put("oauth_start_ip_hmac_key", key);
      }
      this.rateLimitHmacKey = await crypto.subtle.importKey("raw", new Uint8Array(key), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
    });
  }

  async admitOAuthStartAttempt(clientIp, tokenHash, stateHash, verifier, tokenExpiresAt, stateExpiresAt, now = Date.now()) {
    if (!this.rateLimitHmacKey || typeof clientIp !== "string" || !clientIp || clientIp.length > 45 ||
        /[\s,]/.test(clientIp) || !SHA256_HEX.test(tokenHash) || !SHA256_HEX.test(stateHash) ||
        !isOpaqueToken(verifier) || !Number.isSafeInteger(now) || !Number.isSafeInteger(tokenExpiresAt) ||
        !Number.isSafeInteger(stateExpiresAt) || tokenExpiresAt <= now ||
        tokenExpiresAt > now + TURNSTILE_TOKEN_TTL_MS || stateExpiresAt <= now ||
        stateExpiresAt > now + OAUTH_STATE_TTL_SECONDS * 1000) {
      return {allowed:false,scope:"invalid-state",retryAfterSeconds:600,reason:"invalid-state"};
    }
    const signature = await crypto.subtle.sign("HMAC", this.rateLimitHmacKey, new TextEncoder().encode(clientIp));
    const clientHash = base64Url(new Uint8Array(signature));
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      sql.exec("DELETE FROM oauth_start_events WHERE created_at <= ?", now - OAUTH_START_WINDOW_MS);
      sql.exec("DELETE FROM turnstile_tokens WHERE expires_at <= ?", now);
      sql.exec("DELETE FROM oauth_states WHERE expires_at <= ?", now);
      if (sql.exec("SELECT token_hash FROM turnstile_tokens WHERE token_hash = ?", tokenHash).toArray()[0]) {
        return {allowed:false,scope:null,retryAfterSeconds:0,reason:"replay"};
      }
      const stateCount = sql.exec("SELECT COUNT(*) AS count FROM oauth_states").toArray()[0]?.count ?? 0;
      if (stateCount >= OAUTH_START_GLOBAL_LIMIT) {
        const expiry = sql.exec("SELECT MIN(expires_at) AS value FROM oauth_states").toArray()[0]?.value;
        return {allowed:false,scope:"global",retryAfterSeconds:typeof expiry === "number" ? Math.max(1,Math.ceil((expiry-now)/1000)) : OAUTH_STATE_TTL_SECONDS,reason:"state-capacity"};
      }
      const tokenCount = sql.exec("SELECT COUNT(*) AS count FROM turnstile_tokens").toArray()[0]?.count ?? 0;
      if (tokenCount >= OAUTH_START_GLOBAL_LIMIT) {
        const expiry = sql.exec("SELECT MIN(expires_at) AS value FROM turnstile_tokens").toArray()[0]?.value;
        return {allowed:false,scope:"global",retryAfterSeconds:typeof expiry === "number" ? Math.max(1,Math.ceil((expiry-now)/1000)) : TURNSTILE_TOKEN_TTL_MS/1000,reason:"capacity"};
      }
      const events = sql.exec("SELECT client_hash, created_at FROM oauth_start_events ORDER BY created_at ASC").toArray();
      const decision = evaluateOAuthStartRateLimit(events, clientHash, now);
      if (!decision.allowed) return {...decision,reason:"rate-limit"};
      sql.exec("INSERT INTO oauth_states(state_hash,code_verifier,expires_at) VALUES(?,?,?)",stateHash,verifier,stateExpiresAt);
      sql.exec("INSERT INTO turnstile_tokens(token_hash,expires_at) VALUES(?,?)",tokenHash,tokenExpiresAt);
      sql.exec("INSERT INTO oauth_start_events(client_hash,created_at) VALUES(?,?)",clientHash,now);
      return {...decision,reason:null};
    });
  }

  consumeOAuthState(hash, now = Date.now()) {
    if (!SHA256_HEX.test(hash) || !Number.isSafeInteger(now)) return null;
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const row = sql.exec("SELECT code_verifier, expires_at FROM oauth_states WHERE state_hash = ?", hash).toArray()[0];
      sql.exec("DELETE FROM oauth_states WHERE state_hash = ?", hash);
      return !row || row.expires_at <= now ? null : row.code_verifier;
    });
  }

  createSession(hash, ownerId, login, issued, expires) {
    if (!SHA256_HEX.test(hash) || typeof ownerId !== "string" || !GITHUB_ID.test(ownerId) ||
        typeof login !== "string" || !GITHUB_LOGIN.test(login) ||
        !Number.isSafeInteger(issued) || !Number.isSafeInteger(expires) ||
        expires <= issued || expires > issued + SESSION_TTL_SECONDS * 1000) return false;
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      sql.exec("DELETE FROM sessions WHERE expires_at <= ? OR revoked_at IS NOT NULL", issued);
      const count = sql.exec("SELECT COUNT(*) AS count FROM sessions WHERE revoked_at IS NULL AND expires_at > ?", issued).toArray()[0]?.count ?? 0;
      if (count >= 10) return false;
      sql.exec("INSERT INTO sessions(token_hash,owner_id,owner_login,issued_at,expires_at,revoked_at) VALUES(?,?,?,?,?,NULL)",hash,ownerId,login,issued,expires);
      return true;
    });
  }

  getSession(hash, now = Date.now()) {
    if (!SHA256_HEX.test(hash) || !Number.isSafeInteger(now)) return null;
    return this.ctx.storage.sql.exec("SELECT owner_id,owner_login,issued_at,expires_at FROM sessions WHERE token_hash=? AND issued_at<=? AND expires_at>? AND revoked_at IS NULL",hash,now,now).toArray()[0] ?? null;
  }

  revokeSession(hash, now = Date.now()) {
    if (!SHA256_HEX.test(hash) || !Number.isSafeInteger(now)) return false;
    this.ctx.storage.sql.exec("UPDATE sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?",now,hash,now);
    return true;
  }
}
