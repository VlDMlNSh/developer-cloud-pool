import test from "node:test";
import assert from "node:assert/strict";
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
  isCanonicalGitHubId,
  isAllowedGitHubOwnerId,
  hasExactOAuthScope,
  isValidGitHubLogin,
  isActiveSession,
  buildGitHubAuthorizationUrl
} from "../src/auth-policy.mjs";

const token = "A".repeat(43);

test("opaque auth tokens require canonical base64url shape", () => {
  assert.equal(isOpaqueToken(token), true);
  for (const value of ["", "short", "A".repeat(42), "A".repeat(44), "A".repeat(42) + "=", "A".repeat(42) + "+"]) {
    assert.equal(isOpaqueToken(value), false);
  }
});

test("cookie parser rejects missing, malformed and duplicate cookie names", () => {
  assert.equal(cookieValue(SESSION_COOKIE + "=" + token, SESSION_COOKIE), token);
  assert.equal(cookieValue(SESSION_COOKIE + "=bad", SESSION_COOKIE), null);
  assert.equal(cookieValue(SESSION_COOKIE + "=" + token + "; " + SESSION_COOKIE + "=" + token, SESSION_COOKIE), null);
  assert.equal(cookieValue(null, SESSION_COOKIE), null);
});

test("session cookie is host-only, Secure, HttpOnly and SameSite=Lax", () => {
  const value = makeSecureCookie(SESSION_COOKIE, token, SESSION_TTL_SECONDS);
  assert.match(value, /^__Host-jarvis_session=/);
  assert.match(value, /; Path=\//);
  assert.match(value, /; Max-Age=28800/);
  assert.match(value, /; Secure(?:;|$)/);
  assert.match(value, /; HttpOnly(?:;|$)/);
  assert.match(value, /; SameSite=Lax(?:;|$)/);
  assert.doesNotMatch(value, /; Domain=/i);
  assert.equal(clearSecureCookie(OAUTH_STATE_COOKIE), "__Host-jarvis_oauth_state=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax");
  assert.throws(() => makeSecureCookie("jarvis_session", token, 100), TypeError);
  assert.throws(() => makeSecureCookie(SESSION_COOKIE, "short", 100), TypeError);
  assert.throws(() => makeSecureCookie(SESSION_COOKIE, token, 0), TypeError);
});

test("origin policy accepts only the exact configured HTTPS origin", () => {
  assert.equal(isExactHttpsOrigin("https://pool.example", "https://pool.example"), true);
  for (const rejected of [
    "http://pool.example",
    "https://pool.example.evil",
    "https://pool.example/path",
    "https://user@pool.example",
    "null",
    "https://pool.example:8443"
  ]) {
    assert.equal(isExactHttpsOrigin(rejected, "https://pool.example"), false);
  }
});

test("GitHub owner allowlist uses an exact canonical immutable numeric ID", () => {
  assert.equal(isCanonicalGitHubId(123456789), true);
  assert.equal(isCanonicalGitHubId("123456789"), true);
  assert.equal(isAllowedGitHubOwnerId(123456789, "123456789"), true);
  for (const rejected of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "0123456789", "123456789 ", "123456788"]) {
    assert.equal(isAllowedGitHubOwnerId(rejected, "123456789"), false);
  }
  assert.equal(isAllowedGitHubOwnerId(123456789, "not-an-id"), false);
});

test("OAuth scope must be exactly read:user; broader inherited scopes fail closed", () => {
  assert.equal(hasExactOAuthScope("read:user"), true);
  assert.equal(hasExactOAuthScope("read:user", REQUIRED_GITHUB_SCOPE), true);
  for (const scopes of ["", "repo", "read:user,repo", "read:user user:email", "read:org"]) {
    assert.equal(hasExactOAuthScope(scopes), false);
  }
});

test("GitHub login and persisted session lifetime are validated", () => {
  assert.equal(isValidGitHubLogin("owner-1"), true);
  assert.equal(isValidGitHubLogin("bad login"), false);
  const session = { ownerId: "123456789", ownerLogin: "owner-1", issuedAt: 1000, expiresAt: 2000, revokedAt: null };
  assert.equal(isActiveSession(session, 1500), true);
  assert.equal(isActiveSession({ ...session, expiresAt: 1500 }, 1500), false);
  assert.equal(isActiveSession({ ...session, issuedAt: 1501 }, 1500), false);
  assert.equal(isActiveSession({ ...session, revokedAt: 1499 }, 1500), false);
  assert.equal(isActiveSession({ ...session, ownerId: "0123456789" }, 1500), false);
  assert.equal(isActiveSession(session, Number.NaN), false);
});

test("authorization URL fixes GitHub endpoints, HTTPS callback, state and PKCE S256", () => {
  const url = buildGitHubAuthorizationUrl({
    clientId: "synthetic-client-id",
    redirectUri: "https://pool.example/auth/github/callback",
    state: token,
    codeChallenge: token
  });
  assert.equal(url.origin, "https://github.com");
  assert.equal(url.pathname, "/login/oauth/authorize");
  assert.equal(url.searchParams.get("state"), token);
  assert.equal(url.searchParams.get("code_challenge"), token);
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("scope"), "read:user");
  assert.equal(url.searchParams.get("allow_signup"), "false");
  assert.equal(url.searchParams.get("redirect_uri"), "https://pool.example/auth/github/callback");
  assert.equal(OAUTH_STATE_TTL_SECONDS, 600);
  assert.equal(SESSION_TTL_SECONDS, 28800);
  assert.throws(() => buildGitHubAuthorizationUrl({
    clientId: "client",
    redirectUri: "https://evil.example/callback",
    state: token,
    codeChallenge: token
  }), TypeError);
});
