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

function stateHashFor(value: string) {
  return Array.from(new TextEncoder().encode(value))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .padEnd(64, "0")
    .slice(0, 64);
}

async function admitState(
  stub: DurableObjectStub<AuthStore>,
  clientIp: string,
  fingerprint: string,
  stateHash: string,
  now: number
) {
  const stateFingerprint = stateHashFor(stateHash);
  return runInDurableObject(stub, (instance) =>
    instance.admitOAuthStartAttempt(
      clientIp,
      fingerprint,
      now + 5 * 60 * 1000,
      stateFingerprint,
      "v".repeat(43),
      now + 10 * 60 * 1000,
      now
    )
  );
}

describe("AuthStore on the Workers Durable Objects runtime", () => {
  it("persists OAuth state across isolate eviction and consumes it once", async () => {
    const stub = newStore();
    const now = Date.now();

    const created = await admitState(stub, "198.51.100.40", "1".repeat(64), "state-hash", now);
    expect(created.allowed).toBe(true);

    await evictDurableObject(stub);

    const consumed = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthState(stateHashFor("state-hash"), now + 1)
    );
    const replay = await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthState(stateHashFor("state-hash"), now + 2)
    );

    expect(consumed).toBe("v".repeat(43));
    expect(replay).toBeNull();
  });

  it("allows only one successful consumer under concurrent OAuth-state replay", async () => {
    const stub = newStore();
    const now = Date.now();

    const created = await admitState(stub, "198.51.100.41", "2".repeat(64), "concurrent-state", now);
    expect(created.allowed).toBe(true);

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        runInDurableObject(stub, (instance) =>
          instance.consumeOAuthState(stateHashFor("concurrent-state"), now + 1)
        )
      )
    );

    expect(results.filter((value) => value === "v".repeat(43))).toHaveLength(1);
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

  it("enforces the per-client OAuth start limit through atomic admission", async () => {
    const stub = newStore();
    const now = Date.now();
    const decisions = [];

    for (let index = 0; index < 11; index += 1) {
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

    expect(decisions.slice(0, 10).every((decision) => decision.allowed)).toBe(true);
    expect(decisions[10]).toMatchObject({
      allowed: false,
      scope: "client",
      reason: "rate-limit"
    });
  });

  it("allows a Turnstile fingerprint to be redeemed again only after its expiry boundary", async () => {
    const stub = newStore();
    const now = Date.now();
    const fingerprint = "b".repeat(64);

    const first = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt("198.51.100.60", fingerprint, now + 1_000, now)
    );
    const replay = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt("198.51.100.61", fingerprint, now + 2_000, now + 999)
    );
    const afterExpiry = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt("198.51.100.60", fingerprint, now + 3_000, now + 1_000)
    );

    expect(first).toMatchObject({ allowed: true, reason: null });
    expect(replay).toMatchObject({ allowed: false, reason: "replay" });
    expect(afterExpiry).toMatchObject({ allowed: true, reason: null });
  });

  it("runs the scheduled Durable Object alarm without losing active rate-limit state", async () => {
    const stub = newStore();
    const now = Date.now();

    const first = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.88",
        "c".repeat(64),
        now + 5 * 60 * 1000,
        now
      )
    );
    expect(first.allowed).toBe(true);

    await expect(runDurableObjectAlarm(stub)).resolves.toBe(true);

    const second = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.88",
        "d".repeat(64),
        now + 5 * 60 * 1000,
        now + 1
      )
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



  it("does not consume Turnstile or rate quota when legacy OAuth states fill capacity", async () => {
    const stub = newStore();
    const now = Date.now();

    await runInDurableObject(stub, (instance) => {
      const storage = (instance as unknown as {
        ctx: {
          storage: {
            sql: {
              exec: (query: string, ...values: (string | number)[]) => unknown
            }
          }
        }
      }).ctx.storage.sql;
      for (let index = 0; index < 50; index += 1) {
        storage.exec(
          "INSERT INTO oauth_states (state_hash, code_verifier, expires_at) VALUES (?, ?, ?)",
          index.toString(16).padStart(64, "0"),
          "v".repeat(43),
          now + 10 * 60 * 1000
        );
      }
    });

    const deniedFingerprint = "f".repeat(64);
    const denied = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.99",
        deniedFingerprint,
        now + 5 * 60 * 1000,
        "e".repeat(64),
        "v".repeat(43),
        now + 10 * 60 * 1000,
        now
      )
    );
    expect(denied).toMatchObject({
      allowed: false,
      reason: "state-capacity",
      scope: "global"
    });

    await runInDurableObject(stub, (instance) =>
      instance.consumeOAuthState("0".repeat(64), now + 1)
    );
    const retried = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.99",
        deniedFingerprint,
        now + 5 * 60 * 1000,
        "e".repeat(64),
        "v".repeat(43),
        now + 10 * 60 * 1000,
        now + 1
      )
    );
    expect(retried).toMatchObject({ allowed: true, reason: null });
  });

  it("enforces the combined OAuth-state admission capacity and expiry", async () => {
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
      reason: "state-capacity",
      scope: "global"
    });

    const recovered = await runInDurableObject(stub, (instance) =>
      instance.admitOAuthStartAttempt(
        "198.51.100.200",
        "e".repeat(64),
        now + 10 * 60 * 1000 + 5 * 60 * 1000 + 1,
        now + 10 * 60 * 1000 + 1
      )
    );
    expect(recovered).toMatchObject({ allowed: true, reason: null, scope: null });
  });

});
