import test from "node:test";
import assert from "node:assert/strict";
import { applySecurityHeaders } from "../src/security-headers.mjs";

test("security policy is strict and scopes WebSocket connections to the configured origin", () => {
  const response = new Response("<!doctype html>", {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
  const hardened = applySecurityHeaders(response, "https://jarvis.example");

  const csp = hardened.headers.get("Content-Security-Policy") ?? "";
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self' https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /frame-src https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /style-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /form-action 'self'/);
  assert.match(csp, /connect-src 'self' https:\/\/challenges\.cloudflare\.com wss:\/\/jarvis\.example/);
  assert.doesNotMatch(csp, /https?:\/\/[^ ;]*\*/);
  assert.equal(hardened.headers.get("Strict-Transport-Security"), "max-age=31536000");
  assert.equal(hardened.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(hardened.headers.get("X-Frame-Options"), "DENY");
  assert.equal(hardened.headers.get("Referrer-Policy"), "no-referrer");
  assert.equal(
    hardened.headers.get("Permissions-Policy"),
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  );
});

test("response status, redirect metadata, cookies and body survive hardening", async () => {
  const response = new Response("redirect body", {
    status: 302,
    headers: {
      Location: "https://github.com/login/oauth/authorize",
      "Cache-Control": "no-store",
      "Set-Cookie": "__Host-state=one; Secure; HttpOnly; SameSite=Lax"
    }
  });
  response.headers.append("Set-Cookie", "__Host-session=two; Secure; HttpOnly; SameSite=Lax");

  const hardened = applySecurityHeaders(response, "https://jarvis.example");
  assert.equal(hardened.status, 302);
  assert.equal(hardened.headers.get("Location"), "https://github.com/login/oauth/authorize");
  assert.equal(hardened.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(hardened.headers.getSetCookie(), [
    "__Host-state=one; Secure; HttpOnly; SameSite=Lax",
    "__Host-session=two; Secure; HttpOnly; SameSite=Lax"
  ]);
  assert.equal(await hardened.text(), "redirect body");
});

test("non-HTTPS or malformed origins do not receive HSTS or a guessed WebSocket host", () => {
  for (const origin of ["http://localhost:8787", "not-an-origin", "https://jarvis.example/path"]) {
    const hardened = applySecurityHeaders(new Response("ok"), origin);
    assert.equal(hardened.headers.has("Strict-Transport-Security"), false);
    assert.match(
      hardened.headers.get("Content-Security-Policy") ?? "",
      /connect-src 'self' https:\/\/challenges\.cloudflare\.com(?:;|$)/
    );
  }
});

test("WebSocket upgrade responses are returned unchanged", () => {
  const upgrade = { status: 101, headers: new Headers(), body: null };
  assert.strictEqual(applySecurityHeaders(upgrade, "https://jarvis.example"), upgrade);
});

test("security headers are attached to authentication error responses", async () => {
  const response = new Response(JSON.stringify({ error: "AUTHENTICATION_REQUIRED" }), {
    status: 401,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
  const hardened = applySecurityHeaders(response, "https://jarvis.example");
  assert.equal(hardened.status, 401);
  assert.equal(hardened.headers.get("Content-Security-Policy")?.includes("frame-ancestors 'none'"), true);
  assert.equal(hardened.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(hardened.headers.get("Strict-Transport-Security"), "max-age=31536000");
  assert.deepEqual(await hardened.json(), { error: "AUTHENTICATION_REQUIRED" });
});
