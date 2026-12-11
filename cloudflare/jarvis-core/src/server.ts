import { DurableObject } from "cloudflare:workers";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { convertToModelMessages, pruneMessages, streamText } from "ai";
import { createAI } from "agents/models/ai-sdk";
import { routeAgentRequest } from "agents";
import * as oauth from "../vendor/oauth4webapi-3.8.9.mjs";
import {
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  OAUTH_STATE_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  REQUIRED_GITHUB_SCOPE,
  isOpaqueToken,
  cookieValue,
  makeSecureCookie,
  clearSecureCookie,
  isExactHttpsOrigin,
  isAllowedGitHubOwnerId,
  hasExactOAuthScope,
  isValidGitHubLogin,
  buildGitHubAuthorizationUrl,
  OAUTH_START_WINDOW_MS,
  TURNSTILE_EXPECTED_ACTION,
  TURNSTILE_TOKEN_TTL_MS,
  evaluateOAuthStartRateLimit,
  getTrustedCloudflareClientIp,
  verifyTurnstileToken
} from "./auth-policy.mjs";
import { applySecurityHeaders } from "./security-headers.mjs";

interface JarvisEnv extends Env {
  AUTH_STORE: DurableObjectNamespace<AuthStore>;
  ASSETS: Fetcher;
  PUBLIC_ORIGIN?: string;
  GITHUB_OAUTH_CLIENT_ID?: string;
  GITHUB_OAUTH_CLIENT_SECRET?: string;
  GITHUB_ALLOWED_USER_ID?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

interface StoredSession extends Record<string, string | number | null> {
  owner_id: string;
  owner_login: string;
  issued_at: number;
  expires_at: number;
}

const GITHUB_AUTHORIZATION_SERVER = {
  issuer: "https://github.com",
  authorization_endpoint: "https://github.com/login/oauth/authorize",
  token_endpoint: "https://github.com/login/oauth/access_token"
};

type OAuthAdmissionResult = ReturnType<typeof evaluateOAuthStartRateLimit> & {
  reason: "replay" | "capacity" | "rate-limit" | "invalid-state" | null;
};

type OAuthAdmissionTransactionResult = OAuthAdmissionResult & {
  nextExpiry?: number;
};

export class AuthStore extends DurableObject<JarvisEnv> {
  private rateLimitHmacKey: CryptoKey | null = null;

  constructor(ctx: DurableObjectState, env: JarvisEnv) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(
        "CREATE TABLE IF NOT EXISTS oauth_states (state_hash TEXT PRIMARY KEY NOT NULL, code_verifier TEXT NOT NULL, expires_at INTEGER NOT NULL)"
      );
      ctx.storage.sql.exec(
        "CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY NOT NULL, owner_id TEXT NOT NULL, owner_login TEXT NOT NULL, issued_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER)"
      );
      ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS oauth_states_expiry ON oauth_states(expires_at)");
      ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS oauth_start_events (event_id INTEGER PRIMARY KEY AUTOINCREMENT, client_hash TEXT NOT NULL, created_at INTEGER NOT NULL)");
      ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS oauth_start_events_created_at ON oauth_start_events(created_at)");
      ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS oauth_start_events_client ON oauth_start_events(client_hash, created_at)");
      ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS turnstile_tokens (token_hash TEXT PRIMARY KEY NOT NULL, expires_at INTEGER NOT NULL)");
      ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS turnstile_tokens_expiry ON turnstile_tokens(expires_at)");

      let keyBytes = await ctx.storage.get<Uint8Array>("oauth_start_ip_hmac_key");
      if (!(keyBytes instanceof Uint8Array) || keyBytes.length !== 32) {
        keyBytes = crypto.getRandomValues(new Uint8Array(32));
        await ctx.storage.put("oauth_start_ip_hmac_key", keyBytes);
      }
      this.rateLimitHmacKey = await crypto.subtle.importKey(
        "raw",
        new Uint8Array(keyBytes),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );
    });
  }

  createOAuthState(stateHash: string, codeVerifier: string, expiresAt: number, now: number): boolean {
    const sql = this.ctx.storage.sql;
    sql.exec("DELETE FROM oauth_states WHERE expires_at <= ?", now);
    const count = sql.exec<{ count: number }>("SELECT COUNT(*) AS count FROM oauth_states").toArray()[0]?.count ?? 0;
    if (count >= 50) return false;
    sql.exec(
      "INSERT INTO oauth_states (state_hash, code_verifier, expires_at) VALUES (?, ?, ?)",
      stateHash,
      codeVerifier,
      expiresAt
    );
    return true;
  }

  /**
   * Atomically binds a verified Turnstile fingerprint to OAuth rate-limit admission.
   * HMAC derivation happens before the transaction; all replay/rate checks and both
   * durable inserts run in one synchronous SQLite transaction with no await.
   */
  async admitOAuthStartAttempt(
    clientIp: string,
    tokenHash: string,
    expiresAt: number,
    now = Date.now()
  ): Promise<OAuthAdmissionResult> {
    if (
      !this.rateLimitHmacKey ||
      typeof clientIp !== "string" ||
      clientIp.length === 0 ||
      clientIp.length > 45 ||
      !/^[a-f0-9]{64}$/.test(tokenHash) ||
      !Number.isSafeInteger(expiresAt) ||
      !Number.isSafeInteger(now) ||
      expiresAt <= now ||
      expiresAt > now + TURNSTILE_TOKEN_TTL_MS
    ) {
      return {
        ...evaluateOAuthStartRateLimit([], "", now),
        reason: "invalid-state"
      };
    }

    const signature = await crypto.subtle.sign(
      "HMAC",
      this.rateLimitHmacKey,
      new TextEncoder().encode(clientIp)
    );
    const clientHash = base64Url(new Uint8Array(signature));

    const result = this.ctx.storage.transactionSync(
      (): OAuthAdmissionTransactionResult => {
        const sql = this.ctx.storage.sql;
        sql.exec(
          "DELETE FROM oauth_start_events WHERE created_at <= ?",
          now - OAUTH_START_WINDOW_MS
        );
        sql.exec("DELETE FROM turnstile_tokens WHERE expires_at <= ?", now);

        const existing = sql.exec<{ token_hash: string }>(
          "SELECT token_hash FROM turnstile_tokens WHERE token_hash = ?",
          tokenHash
        ).toArray()[0];
        if (existing) {
          return {
            allowed: false,
            scope: null,
            retryAfterSeconds: 0,
            reason: "replay"
          };
        }

        // Legacy ledger rows may outlive the corresponding rate-limit events for
        // at most the Turnstile TTL. Keep the table bounded while avoiding writes
        // for requests that will be rejected by the rate limiter.
        const tokenCount = sql.exec<{ count: number }>(
          "SELECT COUNT(*) AS count FROM turnstile_tokens"
        ).toArray()[0]?.count ?? 0;
        if (tokenCount >= 50) {
          const nextExpiry = sql.exec<{ next_expiry: number }>(
            "SELECT MIN(expires_at) AS next_expiry FROM turnstile_tokens"
          ).toArray()[0]?.next_expiry;
          return {
            allowed: false,
            scope: "global",
            retryAfterSeconds: typeof nextExpiry === "number"
              ? Math.max(1, Math.ceil((nextExpiry - now) / 1000))
              : TURNSTILE_TOKEN_TTL_MS / 1000,
            reason: "capacity",
            nextExpiry
          };
        }

        const events = sql.exec<{ client_hash: string; created_at: number }>(
          "SELECT client_hash, created_at FROM oauth_start_events ORDER BY created_at ASC"
        ).toArray();
        const decision = evaluateOAuthStartRateLimit(events, clientHash, now);
        if (!decision.allowed) {
          return {
            ...decision,
            reason: decision.scope === "invalid-state" || decision.scope === "clock-skew"
              ? "invalid-state"
              : "rate-limit"
          };
        }

        // Both inserts commit or roll back together. Rate-limited attempts never
        // occupy replay capacity; duplicate fingerprints never consume quota.
        sql.exec(
          "INSERT INTO turnstile_tokens (token_hash, expires_at) VALUES (?, ?)",
          tokenHash,
          expiresAt
        );
        sql.exec(
          "INSERT INTO oauth_start_events (client_hash, created_at) VALUES (?, ?)",
          clientHash,
          now
        );

        const nextExpiry = sql.exec<{ next_expiry: number }>(
          "SELECT MIN(created_at) + ? AS next_expiry FROM oauth_start_events",
          OAUTH_START_WINDOW_MS
        ).toArray()[0]?.next_expiry;
        return { ...decision, reason: null, nextExpiry };
      }
    );

    // Alarm cleanup is best-effort; each admission prunes expired rows before
    // counting, so a failed alarm cannot weaken limits or grow either table.
    if (typeof result.nextExpiry === "number") {
      try {
        await this.ctx.storage.setAlarm(result.nextExpiry);
      } catch {
        // Durable admission remains committed; lazy cleanup runs on next request.
      }
    }

    const { nextExpiry: _nextExpiry, ...decision } = result;
    return decision;
  }

  consumeTurnstileToken(
    tokenHash: string,
    expiresAt: number,
    now: number
  ): { accepted: boolean; reason: "replay" | "capacity" | "invalid-state" | null; retryAfterSeconds: number } {
    if (
      !/^[a-f0-9]{64}$/.test(tokenHash) ||
      !Number.isSafeInteger(expiresAt) ||
      !Number.isSafeInteger(now) ||
      expiresAt <= now
    ) {
      return { accepted: false, reason: "invalid-state", retryAfterSeconds: TURNSTILE_TOKEN_TTL_MS / 1000 };
    }

    const sql = this.ctx.storage.sql;
    sql.exec("DELETE FROM turnstile_tokens WHERE expires_at <= ?", now);
    const existing = sql.exec<{ token_hash: string }>(
      "SELECT token_hash FROM turnstile_tokens WHERE token_hash = ?",
      tokenHash
    ).toArray()[0];
    if (existing) return { accepted: false, reason: "replay", retryAfterSeconds: 0 };

    // Bound the replay ledger to the same maximum volume as global OAuth admission.
    // Only SHA-256 token fingerprints are persisted, never challenge tokens.
    const count = sql.exec<{ count: number }>(
      "SELECT COUNT(*) AS count FROM turnstile_tokens"
    ).toArray()[0]?.count ?? 0;
    if (count >= 50) {
      const nextExpiry = sql.exec<{ next_expiry: number }>(
        "SELECT MIN(expires_at) AS next_expiry FROM turnstile_tokens"
      ).toArray()[0]?.next_expiry;
      return {
        accepted: false,
        reason: "capacity",
        retryAfterSeconds: typeof nextExpiry === "number"
          ? Math.max(1, Math.ceil((nextExpiry - now) / 1000))
          : TURNSTILE_TOKEN_TTL_MS / 1000
      };
    }

    sql.exec(
      "INSERT INTO turnstile_tokens (token_hash, expires_at) VALUES (?, ?)",
      tokenHash,
      expiresAt
    );
    return { accepted: true, reason: null, retryAfterSeconds: 0 };
  }

  async consumeOAuthStartAttempt(
    clientIp: string,
    now = Date.now()
  ): Promise<ReturnType<typeof evaluateOAuthStartRateLimit>> {
    if (!this.rateLimitHmacKey) throw new Error("OAUTH_RATE_LIMIT_KEY_UNAVAILABLE");
    if (!Number.isSafeInteger(now)) {
      return evaluateOAuthStartRateLimit([], "", now);
    }
    const signature = await crypto.subtle.sign(
      "HMAC",
      this.rateLimitHmacKey,
      new TextEncoder().encode(clientIp)
    );
    const clientHash = base64Url(new Uint8Array(signature));
    const sql = this.ctx.storage.sql;

    // Expired event rows are pruned on every attempt. The global 50-event cap
    // bounds the table even under a high-cardinality source-IP flood.
    sql.exec(
      "DELETE FROM oauth_start_events WHERE created_at <= ?",
      now - OAUTH_START_WINDOW_MS
    );
    const events = sql.exec<{ client_hash: string; created_at: number }>(
      "SELECT client_hash, created_at FROM oauth_start_events ORDER BY created_at ASC"
    ).toArray();
    const decision = evaluateOAuthStartRateLimit(events, clientHash, now);

    if (decision.allowed) {
      sql.exec(
        "INSERT INTO oauth_start_events (client_hash, created_at) VALUES (?, ?)",
        clientHash,
        now
      );
      const nextExpiry = sql.exec<{ next_expiry: number }>(
        "SELECT MIN(created_at) + ? AS next_expiry FROM oauth_start_events",
        OAUTH_START_WINDOW_MS
      ).toArray()[0]?.next_expiry;
      if (typeof nextExpiry === "number") {
        await this.ctx.storage.setAlarm(nextExpiry);
      }
    }

    return decision;
  }

  consumeOAuthState(stateHash: string, now: number): string | null {
    const sql = this.ctx.storage.sql;
    const row = sql.exec<{ code_verifier: string; expires_at: number }>(
      "SELECT code_verifier, expires_at FROM oauth_states WHERE state_hash = ?",
      stateHash
    ).toArray()[0];
    if (!row || row.expires_at <= now) {
      sql.exec("DELETE FROM oauth_states WHERE state_hash = ?", stateHash);
      return null;
    }
    // Read and delete are synchronous in one Durable Object turn; a state can be consumed only once.
    sql.exec("DELETE FROM oauth_states WHERE state_hash = ?", stateHash);
    return row.code_verifier;
  }

  createSession(tokenHash: string, ownerId: string, ownerLogin: string, issuedAt: number, expiresAt: number): boolean {
    const sql = this.ctx.storage.sql;
    sql.exec("DELETE FROM sessions WHERE expires_at <= ? OR revoked_at IS NOT NULL", issuedAt);
    const count = sql.exec<{ count: number }>(
      "SELECT COUNT(*) AS count FROM sessions WHERE revoked_at IS NULL AND expires_at > ?",
      issuedAt
    ).toArray()[0]?.count ?? 0;
    if (count >= 10) return false;
    sql.exec(
      "INSERT INTO sessions (token_hash, owner_id, owner_login, issued_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?, NULL)",
      tokenHash,
      ownerId,
      ownerLogin,
      issuedAt,
      expiresAt
    );
    return true;
  }

  getSession(tokenHash: string, now: number): StoredSession | null {
    const sql = this.ctx.storage.sql;
    sql.exec("DELETE FROM sessions WHERE expires_at <= ? OR revoked_at IS NOT NULL", now);
    const row = sql.exec<StoredSession>(
      "SELECT owner_id, owner_login, issued_at, expires_at FROM sessions WHERE token_hash = ? AND issued_at <= ? AND expires_at > ? AND revoked_at IS NULL",
      tokenHash,
      now,
      now
    ).toArray()[0];
    return row ?? null;
  }

  revokeSession(tokenHash: string, now: number): void {
    this.ctx.storage.sql.exec(
      "UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL",
      now,
      tokenHash
    );
  }

  async alarm(): Promise<void> {
    const now = Date.now();
    const sql = this.ctx.storage.sql;
    sql.exec(
      "DELETE FROM oauth_start_events WHERE created_at <= ?",
      now - OAUTH_START_WINDOW_MS
    );
    const nextExpiry = sql.exec<{ next_expiry: number }>(
      "SELECT MIN(created_at) + ? AS next_expiry FROM oauth_start_events",
      OAUTH_START_WINDOW_MS
    ).toArray()[0]?.next_expiry;
    if (typeof nextExpiry === "number") {
      await this.ctx.storage.setAlarm(nextExpiry);
    }
  }
}

export class ChatAgent extends AIChatAgent<JarvisEnv> {
  maxPersistedMessages = 80;

  async onChatMessage(_onFinish: unknown, options?: OnChatMessageOptions) {
    const cloudflareAI = createAI({ binding: this.env.AI });
    const result = streamText({
      model: cloudflareAI("@cf/zai-org/glm-4.7-flash", {
        sessionAffinity: this.sessionAffinity
      }),
      instructions: [
        "You are Jarvis, the conversational assistant for Developer Cloud Pool.",
        "Respond in the user's language. Be precise, transparent, and security-conscious.",
        "This first slice is chat-only. You have no tools, no shell, no filesystem access, no workflow dispatch, and no authority to change external systems.",
        "Never claim to have executed a task, changed a repository, deployed software, or accessed an account unless a separately authorized system provides verifiable evidence.",
        "When asked to perform an operation, explain that this runtime can discuss and prepare the task but cannot execute it yet."
      ].join("\n"),
      messages: pruneMessages({
        messages: await convertToModelMessages(this.messages),
        toolCalls: "before-last-2-messages",
        reasoning: "before-last-message"
      }),
      abortSignal: options?.abortSignal
    });

    return result.toUIMessageStreamResponse();
  }
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function randomOpaqueToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function jsonError(status: number, error: string, cookies: string[] = []): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer"
  });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(JSON.stringify({ error }), { status, headers });
}

function oauthStartRateLimitError(retryAfterSeconds: number): Response {
  const retryAfter = Math.max(1, Math.min(600, Math.ceil(retryAfterSeconds)));
  return new Response(JSON.stringify({ error: "OAUTH_START_RATE_LIMITED" }), {
    status: 429,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Pragma": "no-cache",
      "Retry-After": String(retryAfter)
    }
  });
}

function redirect(location: string, status: number, cookies: string[] = []): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff"
  });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status, headers });
}

function getOAuthConfiguration(request: Request, env: JarvisEnv) {
  const origin = env.PUBLIC_ORIGIN ?? "";
  const clientId = env.GITHUB_OAUTH_CLIENT_ID ?? "";
  const clientSecret = env.GITHUB_OAUTH_CLIENT_SECRET ?? "";
  const allowedUserId = env.GITHUB_ALLOWED_USER_ID ?? "";
  if (!isExactHttpsOrigin(new URL(request.url).origin, origin)) return null;
  if (!clientId || !clientSecret || !/^[1-9][0-9]{0,19}$/.test(allowedUserId)) return null;
  const redirectUri = new URL("/auth/github/callback", origin).href;
  return { origin, clientId, clientSecret, allowedUserId, redirectUri };
}

function authStore(env: JarvisEnv) {
  return env.AUTH_STORE.get(env.AUTH_STORE.idFromName("jarvis-owner-auth-v1"));
}

async function readTurnstileFormToken(request: Request): Promise<string | null> {
  const contentType = (request.headers.get("Content-Type") ?? "")
    .split(";")[0]
    ?.trim()
    .toLowerCase();
  if (contentType !== "application/x-www-form-urlencoded") return null;

  const contentLength = request.headers.get("Content-Length");
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > 4096)) {
    return null;
  }

  const reader = request.body?.getReader();
  if (!reader) return null;
  let size = 0;
  let text = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }

  const entries = [...new URLSearchParams(text).entries()];
  if (entries.length !== 1 || entries[0]?.[0] !== "cf-turnstile-response") return null;
  const token = entries[0][1];
  return token.length > 0 && token.length <= 2048 ? token : null;
}

function renderOwnerLoginPage(siteKey: string): Response {
  const escapedSiteKey = siteKey.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return "";
    }
  });
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>Jarvis — Owner sign-in</title>
</head>
<body>
  <main>
    <h1>Jarvis</h1>
    <p>Verify this browser before continuing to the owner GitHub sign-in.</p>
    <form method="POST" action="/auth/github/start">
      <div class="cf-turnstile" data-sitekey="${escapedSiteKey}" data-action="${TURNSTILE_EXPECTED_ACTION}"></div>
      <button type="submit">Continue with GitHub</button>
    </form>
    <noscript>JavaScript is required to complete the browser verification.</noscript>
  </main>
  <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Pragma": "no-cache"
    }
  });
}

async function startGitHubOAuth(request: Request, env: JarvisEnv): Promise<Response> {
  const config = getOAuthConfiguration(request, env);
  if (!config || !env.AUTH_STORE) return jsonError(503, "AUTHENTICATION_NOT_CONFIGURED");
  if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) {
    return jsonError(503, "TURNSTILE_NOT_CONFIGURED");
  }

  const clientIp = getTrustedCloudflareClientIp(request.headers);
  if (!clientIp) return jsonError(503, "CLIENT_IDENTITY_UNAVAILABLE");

  try {
    const token = await readTurnstileFormToken(request);
    if (!token) return jsonError(400, "TURNSTILE_TOKEN_REQUIRED");

    const verification = await verifyTurnstileToken({
      secret: env.TURNSTILE_SECRET_KEY,
      token,
      expectedHostname: new URL(config.origin).hostname,
      expectedAction: TURNSTILE_EXPECTED_ACTION
    });
    if (!verification.valid) {
      return verification.reason === "unavailable"
        ? jsonError(503, "TURNSTILE_UNAVAILABLE")
        : jsonError(403, "TURNSTILE_REJECTED");
    }

    const now = Date.now();
    const admission = await authStore(env).admitOAuthStartAttempt(
      clientIp,
      await sha256Hex(token),
      now + TURNSTILE_TOKEN_TTL_MS,
      now
    );
    if (admission.reason === "replay") {
      return jsonError(403, "TURNSTILE_TOKEN_REPLAYED");
    }
    if (!admission.allowed) {
      if (admission.reason === "rate-limit" || admission.reason === "capacity") {
        return oauthStartRateLimitError(admission.retryAfterSeconds);
      }
      return jsonError(503, "TURNSTILE_ADMISSION_FAILED");
    }
    const state = oauth.generateRandomState();
    const verifier = oauth.generateRandomCodeVerifier();
    if (!isOpaqueToken(state) || !isOpaqueToken(verifier)) {
      return jsonError(503, "OAUTH_RANDOM_GENERATION_FAILED");
    }
    const challenge = await oauth.calculatePKCECodeChallenge(verifier);
    const created = await authStore(env).createOAuthState(
      await sha256Hex(state),
      verifier,
      now + OAUTH_STATE_TTL_SECONDS * 1000,
      now
    );
    if (!created) return jsonError(503, "OAUTH_STATE_CAPACITY_REACHED");

    const destination = buildGitHubAuthorizationUrl({
      clientId: config.clientId,
      redirectUri: config.redirectUri,
      state,
      codeChallenge: challenge
    });
    return redirect(
      destination.href,
      302,
      [makeSecureCookie(OAUTH_STATE_COOKIE, state, OAUTH_STATE_TTL_SECONDS)]
    );
  } catch {
    return jsonError(503, "OAUTH_START_FAILED");
  }
}

async function finishGitHubOAuth(request: Request, env: JarvisEnv): Promise<Response> {
  const clearState = clearSecureCookie(OAUTH_STATE_COOKIE);
  const config = getOAuthConfiguration(request, env);
  if (!config || !env.AUTH_STORE) return jsonError(503, "AUTHENTICATION_NOT_CONFIGURED", [clearState]);

  try {
    const url = new URL(request.url);
    const state = url.searchParams.get("state") ?? "";
    const stateCookie = cookieValue(request.headers.get("Cookie"), OAUTH_STATE_COOKIE);
    if (!stateCookie || stateCookie !== state) {
      return jsonError(400, "OAUTH_CALLBACK_INVALID", [clearState]);
    }

    const client = { client_id: config.clientId };
    let callbackParameters: URLSearchParams;
    try {
      callbackParameters = oauth.validateAuthResponse(GITHUB_AUTHORIZATION_SERVER, client, url, state);
    } catch {
      return jsonError(400, "OAUTH_CALLBACK_INVALID", [clearState]);
    }
    const code = callbackParameters.get("code") ?? "";
    if (!/^[A-Za-z0-9._-]{1,2048}$/.test(code)) {
      return jsonError(400, "OAUTH_CALLBACK_INVALID", [clearState]);
    }

    const now = Date.now();
    const verifier = await authStore(env).consumeOAuthState(await sha256Hex(state), now);
    if (!verifier) return jsonError(400, "OAUTH_STATE_EXPIRED_OR_REPLAYED", [clearState]);

    const tokenResponse = await oauth.authorizationCodeGrantRequest(
      GITHUB_AUTHORIZATION_SERVER,
      client,
      oauth.ClientSecretPost(config.clientSecret),
      callbackParameters,
      config.redirectUri,
      verifier
    );
    if (!tokenResponse.ok) return jsonError(502, "GITHUB_TOKEN_EXCHANGE_FAILED", [clearState]);

    const tokenPayload = await oauth.processAuthorizationCodeResponse(
      GITHUB_AUTHORIZATION_SERVER,
      client,
      tokenResponse
    );
    if (
      typeof tokenPayload.access_token !== "string" ||
      !tokenPayload.access_token ||
      tokenPayload.access_token.length > 4096 ||
      typeof tokenPayload.token_type !== "string" ||
      tokenPayload.token_type.toLowerCase() !== "bearer" ||
      !hasExactOAuthScope(tokenPayload.scope ?? "", REQUIRED_GITHUB_SCOPE)
    ) {
      return jsonError(403, "GITHUB_OAUTH_SCOPE_REJECTED", [clearState]);
    }

    const profileResponse = await oauth.protectedResourceRequest(
      tokenPayload.access_token,
      "GET",
      new URL("https://api.github.com/user"),
      new Headers({
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Jarvis-Cloud-Core"
      })
    );
    if (!profileResponse.ok || !hasExactOAuthScope(profileResponse.headers.get("X-OAuth-Scopes") ?? "")) {
      return jsonError(403, "GITHUB_IDENTITY_LOOKUP_FAILED", [clearState]);
    }

    const profile = await profileResponse.json() as { id?: number; login?: string };
    const ownerLogin = profile.login;
    if (
      !isAllowedGitHubOwnerId(profile.id, config.allowedUserId) ||
      typeof ownerLogin !== "string" ||
      !isValidGitHubLogin(ownerLogin)
    ) {
      return jsonError(403, "GITHUB_OWNER_NOT_ALLOWED", [clearState]);
    }

    const sessionToken = randomOpaqueToken();
    const issuedAt = Date.now();
    const expiresAt = issuedAt + SESSION_TTL_SECONDS * 1000;
    const created = await authStore(env).createSession(
      await sha256Hex(sessionToken),
      String(profile.id),
      ownerLogin,
      issuedAt,
      expiresAt
    );
    if (!created) return jsonError(503, "SESSION_CAPACITY_REACHED", [clearState]);

    return redirect(
      config.origin + "/",
      303,
      [
        clearState,
        makeSecureCookie(SESSION_COOKIE, sessionToken, SESSION_TTL_SECONDS)
      ]
    );
  } catch {
    return jsonError(502, "GITHUB_OAUTH_CALLBACK_FAILED", [clearState]);
  }
}

async function currentSession(request: Request, env: JarvisEnv) {
  const token = cookieValue(request.headers.get("Cookie"), SESSION_COOKIE);
  if (!token || !env.AUTH_STORE) return null;
  const session = await authStore(env).getSession(await sha256Hex(token), Date.now());
  if (!session || !isAllowedGitHubOwnerId(session.owner_id, env.GITHUB_ALLOWED_USER_ID ?? "")) {
    return null;
  }
  return session;
}

async function logout(request: Request, env: JarvisEnv): Promise<Response> {
  const config = getOAuthConfiguration(request, env);
  if (!config || !isExactHttpsOrigin(request.headers.get("Origin") ?? "", config.origin)) {
    return jsonError(403, "CSRF_ORIGIN_REJECTED", [clearSecureCookie(SESSION_COOKIE)]);
  }
  const token = cookieValue(request.headers.get("Cookie"), SESSION_COOKIE);
  if (token && env.AUTH_STORE) {
    await authStore(env).revokeSession(await sha256Hex(token), Date.now());
  }
  return new Response(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store",
      "Set-Cookie": clearSecureCookie(SESSION_COOKIE)
    }
  });
}

export default {
  async fetch(request: Request, env: JarvisEnv) {
    const response = await (async (): Promise<Response> => {
      const url = new URL(request.url);
      const config = getOAuthConfiguration(request, env);
      if (!config || !env.AUTH_STORE || !env.ASSETS) {
        return jsonError(503, "AUTHENTICATION_NOT_CONFIGURED");
      }

      if (url.pathname === "/auth/github/start") {
        return request.method === "POST"
          ? startGitHubOAuth(request, env)
          : jsonError(405, "METHOD_NOT_ALLOWED");
      }
      if (url.pathname === "/auth/github/callback") {
        return request.method === "GET"
          ? finishGitHubOAuth(request, env)
          : jsonError(405, "METHOD_NOT_ALLOWED", [clearSecureCookie(OAUTH_STATE_COOKIE)]);
      }
      if (url.pathname === "/auth/logout") {
        return request.method === "POST"
          ? logout(request, env)
          : jsonError(405, "METHOD_NOT_ALLOWED");
      }
      if (url.pathname.startsWith("/auth/")) return jsonError(404, "NOT_FOUND");

      const session = await currentSession(request, env);
      if (!session) {
        if (url.pathname === "/" || url.pathname === "/index.html") {
          if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) {
            return jsonError(503, "TURNSTILE_NOT_CONFIGURED");
          }
          return renderOwnerLoginPage(env.TURNSTILE_SITE_KEY);
        }
        return jsonError(401, "AUTHENTICATION_REQUIRED");
      }

      if (url.pathname.startsWith("/agents/")) {
        if (!isExactHttpsOrigin(request.headers.get("Origin") ?? "", config.origin)) {
          return jsonError(403, "AGENT_ORIGIN_REJECTED");
        }
        return (await routeAgentRequest(request, env)) ?? jsonError(404, "NOT_FOUND");
      }

      if (request.method !== "GET" && request.method !== "HEAD") {
        return jsonError(405, "METHOD_NOT_ALLOWED");
      }
        return env.ASSETS.fetch(request);

    })().catch(() => jsonError(500, "INTERNAL_SERVER_ERROR"));
    return applySecurityHeaders(response, env.PUBLIC_ORIGIN ?? "");
  }
} satisfies ExportedHandler<JarvisEnv>;
