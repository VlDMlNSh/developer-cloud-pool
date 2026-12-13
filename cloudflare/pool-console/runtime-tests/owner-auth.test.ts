import { describe, expect, it } from "vitest";
import worker from "../src/worker.mjs";

describe("owner logout CSRF boundary", () => {
  it("rejects cross-origin logout without emitting a session-cookie mutation", async () => {
    const response = await worker.fetch(new Request("https://pool-console.test/auth/logout", {
      method: "POST",
      headers: {
        Origin: "https://attacker.example",
        Cookie: "__Host-pool_console_session=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
      }
    }), { PUBLIC_ORIGIN: "https://pool-console.test" });

    expect(response.status).toBe(403);
    expect(response.headers.has("Set-Cookie")).toBe(false);
  });
  it("rejects logout when Origin is missing and emits no session-cookie mutation", async () => {
    const response = await worker.fetch(new Request("https://pool-console.test/auth/logout", {
      method: "POST",
      headers: {
        Cookie: "__Host-pool_console_session=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
      }
    }), { PUBLIC_ORIGIN: "https://pool-console.test" });

    expect(response.status).toBe(403);
    expect(response.headers.has("Set-Cookie")).toBe(false);
  });
});
