import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("all Worker and static asset requests are behind the owner authentication gate", async () => {
  const server = await read("../src/server.ts");
  const wrangler = await read("../wrangler.jsonc");
  assert.match(server, /if \(!config \|\| !env\.AUTH_STORE \|\| !env\.ASSETS\)/);
  assert.match(server, /const session = await currentSession\(request, env\)/);
  assert.match(server, /if \(!session\)/);
  assert.match(server, /return env\.ASSETS\.fetch\(request\)/);
  assert.match(wrangler, /"binding": "ASSETS"/);
  assert.match(wrangler, /"run_worker_first": true/);
});

test("GitHub OAuth callback uses one-use state, PKCE verifier and exact owner identity", async () => {
  const server = await read("../src/server.ts");
  const policy = await read("../src/auth-policy.mjs");
  assert.match(server, /await authStore\(env\)\.consumeOAuthState\(await sha256Hex\(state\), now\)/);
  assert.match(server, /authorizationCodeGrantRequest\(/);
  assert.match(server, /config\.redirectUri,\s*verifier\s*\)/);
  assert.match(server, /await oauth\.calculatePKCECodeChallenge\(verifier\)/);
  assert.match(policy, /code_challenge_method/);
  assert.match(server, /isAllowedGitHubOwnerId\(profile\.id, config\.allowedUserId\)/);
  assert.match(server, /hasExactOAuthScope\(profileResponse\.headers\.get\("X-OAuth-Scopes"\) \?\? ""\)/);
  assert.doesNotMatch(server, /console\.(log|error).*access_token/i);
});

test("session records contain only the owner identity and a one-way session-token hash", async () => {
  const server = await read("../src/server.ts");
  assert.match(server, /await authStore\(env\)\.createSession\([\s\S]*?await sha256Hex\(sessionToken\)/);
  assert.match(server, /token_hash TEXT PRIMARY KEY/);
  assert.match(server, /owner_id TEXT NOT NULL/);
  assert.doesNotMatch(server, /access_token TEXT|github_token TEXT|provider_secret TEXT/i);
});

test("chat routing occurs only after a live server-side session and same-origin check", async () => {
  const server = await read("../src/server.ts");
  const sessionGate = server.indexOf("const session = await currentSession(request, env)");
  const routeCall = server.indexOf("routeAgentRequest(request, env)");
  assert.ok(sessionGate >= 0);
  assert.ok(routeCall > sessionGate);
  assert.match(server, /isExactHttpsOrigin\(request\.headers\.get\("Origin"\) \?\? "", config\.origin\)/);
  assert.match(server, /await authStore\(env\)\.revokeSession\(await sha256Hex\(token\), Date\.now\(\)\)/);
});

test("Worker applies the common security header policy after every handled route", async () => {
  const server = await read("../src/server.ts");
  const headers = await read("../src/security-headers.mjs");
  assert.match(server, /return applySecurityHeaders\(response, env\.PUBLIC_ORIGIN \?\? ""\)/);
  assert.match(server, /INTERNAL_SERVER_ERROR/);
  assert.match(headers, /if \(response\.status === 101\) return response/);
  assert.match(headers, /Content-Security-Policy/);
  assert.match(headers, /Strict-Transport-Security/);
  assert.match(headers, /Permissions-Policy/);
});


test("owner OAuth start requires server-side Turnstile verification before durable admission", async () => {
  const server = await read("../src/server.ts");
  const headers = await read("../src/security-headers.mjs");
  const verification = server.indexOf("await verifyTurnstileToken({");
  const redemption = server.indexOf("consumeTurnstileToken(", verification);
  const rateLimit = server.indexOf("consumeOAuthStartAttempt(", verification);
  assert.ok(verification >= 0);
  assert.ok(redemption > verification);
  assert.ok(rateLimit > redemption);
  assert.ok(server.includes('request.method === "POST"'));
  assert.ok(server.includes('data-action="${TURNSTILE_EXPECTED_ACTION}"'));
  assert.ok(headers.includes("https://challenges.cloudflare.com"));
});


test("isolated browser harness restores the exact public HTTPS origin after local TLS termination", async () => {
  const harness = await read("../e2e/browser-harness.ts");
  assert.match(harness, /url\.pathname\.startsWith\("\/agents\/"\) && url\.protocol === "http:"/);
  assert.match(harness, /configured\.protocol === "https:"/);
  assert.match(harness, /request\.headers\.get\("Origin"\) === configured\.origin/);
  assert.match(harness, /url\.host === configured\.host/);
  assert.match(harness, /request\.headers\.get\("Host"\) === configured\.host/);
  assert.match(harness, /new URL\(url\.pathname \+ url\.search, configured\)/);
  assert.match(harness, /Production Worker code and its strict origin policy remain unchanged/);
});
