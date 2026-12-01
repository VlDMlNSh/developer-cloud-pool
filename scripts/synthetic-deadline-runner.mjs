import { spawn } from "node:child_process";

const DEFAULT_MAX_OUTPUT_BYTES = 4 * 1024;
const DEFAULT_KILL_GRACE_MS = 100;
const MAX_KILL_GRACE_MS = 1000;
const MAX_ARGV_ITEMS = 64;
const MAX_ARGV_BYTES = 16 * 1024;

function failure(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function readClock(trustedNow) {
  let value;
  try { value = trustedNow(); }
  catch { throw failure("TRUSTED_CLOCK_UNAVAILABLE"); }
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw failure("TRUSTED_CLOCK_INVALID");
  }
  return value;
}

function validateArgs(args) {
  if (!Array.isArray(args) || args.length === 0 || args.length > MAX_ARGV_ITEMS ||
      args.some((item) => typeof item !== "string" || item.length === 0 || item.includes("\0"))) {
    throw failure("CHILD_ARGUMENTS_INVALID");
  }
  const bytes = args.reduce((total, item) => total + Buffer.byteLength(item, "utf8"), 0);
  if (bytes > MAX_ARGV_BYTES) throw failure("CHILD_ARGUMENTS_TOO_LARGE");
}

function validateDeadline(deadlineAt) {
  if (typeof deadlineAt !== "string" || deadlineAt.length > 32) {
    throw failure("EXECUTION_DEADLINE_INVALID");
  }
  const parsed = Date.parse(deadlineAt);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString() !== deadlineAt) {
    throw failure("EXECUTION_DEADLINE_INVALID");
  }
  return parsed;
}

/**
 * Synthetic-only child process harness.
 *
 * Samples an injected trusted clock before and immediately after spawn.
 * Expired work is rejected before spawn; time spent creating the process is
 * deducted; the remaining absolute deadline bounds the process lifetime.
 * Timeout terminates the detached process group with TERM then KILL.
 *
 * This is a contract-test harness, NOT a production sandbox or executor:
 * it does not authenticate tasks, acquire/renew a lease, enforce fencing,
 * isolate the kernel/network/filesystem, or authorize dispatch. Never pass
 * untrusted task commands or credentials to this helper.
 */
export function runSyntheticChildUntilDeadline(
  args,
  deadlineAt,
  {
    trustedNow,
    maxOutputBytes = DEFAULT_MAX_OUTPUT_BYTES,
    killGraceMs = DEFAULT_KILL_GRACE_MS
  } = {}
) {
  validateArgs(args);
  const deadlineMs = validateDeadline(deadlineAt);
  if (typeof trustedNow !== "function") throw failure("TRUSTED_CLOCK_REQUIRED");
  if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1 ||
      maxOutputBytes > 64 * 1024) throw failure("OUTPUT_LIMIT_INVALID");
  if (!Number.isSafeInteger(killGraceMs) || killGraceMs < 10 ||
      killGraceMs > MAX_KILL_GRACE_MS) throw failure("KILL_GRACE_INVALID");
  if (process.platform === "win32") throw failure("PROCESS_GROUP_UNSUPPORTED");

  const beforeSpawnMs = readClock(trustedNow);
  const beforeSpawnRemainingMs = deadlineMs - beforeSpawnMs;
  if (beforeSpawnRemainingMs <= 0) throw failure("EXECUTION_DEADLINE_EXPIRED_BEFORE_START");

  const child = spawn(args[0], args.slice(1), {
    detached: true,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
    env: { PATH: process.env.PATH || "" }
  });

  return new Promise((resolve, reject) => {
    const stdout = [];
    const stderr = [];
    let outputBytes = 0;
    let closeSeen = false;
    let terminationStarted = false;
    let killSent = false;
    let settled = false;
    let failureReason = null;
    let exitCode = null;
    let timeoutHandle;
    let killHandle;

    const signalGroup = (signal) => {
      if (!child.pid) return;
      try {
        process.kill(-child.pid, signal);
      } catch (error) {
        if (error.code !== "ESRCH") {
          failureReason = failureReason || failure("CHILD_PROCESS_GROUP_SIGNAL_FAILED");
        }
      }
    };

    const finish = () => {
      if (settled || !closeSeen || (terminationStarted && !killSent)) return;
      settled = true;
      clearTimeout(timeoutHandle);
      clearTimeout(killHandle);
      if (failureReason) {
        reject(failureReason);
        return;
      }
      if (exitCode !== 0) {
        reject(failure("CHILD_EXIT_NONZERO"));
        return;
      }
      resolve(Object.freeze({
        status: "SUCCEEDED",
        exitCode,
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
        deadlineAt,
        timeoutBudgetMs
      }));
    };

    const terminateGroup = (reason) => {
      if (terminationStarted) return;
      terminationStarted = true;
      failureReason = reason;
      clearTimeout(timeoutHandle);
      signalGroup("SIGTERM");
      killHandle = setTimeout(() => {
        signalGroup("SIGKILL");
        killSent = true;
        finish();
      }, killGraceMs);
    };

    const collect = (target, chunk) => {
      if (failureReason) return;
      outputBytes += chunk.length;
      if (outputBytes > maxOutputBytes) {
        terminateGroup(failure("CHILD_OUTPUT_TOO_LARGE"));
        return;
      }
      target.push(chunk);
    };

    child.stdout.on("data", (chunk) => collect(stdout, chunk));
    child.stderr.on("data", (chunk) => collect(stderr, chunk));
    child.once("error", () => {
      if (!failureReason) failureReason = failure("CHILD_EXECUTION_ERROR");
      closeSeen = true;
      killSent = true;
      finish();
    });
    child.once("close", (code) => {
      closeSeen = true;
      exitCode = code;
      if (!terminationStarted && code !== 0) {
        failureReason = failure("CHILD_EXIT_NONZERO");
      }
      if (!terminationStarted) killSent = true;
      finish();
    });

    let afterSpawnMs;
    try {
      afterSpawnMs = readClock(trustedNow);
    } catch (error) {
      terminateGroup(error);
      return;
    }
    const timeoutBudgetMs = deadlineMs - afterSpawnMs;
    if (timeoutBudgetMs <= 0) {
      terminateGroup(failure("EXECUTION_DEADLINE_EXPIRED_DURING_START"));
      return;
    }
    timeoutHandle = setTimeout(
      () => terminateGroup(failure("EXECUTION_DEADLINE_EXCEEDED")),
      timeoutBudgetMs
    );
  });
}
