import { describe, expect, it } from "vitest";
import { evaluateTaskContractPath } from "../src/task-contract-path-policy.mjs";

const TARGET_SHA = "a".repeat(40);

function evaluate(overrides = {}) {
  return evaluateTaskContractPath({
    targetSha: TARGET_SHA,
    candidatePath: "proofs/d1-ledger/src/task-contract.mjs",
    allowedPatterns: ["proofs/**"],
    deniedPatterns: [],
    symlinkInventory: {
      targetSha: TARGET_SHA,
      complete: true,
      paths: []
    },
    ...overrides
  });
}

describe("Task Contract repository path policy v1", () => {
  it("allows a canonical repository-relative path matching an allow pattern", () => {
    expect(evaluate()).toMatchObject({
      decision: "ALLOW",
      reason: "ALLOW_PATTERN_MATCH",
      candidatePath: "proofs/d1-ledger/src/task-contract.mjs",
      dispatch: false,
      executionAuthorized: false
    });
  });

  it("supports the existing contract patterns with single-star and globstar segments", () => {
    expect(evaluate({
      candidatePath: "apps/api/.github/workflows/build.yml",
      allowedPatterns: ["**/.github/workflows/**"],
      deniedPatterns: []
    }).decision).toBe("ALLOW");

    expect(evaluate({
      candidatePath: "apps/service/.env.production",
      allowedPatterns: ["**/.env*"],
      deniedPatterns: []
    }).decision).toBe("ALLOW");

    expect(evaluate({
      candidatePath: "proofs/d1-ledger/src/worker.mjs",
      allowedPatterns: ["proofs/*/src/*.mjs"],
      deniedPatterns: []
    }).decision).toBe("ALLOW");
  });

  it("treats globstar as zero or more complete path segments", () => {
    expect(evaluate({
      candidatePath: "proofs",
      allowedPatterns: ["proofs/**"],
      deniedPatterns: []
    }).decision).toBe("ALLOW");

    expect(evaluate({
      candidatePath: "proofs/d1-ledger/src/file.mjs",
      allowedPatterns: ["proofs/**/file.mjs"],
      deniedPatterns: []
    }).decision).toBe("ALLOW");
  });

  it("requires at least one allow-pattern match", () => {
    expect(evaluate({
      candidatePath: "docs/private/design.md",
      allowedPatterns: ["proofs/**"],
      deniedPatterns: []
    })).toMatchObject({
      decision: "DENY",
      reason: "NO_ALLOW_MATCH",
      dispatch: false,
      executionAuthorized: false
    });
  });

  it("makes denied matches override a broader allow match", () => {
    expect(evaluate({
      candidatePath: "proofs/private/keys/example.txt",
      allowedPatterns: ["proofs/**"],
      deniedPatterns: ["proofs/private/**"]
    })).toMatchObject({
      decision: "DENY",
      reason: "DENY_PATTERN_MATCH",
      matchedDeniedPatterns: ["proofs/private/**"],
      dispatch: false,
      executionAuthorized: false
    });
  });

  it("applies deny-overrides to overlapping wildcard patterns", () => {
    expect(evaluate({
      candidatePath: "proofs/d1-ledger/secrets/token.txt",
      allowedPatterns: ["proofs/**"],
      deniedPatterns: ["proofs/*/secrets/**"]
    })).toMatchObject({
      decision: "DENY",
      reason: "DENY_PATTERN_MATCH"
    });
  });

  it("uses case-sensitive matching", () => {
    expect(evaluate({
      candidatePath: "proofs/d1-ledger/file.mjs",
      allowedPatterns: ["Proofs/**"],
      deniedPatterns: []
    }).reason).toBe("NO_ALLOW_MATCH");
  });

  it("allows an empty denied-pattern list but rejects an empty allow list", () => {
    expect(evaluate({ deniedPatterns: [] }).decision).toBe("ALLOW");
    expect(() => evaluate({ allowedPatterns: [] }))
      .toThrow("ALLOWED_PATTERNS_INVALID");
  });

  it.each([
    "/etc/passwd",
    "../secrets/token",
    "proofs/../secrets",
    "proofs//file.mjs",
    "proofs/./file.mjs",
    "proofs/file.mjs/",
    "proofs\\secrets/token",
    "C:/temp/file",
    "proofs/na\u0000me"
  ])("rejects non-canonical or unsafe candidate paths: %s", (candidatePath) => {
    expect(() => evaluate({ candidatePath })).toThrow("CANDIDATE_PATH_INVALID");
  });

  it.each([
    "/absolute/**",
    "proofs//**",
    "proofs/../secrets/**",
    "proofs/./src/**",
    "proofs\\private/**",
    "proofs/**foo/bar",
    "proofs/foo**bar",
    "proofs/**/**",
    "proofs/file?.mjs",
    "proofs/[ab].mjs",
    "proofs/{src,test}/**"
  ])("rejects unsupported or ambiguous patterns: %s", (pattern) => {
    expect(() => evaluate({ allowedPatterns: [pattern] })).toThrow();
  });

  it("rejects duplicate allow/deny patterns", () => {
    expect(() => evaluate({ allowedPatterns: ["proofs/**", "proofs/**"] }))
      .toThrow("PATTERN_DUPLICATE");
    expect(() => evaluate({ deniedPatterns: ["proofs/private/**", "proofs/private/**"] }))
      .toThrow("PATTERN_DUPLICATE");
  });

  it("denies a candidate that is itself a symlink", () => {
    expect(evaluate({
      candidatePath: "proofs/d1-ledger/link",
      symlinkInventory: {
        targetSha: TARGET_SHA,
        complete: true,
        paths: ["proofs/d1-ledger/link"]
      }
    })).toMatchObject({
      decision: "DENY",
      reason: "SYMLINK_COMPONENT",
      symlinkPath: "proofs/d1-ledger/link"
    });
  });

  it("denies a candidate beneath a symlink ancestor to prevent path escape", () => {
    expect(evaluate({
      candidatePath: "proofs/d1-ledger/link/outside/file.txt",
      symlinkInventory: {
        targetSha: TARGET_SHA,
        complete: true,
        paths: ["proofs/d1-ledger/link"]
      }
    })).toMatchObject({
      decision: "DENY",
      reason: "SYMLINK_COMPONENT",
      symlinkPath: "proofs/d1-ledger/link"
    });
  });

  it("returns NOT_VERIFIED when symlink inventory does not match the target SHA", () => {
    expect(evaluate({
      symlinkInventory: {
        targetSha: "b".repeat(40),
        complete: true,
        paths: []
      }
    })).toMatchObject({
      decision: "NOT_VERIFIED",
      reason: "SYMLINK_INVENTORY_TARGET_MISMATCH",
      executionAuthorized: false
    });
  });

  it("returns NOT_VERIFIED when the symlink inventory is incomplete", () => {
    expect(evaluate({
      symlinkInventory: {
        targetSha: TARGET_SHA,
        complete: false,
        paths: []
      }
    })).toMatchObject({
      decision: "NOT_VERIFIED",
      reason: "SYMLINK_INVENTORY_INCOMPLETE",
      executionAuthorized: false
    });
  });

  it("rejects malformed or duplicate symlink inventory paths", () => {
    expect(() => evaluate({
      symlinkInventory: {
        targetSha: TARGET_SHA,
        complete: true,
        paths: ["proofs/../link"]
      }
    })).toThrow("SYMLINK_PATH_INVALID");

    expect(() => evaluate({
      symlinkInventory: {
        targetSha: TARGET_SHA,
        complete: true,
        paths: ["proofs/link", "proofs/link"]
      }
    })).toThrow("SYMLINK_PATH_DUPLICATE");
  });

  it("does not mutate policy inputs", () => {
    const input = {
      targetSha: TARGET_SHA,
      candidatePath: "proofs/d1-ledger/src/file.mjs",
      allowedPatterns: ["proofs/**"],
      deniedPatterns: ["proofs/private/**"],
      symlinkInventory: { targetSha: TARGET_SHA, complete: true, paths: [] }
    };
    const before = structuredClone(input);
    evaluateTaskContractPath(input);
    expect(input).toEqual(before);
  });

  it("rejects invalid target SHA and mismatched input object keys", () => {
    expect(() => evaluate({ targetSha: "not-a-sha" })).toThrow("TARGET_SHA_INVALID");
    expect(() => evaluate({ extraAuthority: true })).toThrow("INPUT_KEYS_INVALID");
  });
});
