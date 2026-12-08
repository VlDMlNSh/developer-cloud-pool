import { isIP } from "node:net";

export const OAUTH_STATE_COOKIE = "__Host-jarvis_oauth_state";
export const SESSION_COOKIE = "__Host-jarvis_session";
export const OAUTH_STATE_TTL_SECONDS = 600;
export const SESSION_TTL_SECONDS = 28_800;
export const REQUIRED_GITHUB_SCOPE = "read:user";

const OPAQUE_TOKEN = /^[A-Za-z0-9_-]{43}$/;
const GITHUB_ID = /^[1-9][0-9]{0,19}$/;

export const OAUTH_START_WINDOW_MS = 10 * 60 * 1000;
export const OAUTH_START_PER_CLIENT_LIMIT = 10;
export const OAUTH_START_GLOBAL_LIMIT = 50;

export function getTrustedCloudflareClientIp(headers) {
  if (!headers || typeof headers.get !== "function") return null;
  const value = headers.get("CF-Connecting-IP");
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 45 ||
    value !== value.trim() ||
    value.includes(",") ||
    [...value].some((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return codePoint <= 0x20 || codePoint === 0x7f;
    })
  ) {
    return null;
  }
  const version = isIP(value);
  if (version === 0) return null;
  if (version === 4) return value;
  try {
    return new URL("http://[" + value + "]/").hostname.slice(1, -1);
  } catch {
    return null;
  }
}

function retryAfterSeconds(oldestTimestamp, now) {
  return Math.max(
    1,
    Math.min(
      OAUTH_START_WINDOW_MS / 1000,
      Math.ceil((oldestTimestamp + OAUTH_START_WINDOW_MS - now) / 1000)
    )
  );
}

function deniedRateLimitDecision(scope, retryAfter) {
  return {
    allowed: false,
    scope,
    retryAfterSeconds: retryAfter
  };
}

export function evaluateOAuthStartRateLimit(events, clientHash, now) {
  if (
    !Array.isArray(events) ||
    typeof clientHash !== "string" ||
    clientHash.length === 0 ||
    !Number.isSafeInteger(now)
  ) {
    return deniedRateLimitDecision("invalid-state", OAUTH_START_WINDOW_MS / 1000);
  }

  for (const event of events) {
    if (
      !event ||
      typeof event.client_hash !== "string" ||
      !Number.isSafeInteger(event.created_at)
    ) {
      return deniedRateLimitDecision("invalid-state", OAUTH_START_WINDOW_MS / 1000);
    }
    if (event.created_at > now) {
      return deniedRateLimitDecision("clock-skew", OAUTH_START_WINDOW_MS / 1000);
    }
  }

  const activeEvents = events.filter(
    (event) => event.created_at > now - OAUTH_START_WINDOW_MS
  );

  if (activeEvents.length >= OAUTH_START_GLOBAL_LIMIT) {
    const oldest = Math.min(...activeEvents.map((event) => event.created_at));
    return deniedRateLimitDecision("global", retryAfterSeconds(oldest, now));
  }

  const clientEvents = activeEvents.filter((event) => event.client_hash === clientHash);
  if (clientEvents.length >= OAUTH_START_PER_CLIENT_LIMIT) {
    const oldest = Math.min(...clientEvents.map((event) => event.created_at));
    return deniedRateLimitDecision("client", retryAfterSeconds(oldest, now));
  }

  return {
    allowed: true,
    scope: null,
    retryAfterSeconds: 0
  };
}

export function isOpaqueToken(value) {
  return typeof value === "string" && OPAQUE_TOKEN.test(value);
}

export function cookieValue(header, name) {
  if (typeof header !== "string" || typeof name !== "string" || !name) return null;
  const matches = header.split(";").map((part) => part.trim()).filter((part) => part.startsWith(name + "="));
  if (matches.length !== 1) return null;
  const value = matches[0].slice(name.length + 1);
  return isOpaqueToken(value) ? value : null;
}

export function makeSecureCookie(name, value, maxAgeSeconds) {
  if (!/^__Host-[A-Za-z0-9_-]+$/.test(name) || !isOpaqueToken(value)) {
    throw new TypeError("invalid host-only cookie");
  }
  if (!Number.isSafeInteger(maxAgeSeconds) || maxAgeSeconds <= 0) {
    throw new TypeError("invalid cookie lifetime");
  }
  return name + "=" + value + "; Path=/; Max-Age=" + maxAgeSeconds + "; Secure; HttpOnly; SameSite=Lax";
}

export function clearSecureCookie(name) {
  if (!/^__Host-[A-Za-z0-9_-]+$/.test(name)) throw new TypeError("invalid host-only cookie name");
  return name + "=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax";
}

export function isExactHttpsOrigin(requestOrigin, configuredOrigin) {
  if (typeof requestOrigin !== "string" || typeof configuredOrigin !== "string") return false;
  try {
    const request = new URL(requestOrigin);
    const configured = new URL(configuredOrigin);
    return request.protocol === "https:" &&
      configured.protocol === "https:" &&
      request.origin === requestOrigin &&
      configured.origin === configuredOrigin &&
      request.origin === configured.origin;
  } catch {
    return false;
  }
}

export function isCanonicalGitHubId(value) {
  if (typeof value === "number") return Number.isSafeInteger(value) && value > 0;
  return typeof value === "string" && GITHUB_ID.test(value);
}

export function isAllowedGitHubOwnerId(value, allowedId) {
  if (!isCanonicalGitHubId(value) || typeof allowedId !== "string" || !GITHUB_ID.test(allowedId)) {
    return false;
  }
  return String(value) === allowedId;
}

export function hasExactOAuthScope(value, requiredScope = REQUIRED_GITHUB_SCOPE) {
  if (typeof value !== "string" || typeof requiredScope !== "string" || !requiredScope) return false;
  const scopes = value.split(/[,\s]+/).filter(Boolean);
  return scopes.length === 1 && scopes[0] === requiredScope;
}

export function isValidGitHubLogin(value) {
  return typeof value === "string" && /^[A-Za-z0-9-]{1,39}$/.test(value);
}

export function isActiveSession(session, now) {
  return Boolean(
    session &&
    Number.isSafeInteger(now) &&
    typeof session.ownerId === "string" &&
    GITHUB_ID.test(session.ownerId) &&
    isValidGitHubLogin(session.ownerLogin) &&
    Number.isSafeInteger(session.issuedAt) &&
    Number.isSafeInteger(session.expiresAt) &&
    session.issuedAt <= now &&
    session.expiresAt > now &&
    session.revokedAt === null
  );
}

export function buildGitHubAuthorizationUrl({ clientId, redirectUri, state, codeChallenge }) {
  if (typeof clientId !== "string" || !clientId || !isOpaqueToken(state) || !isOpaqueToken(codeChallenge)) {
    throw new TypeError("invalid OAuth authorization parameters");
  }
  const callback = new URL(redirectUri);
  if (callback.protocol !== "https:" || callback.pathname !== "/auth/github/callback" || callback.search || callback.hash) {
    throw new TypeError("invalid OAuth callback URL");
  }
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", callback.href);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", REQUIRED_GITHUB_SCOPE);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("allow_signup", "false");
  return url;
}


export const TURNSTILE_EXPECTED_ACTION = "oauth_start";
export const TURNSTILE_TOKEN_TTL_MS = 5 * 60 * 1000;

const TURNSTILE_SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Verify a browser-issued Turnstile token. Fail closed on network, HTTP, JSON,
 * success, action, or hostname errors. The visitor IP is deliberately not sent
 * to Siteverify; local rate limiting keeps its own HMAC pseudonym boundary.
 */
export async function verifyTurnstileToken({
  secret,
  token,
  expectedHostname,
  expectedAction = TURNSTILE_EXPECTED_ACTION,
  fetcher = fetch
}) {
  if (
    typeof secret !== "string" ||
    secret.length === 0 ||
    secret.length > 512 ||
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048 ||
    !/^[\x21-\x7e]+$/.test(token) ||
    typeof expectedHostname !== "string" ||
    expectedHostname.length === 0 ||
    typeof expectedAction !== "string" ||
    expectedAction.length === 0 ||
    typeof fetcher !== "function"
  ) {
    return { valid: false, reason: "rejected" };
  }

  let response;
  try {
    response = await fetcher(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000)
    });
  } catch {
    return { valid: false, reason: "unavailable" };
  }

  if (!response || !response.ok) {
    return { valid: false, reason: "unavailable" };
  }

  let result;
  try {
    result = await response.json();
  } catch {
    return { valid: false, reason: "unavailable" };
  }

  if (
    !result ||
    result.success !== true ||
    result.hostname !== expectedHostname ||
    result.action !== expectedAction
  ) {
    return { valid: false, reason: "rejected" };
  }

  return { valid: true, reason: null };
}
