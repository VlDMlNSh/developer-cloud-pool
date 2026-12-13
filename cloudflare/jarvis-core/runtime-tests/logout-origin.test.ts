import { describe, expect, it } from "vitest";
import { env } from "cloudflare:workers";
import { runInDurableObject } from "cloudflare:test";
import { AuthStore } from "../src/server.ts";

const namespace = env.AUTH_STORE as DurableObjectNamespace<AuthStore>;
const ownerId = "12345";
const origin = "https://jarvis.example.test";

function authStore() {
  return namespace.get(namespace.idFromName("jarvis-owner-auth-v1"));
}

async function tokenHash(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function createSession() {
  const stub = authStore();
  const sessionToken = crypto.randomUUID().replace(/-/g, "").padEnd(43, "x").slice(0, 43);
  const hash = await tokenHash(sessionToken);
  const now = Date.now();
  const created = await runInDurableObject(stub, (instance) =>
    instance.createSession(hash, ownerId, "pool-owner", now, now + 60 * 60 * 1000)
  );
  expect(created).toBe(true);
  return { stub, hash, sessionToken };
}

function logoutRequest(requestOrigin: string, sessionToken: string) {
  return new Request("https://jarvis.example.test/auth/logout", {
    method: "POST",
    headers: {
      Origin: requestOrigin,
      Cookie: `__Host-jarvis_session=${sessionToken}`
    }
  });
}

describe("logout Origin enforcement on the Workers runtime", () => {
  it("rejects cross-origin logout without clearing the cookie or revoking the session", async () => {
    const { stub, hash, sessionToken } = await createSession();

    const response = await (await import("../src/server.ts")).default.fetch(
      logoutRequest("https://attacker.example.test", sessionToken),
      env
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(await runInDurableObject(stub, (instance) => instance.getSession(hash, Date.now())))
      .toMatchObject({ owner_id: ownerId, owner_login: "pool-owner" });
  });

  it("allows same-origin logout to revoke the session and expire its cookie", async () => {
    const { stub, hash, sessionToken } = await createSession();

    const response = await (await import("../src/server.ts")).default.fetch(
      logoutRequest(origin, sessionToken),
      env
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toContain("__Host-jarvis_session=");
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(await runInDurableObject(stub, (instance) => instance.getSession(hash, Date.now())))
      .toBeNull();
  });
});
