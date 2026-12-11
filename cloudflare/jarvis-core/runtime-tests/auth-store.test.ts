import { describe, expect, it } from "vitest";
import { env } from "cloudflare:workers";
import {
  evictDurableObject,
  runDurableObjectAlarm,
  runInDurableObject
} from "cloudflare:test";
import { AuthStore } from "../src/server.ts";
import { OAUTH_START_WINDOW_MS } from "../src/auth-policy.mjs";

const namespace = env.AUTH_STORE as DurableObjectNamespace<AuthStore>;

function newStore() {
  const stub = namespace.get(namespace.idFromName(crypto.randomUUID()));
  return stub;
}

describe("AuthStore on the Workers Durable Objects runtime", () => {
  it("persists OAuth state across isolate eviction and consumes it once", async () => {
    const stub = newStore();
    const now = Date.now();

    const created = await runInDurableObject(stub, (instance) =>
      instance.createOAuthState("state-hash", "pkce-verifier", now + 600_000, now)
    );
    expect(created).toBe(true);

    await evictDurableObject(stub);

    const consumed = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthState("state-hash", now + 1)
    );
    const replay = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthState("state-hash", now + 2)
    );

    expect(consumed).toBe("pkce-verifier");
    expect(replay).toBeNull();
  });

  it("allows only one successful consumer under concurrent OAuth-state replay", async () => {
    const stub = newStore();
    const now = Date.now();

    await runInDurableObject(stub, (instance) =>
      instance.createOAuthState("concurrent-state", "single-use-verifier", now + 600_000, now)
    );

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        runInDurableObject(stub, (instance) =>
          instance.consumeOAuthState("concurrent-state", now + 1)
        )
      )
    );

    expect(results.filter((value) => value === "single-use-verifier")).toHaveLength(1);
    expect(results.filter((value) => value === null)).toHaveLength(7);
  });

  it("enforces session capacity and supports lookup, revocation and expiry", async () => {
    const stub = newStore();
    const now = Date.now();

    const results = await runInDurableObject(stub, (instance) => {
      const created = Array.from({ length: 10 }, (_, index) =>
        instance.createSession(`token-${index}`, "12345", "jarvis-owner", now, now + 60_000)
      );
      const overflow = instance.createSession("token-overflow", "12345", "jarvis-owner", now, now + 60_000);
      const active = instance.getSession("token-0", now + 1);
      instance.revokeSession("token-0", now + 2);
      const revoked = instance.getSession("token-0", now + 3);
      const expired = instance.getSession("token-1", now + 60_000);
      return { created, overflow, active, revoked, expired };
    });

    expect(results.created.every(Boolean)).toBe(true);
    expect(results.overflow).toBe(false);
    expect(results.active?.owner_id).toBe("12345");
    expect(results.revoked).toBeNull();
    expect(results.expired).toBeNull();
  });

  it("enforces the per-client OAuth start limit using persisted DO state", async () => {
    const stub = newStore();

    const decisions = [];
    for (let index = 0; index < 11; index += 1) {
      decisions.push(
        await runInDurableObject(stub, (instance) =>
          instance.consumeOAuthStartAttempt("198.51.100.77")
        )
      );
    }

    expect(decisions.slice(0, 10).every((decision) => decision.allowed)).toBe(true);
    expect(decisions[10]).toMatchObject({
      allowed: false,
      scope: "client"
    });
  });

  it("enforces the global OAuth start limit across distinct clients and recovers after expiry", async () => {
    const stub = newStore();
    const now = Date.now();
    const allowed = [];

    for (let client = 1; client <= 5; client += 1) {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        allowed.push(
          await runInDurableObject(stub, (instance) =>
            instance.consumeOAuthStartAttempt(`198.51.100.${client}`, now)
          )
        );
      }
    }

    expect(allowed).toHaveLength(50);
    expect(allowed.every((decision) => decision.allowed)).toBe(true);

    const ownerDenied = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthStartAttempt("198.51.100.200", now)
    );
    expect(ownerDenied).toMatchObject({ allowed: false, scope: "global" });

    const recovered = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthStartAttempt("198.51.100.200", now + OAUTH_START_WINDOW_MS + 1)
    );
    expect(recovered).toMatchObject({ allowed: true, scope: null });
  });

  it("allows a Turnstile fingerprint to be redeemed again only after its expiry boundary", async () => {
    const stub = newStore();
    const now = Date.now();
    const fingerprint = "b".repeat(64);

    const first = await runInDurableObject(stub, (instance) =>
      instance.consumeTurnstileToken(fingerprint, now + 1_000, now)
    );
    const replay = await runInDurableObject(stub, (instance) =>
      instance.consumeTurnstileToken(fingerprint, now + 2_000, now + 999)
    );
    const afterExpiry = await runInDurableObject(stub, (instance) =>
      instance.consumeTurnstileToken(fingerprint, now + 3_000, now + 1_000)
    );

    expect(first).toMatchObject({ accepted: true, reason: null });
    expect(replay).toMatchObject({ accepted: false, reason: "replay" });
    expect(afterExpiry).toMatchObject({ accepted: true, reason: null });
  });

  it("rejects replay-ledger overflow and reclaims bounded capacity after expiry", async () => {
    const stub = newStore();
    const now = Date.now();

    const inserted = await Promise.all(
      Array.from({ length: 50 }, (_, index) =>
        runInDurableObject(stub, (instance) =>
          instance.consumeTurnstileToken(index.toString(16).padStart(64, "0"), now + 5_000, now)
        )
      )
    );
    const overflow = await runInDurableObject(stub, (instance) =>
      instance.consumeTurnstileToken("f".repeat(64), now + 10_000, now)
    );
    const recovered = await runInDurableObject(stub, (instance) =>
      instance.consumeTurnstileToken("f".repeat(64), now + 10_000, now + 5_000)
    );

    expect(inserted.every((result) => result.accepted)).toBe(true);
    expect(overflow).toMatchObject({ accepted: false, reason: "capacity" });
    expect(overflow.retryAfterSeconds).toBe(5);
    expect(recovered).toMatchObject({ accepted: true, reason: null });
  });

  it("atomically consumes a Turnstile token fingerprint only once under concurrent replay", async () => {
    const stub = newStore();
    const now = Date.now();

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        runInDurableObject(stub, (instance) =>
          instance.consumeTurnstileToken("a".repeat(64), now + 300_000, now)
        )
      )
    );

    expect(results.filter((result) => result.accepted)).toHaveLength(1);
    expect(results.filter((result) => result.reason === "replay")).toHaveLength(7);
  });

  it("runs the scheduled Durable Object alarm without losing active rate-limit state", async () => {
    const stub = newStore();

    const first = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthStartAttempt("198.51.100.88")
    );
    expect(first.allowed).toBe(true);

    await expect(runDurableObjectAlarm(stub)).resolves.toBe(true);

    const second = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthStartAttempt("198.51.100.88")
    );
    expect(second.allowed).toBe(true);
  });

  it("does not let per-client denied challenges consume replay-ledger capacity", async () => {
    const stub = newStore();
    const now = Date.now();
    const decisions = [];

    for (let index = 0; index < 50; index += 1) {
      const fingerprint = index.toString(16).padStart(64, "0");
      decisions.push(
        await runInDurableObject(stub, (instance) =>
          instance.admitOAuthStartAttempt(
            "198.51.100.77",
            fingerprint,
            now + 5 * 60 * 1000,
            now
          )
        )
      );
    }

    expect(decisions.filter((decision) => decision.allowed)).toHaveLength(10);
    expect(decisions.slice(10).every((decision) =>
      decision.reason === "rate-limit" && decision.scope === "client"
    )).toBe(true);

    const owner = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.200",
        "f".repeat(64),
        now + 5 * 60 * 1000,
        now
      )
    );
    expect(owner).toMatchObject({ allowed: true, reason: null, scope: null });
  });

  it("atomically admits one concurrent challenge and rejects its replays without extra quota", async () => {
    const stub = newStore();
    const now = Date.now();

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        runInDurableObject(stub, (instance) =>
          instance.admitOAuthStartAttempt(
            "198.51.100.31",
            "a".repeat(64),
            now + 5 * 60 * 1000,
            now
          )
        )
      )
    );

    expect(results.filter((result) => result.allowed)).toHaveLength(1);
    expect(results.filter((result) => result.reason === "replay")).toHaveLength(7);
  });

  it("persists atomic OAuth admission across Durable Object isolate eviction", async () => {
    const stub = newStore();
    const now = Date.now();
    const fingerprint = "b".repeat(64);

    const first = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.32",
        fingerprint,
        now + 5 * 60 * 1000,
        now
      )
    );
    await evictDurableObject(stub);
    const replay = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.33",
        fingerprint,
        now + 5 * 60 * 1000,
        now + 1
      )
    );

    expect(first).toMatchObject({ allowed: true });
    expect(replay).toMatchObject({ allowed: false, reason: "replay" });
  });


  it("enforces global capacity and expiry through combined OAuth admission", async () => {
    const stub = newStore();
    const now = Date.now();
    const admitted = [];

    for (let client = 1; client <= 5; client += 1) {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const fingerprint = (client * 100 + attempt).toString(16).padStart(64, "0");
        admitted.push(
          await runInDurableObject(stub, (instance) =>
            instance.admitOAuthStartAttempt(
              `198.51.100.${client}`,
              fingerprint,
              now + 5 * 60 * 1000,
              now
            )
          )
        );
      }
    }

    expect(admitted).toHaveLength(50);
    expect(admitted.every((decision) => decision.allowed)).toBe(true);

    const blocked = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.200",
        "f".repeat(64),
        now + 5 * 60 * 1000,
        now
      )
    );
    expect(blocked).toMatchObject({
      allowed: false,
      reason: "rate-limit",
      scope: "global"
    });

    const recovered = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.200",
        "e".repeat(64),
        now + OAUTH_START_WINDOW_MS + 5 * 60 * 1000 + 1,
        now + OAUTH_START_WINDOW_MS + 1
      )
    );
    expect(recovered).toMatchObject({ allowed: true, reason: null, scope: null });
  });

});
