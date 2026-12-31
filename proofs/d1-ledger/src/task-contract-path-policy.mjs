const SHA40 = /^[a-f0-9]{40}$/;
const MAX_PATH_LENGTH = 1024;
const MAX_SEGMENTS = 32;
const MAX_PATTERN_LENGTH = 240;
const MAX_PATTERN_COUNT = 64;
const MAX_SYMLINK_COUNT = 4096;

function fail(code) {
  const error = new TypeError("INVALID_TASK_PATH_POLICY: " + code);
  error.code = code;
  throw error;
}

function isPlainObject(value) {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null);
}

function exactKeys(value, expected, code) {
  if (!isPlainObject(value)) fail(code);
  const keys = Object.keys(value);
  if (keys.length !== expected.length ||
      expected.some((key) => !Object.hasOwn(value, key)) ||
      keys.some((key) => !expected.includes(key))) {
    fail(code);
  }
}

function normalizeRepositoryPath(value, code) {
  if (typeof value !== "string" || value.length === 0 ||
      value.length > MAX_PATH_LENGTH) fail(code);
  if (value.startsWith("/") || value.startsWith("~") ||
      value.includes("\\") || value.includes(":") ||
      /[\u0000-\u001f\u007f]/.test(value)) fail(code);

  const segments = value.split("/");
  if (segments.length > MAX_SEGMENTS) fail(code);
  for (const segment of segments) {
    if (segment.length === 0 || segment.length > 255 ||
        segment === "." || segment === ".." ||
        !/^[A-Za-z0-9._!-]+$/.test(segment)) fail(code);
  }
  return segments.join("/");
}

function parsePattern(pattern) {
  if (typeof pattern !== "string" || pattern.length === 0 ||
      pattern.length > MAX_PATTERN_LENGTH) fail("PATTERN_INVALID");
  if (pattern.startsWith("/") || pattern.startsWith("~") ||
      pattern.includes("\\") || pattern.includes(":") ||
      /[\u0000-\u001f\u007f]/.test(pattern)) fail("PATTERN_INVALID");

  const segments = pattern.split("/");
  if (segments.length > MAX_SEGMENTS) fail("PATTERN_INVALID");
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    if (segment.length === 0 || segment.length > 255 ||
        segment === "." || segment === ".." ||
        !/^[A-Za-z0-9._!*]+$/.test(segment)) fail("PATTERN_INVALID");
    if (segment.includes("**") && segment !== "**") fail("PATTERN_INVALID");
    if (segment === "**" && segments[index - 1] === "**") {
      fail("PATTERN_ADJACENT_GLOBSTAR");
    }
  }
  return segments;
}

function validatePatternList(patterns, { required, code }) {
  if (!Array.isArray(patterns) ||
      (required && patterns.length === 0) ||
      patterns.length > MAX_PATTERN_COUNT) fail(code);

  const seen = new Set();
  return patterns.map((pattern) => {
    const parsed = parsePattern(pattern);
    if (seen.has(pattern)) fail("PATTERN_DUPLICATE");
    seen.add(pattern);
    return { source: pattern, segments: parsed };
  });
}

// Single-star matches characters inside exactly one path segment.
function matchSegment(pattern, value) {
  const memo = new Map();
  function visit(patternIndex, valueIndex) {
    const key = patternIndex + ":" + valueIndex;
    if (memo.has(key)) return memo.get(key);

    let matched;
    if (patternIndex === pattern.length) {
      matched = valueIndex === value.length;
    } else if (pattern[patternIndex] === "*") {
      matched = visit(patternIndex + 1, valueIndex) ||
        (valueIndex < value.length && visit(patternIndex, valueIndex + 1));
    } else {
      matched = valueIndex < value.length &&
        pattern[patternIndex] === value[valueIndex] &&
        visit(patternIndex + 1, valueIndex + 1);
    }
    memo.set(key, matched);
    return matched;
  }
  return visit(0, 0);
}

// A complete ** segment matches zero or more complete path segments.
function matchPattern(patternSegments, pathSegments) {
  const memo = new Map();
  function visit(patternIndex, pathIndex) {
    const key = patternIndex + ":" + pathIndex;
    if (memo.has(key)) return memo.get(key);

    let matched;
    if (patternIndex === patternSegments.length) {
      matched = pathIndex === pathSegments.length;
    } else if (patternSegments[patternIndex] === "**") {
      matched = visit(patternIndex + 1, pathIndex) ||
        (pathIndex < pathSegments.length && visit(patternIndex, pathIndex + 1));
    } else {
      matched = pathIndex < pathSegments.length &&
        matchSegment(patternSegments[patternIndex], pathSegments[pathIndex]) &&
        visit(patternIndex + 1, pathIndex + 1);
    }
    memo.set(key, matched);
    return matched;
  }
  return visit(0, 0);
}

function isSameOrAncestorPath(ancestor, candidate) {
  return candidate === ancestor || candidate.startsWith(ancestor + "/");
}

/**
 * Evaluates one repository-relative path against a bounded Task Contract
 * allow/deny policy. This is a pure policy evaluator, not an authorization
 * boundary. The caller must source symlinkInventory from a complete scan of
 * the exact immutable target tree and independently authenticate that source.
 */
export function evaluateTaskContractPath(input) {
  exactKeys(input, [
    "targetSha",
    "candidatePath",
    "allowedPatterns",
    "deniedPatterns",
    "symlinkInventory"
  ], "INPUT_KEYS_INVALID");

  if (typeof input.targetSha !== "string" || !SHA40.test(input.targetSha)) {
    fail("TARGET_SHA_INVALID");
  }

  const candidatePath = normalizeRepositoryPath(
    input.candidatePath,
    "CANDIDATE_PATH_INVALID"
  );
  const candidateSegments = candidatePath.split("/");
  const allowed = validatePatternList(input.allowedPatterns, {
    required: true,
    code: "ALLOWED_PATTERNS_INVALID"
  });
  const denied = validatePatternList(input.deniedPatterns, {
    required: false,
    code: "DENIED_PATTERNS_INVALID"
  });

  exactKeys(input.symlinkInventory,
    ["targetSha", "complete", "paths"],
    "SYMLINK_INVENTORY_INVALID"
  );
  if (typeof input.symlinkInventory.targetSha !== "string" ||
      !SHA40.test(input.symlinkInventory.targetSha)) {
    fail("SYMLINK_INVENTORY_SHA_INVALID");
  }

  if (input.symlinkInventory.targetSha !== input.targetSha) {
    return Object.freeze({
      decision: "NOT_VERIFIED",
      reason: "SYMLINK_INVENTORY_TARGET_MISMATCH",
      targetSha: input.targetSha,
      candidatePath,
      dispatch: false,
      executionAuthorized: false
    });
  }

  if (typeof input.symlinkInventory.complete !== "boolean") {
    fail("SYMLINK_INVENTORY_COMPLETENESS_INVALID");
  }
  if (!Array.isArray(input.symlinkInventory.paths) ||
      input.symlinkInventory.paths.length > MAX_SYMLINK_COUNT) {
    fail("SYMLINK_INVENTORY_PATHS_INVALID");
  }

  const symlinkPaths = input.symlinkInventory.paths.map((path) =>
    normalizeRepositoryPath(path, "SYMLINK_PATH_INVALID")
  );
  if (new Set(symlinkPaths).size !== symlinkPaths.length) {
    fail("SYMLINK_PATH_DUPLICATE");
  }

  if (input.symlinkInventory.complete !== true) {
    return Object.freeze({
      decision: "NOT_VERIFIED",
      reason: "SYMLINK_INVENTORY_INCOMPLETE",
      targetSha: input.targetSha,
      candidatePath,
      dispatch: false,
      executionAuthorized: false
    });
  }

  const symlinkAncestor = symlinkPaths.find((path) =>
    isSameOrAncestorPath(path, candidatePath)
  );
  if (symlinkAncestor) {
    return Object.freeze({
      decision: "DENY",
      reason: "SYMLINK_COMPONENT",
      targetSha: input.targetSha,
      candidatePath,
      symlinkPath: symlinkAncestor,
      dispatch: false,
      executionAuthorized: false
    });
  }

  const deniedMatches = denied
    .filter((pattern) => matchPattern(pattern.segments, candidateSegments))
    .map((pattern) => pattern.source);
  if (deniedMatches.length > 0) {
    return Object.freeze({
      decision: "DENY",
      reason: "DENY_PATTERN_MATCH",
      targetSha: input.targetSha,
      candidatePath,
      matchedDeniedPatterns: Object.freeze(deniedMatches),
      dispatch: false,
      executionAuthorized: false
    });
  }

  const allowedMatches = allowed
    .filter((pattern) => matchPattern(pattern.segments, candidateSegments))
    .map((pattern) => pattern.source);
  if (allowedMatches.length === 0) {
    return Object.freeze({
      decision: "DENY",
      reason: "NO_ALLOW_MATCH",
      targetSha: input.targetSha,
      candidatePath,
      matchedAllowedPatterns: Object.freeze([]),
      dispatch: false,
      executionAuthorized: false
    });
  }

  return Object.freeze({
    decision: "ALLOW",
    reason: "ALLOW_PATTERN_MATCH",
    targetSha: input.targetSha,
    candidatePath,
    matchedAllowedPatterns: Object.freeze(allowedMatches),
    dispatch: false,
    executionAuthorized: false
  });
}
