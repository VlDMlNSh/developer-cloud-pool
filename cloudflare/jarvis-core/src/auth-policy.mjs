export const OAUTH_STATE_COOKIE = "__Host-jarvis_oauth_state";
export const SESSION_COOKIE = "__Host-jarvis_session";
export const OAUTH_STATE_TTL_SECONDS = 600;
export const SESSION_TTL_SECONDS = 28_800;
export const REQUIRED_GITHUB_SCOPE = "read:user";

const OPAQUE_TOKEN = /^[A-Za-z0-9_-]{43}$/;
const GITHUB_ID = /^[1-9][0-9]{0,19}$/;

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
