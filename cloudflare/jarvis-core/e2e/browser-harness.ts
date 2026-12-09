import worker, { AuthStore, ChatAgent } from "../src/server.ts";

export { AuthStore, ChatAgent };

interface BrowserHarnessEnv extends Env {
  AUTH_STORE: DurableObjectNamespace<AuthStore>;
  E2E_HARNESS_KEY?: string;
  GITHUB_ALLOWED_USER_ID?: string;
  PUBLIC_ORIGIN?: string;
  GITHUB_OAUTH_CLIENT_ID?: string;
  GITHUB_OAUTH_CLIENT_SECRET?: string;
}

function constantTimeEqual(actual: string, expected: string): boolean {
  if (expected.length !== 64 || actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

function randomOpaqueToken(): string {
  // Match the production OPAQUE_TOKEN contract: 32 random bytes encoded as 43 base64url chars.
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Test-only Worker entrypoint for the isolated GitHub Actions browser harness.
 * This file is never selected by the production Wrangler config or deployed.
 * The seed endpoint exists only in this alternate local entrypoint.
 */
export default {
  async fetch(request: Request, env: BrowserHarnessEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/__e2e/seed-session") {
      if (
        request.method !== "POST" ||
        url.hostname !== "127.0.0.1" ||
        request.headers.get("Host") !== "127.0.0.1:4173" ||
        !constantTimeEqual(
          request.headers.get("X-Pass252-Seed") ?? "",
          env.E2E_HARNESS_KEY ?? ""
        )
      ) {
        return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
      }

      const ownerId = env.GITHUB_ALLOWED_USER_ID ?? "";
      if (!/^[1-9][0-9]{0,19}$/.test(ownerId)) {
        return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
      }

      const token = randomOpaqueToken();
      const now = Date.now();
      const sessionStore = env.AUTH_STORE.get(
        env.AUTH_STORE.idFromName("jarvis-owner-auth-v1")
      );
      const created = await sessionStore.createSession(
        await sha256Hex(token),
        ownerId,
        "pass252-synthetic-owner",
        now,
        now + 10 * 60 * 1000
      );
      if (!created) {
        return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
      }

      return new Response(null, {
        status: 204,
        headers: {
          "Cache-Control": "no-store",
          "Pragma": "no-cache",
          "Set-Cookie": `__Host-jarvis_session=${token}; Max-Age=600; Path=/; Secure; HttpOnly; SameSite=Lax`
        }
      });
    }

    if (url.pathname === "/__e2e/session-check") {
      if (
        request.method !== "POST" ||
        url.hostname !== "127.0.0.1" ||
        request.headers.get("Host") !== "127.0.0.1:4173" ||
        !constantTimeEqual(
          request.headers.get("X-Pass252-Seed") ?? "",
          env.E2E_HARNESS_KEY ?? ""
        )
      ) {
        return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
      }

      const headers = new Headers();
      const cookie = request.headers.get("Cookie");
      if (cookie) headers.set("Cookie", cookie);
      const page = await worker.fetch(
        new Request(new URL("/", url), { headers }),
        env as Parameters<typeof worker.fetch>[1]
      );
      const html = await page.text();
      const authenticated = page.status === 200 && html.includes('id="root"');
      return new Response(null, {
        status: authenticated ? 204 : 401,
        headers: { "Cache-Control": "no-store" }
      });
    }

    // The local HTTPS Vite proxy terminates TLS before forwarding to the
    // test-only Worker. Cloudflare's local simulator can therefore expose an
    // internal http:// request URL even though the browser connection is HTTPS.
    // Reconstruct the public URL only for this isolated E2E entrypoint, and only
    // when Origin, Host, and URL host all exactly match the configured HTTPS origin.
    // Production Worker code and its strict origin policy remain unchanged.
    let workerRequest = request;
    if (url.pathname.startsWith("/agents/") && url.protocol === "http:") {
      const configuredOrigin = env.PUBLIC_ORIGIN ?? "";
      try {
        const configured = new URL(configuredOrigin);
        if (
          configured.protocol === "https:" &&
          configured.origin === configuredOrigin &&
          request.headers.get("Origin") === configured.origin &&
          url.host === configured.host &&
          request.headers.get("Host") === configured.host
        ) {
          workerRequest = new Request(
            new URL(url.pathname + url.search, configured),
            request
          );
        }
      } catch {
        // Invalid test configuration must fail closed using the original request.
      }
    }
    const response = await worker.fetch(
      workerRequest,
      env as Parameters<typeof worker.fetch>[1]
    );
    if (url.pathname.startsWith("/agents/")) {
      let errorCode = "";
      if (response.status >= 400) {
        try {
          const body = await response.clone().json() as { error?: unknown };
          if (typeof body.error === "string") errorCode = body.error;
        } catch {
          // Do not log arbitrary response bodies from the agent runtime.
        }
      }
      console.log("PASS252_AGENT_HTTP " + JSON.stringify({
        method: request.method,
        path: url.pathname,
        protocol: url.protocol,
        requestOriginMatchesConfigured: request.headers.get("Origin") === (env.PUBLIC_ORIGIN ?? ""),
        publicOriginPresent: Boolean(env.PUBLIC_ORIGIN),
        oauthClientIdPresent: Boolean(env.GITHUB_OAUTH_CLIENT_ID),
        oauthClientSecretPresent: Boolean(env.GITHUB_OAUTH_CLIENT_SECRET),
        allowedOwnerIdValid: /^[1-9][0-9]{0,19}$/.test(env.GITHUB_ALLOWED_USER_ID ?? ""),
        authStoreBound: Boolean(env.AUTH_STORE),
        assetsBound: Boolean(env.ASSETS),
        originHeaderPresent: request.headers.has("Origin"),
        secFetchSite: request.headers.get("Sec-Fetch-Site") ?? "absent",
        status: response.status,
        errorCode
      }));
    }
    return response;
  }
};
