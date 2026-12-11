import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

function runUnshare(args) {
  try {
    execFileSync("unshare", args, { encoding: "utf8", stdio: "pipe", timeout: 5000 });
    return { available: true, detail: "probe succeeded" };
  } catch (error) {
    const detail = String(error.stderr || error.message || "probe failed")
      .trim()
      .split(/\r?\n/)[0]
      .slice(0, 240);
    return { available: false, detail, exitCode: Number.isInteger(error.status) ? error.status : null };
  }
}

export function parseSeccompStatus(statusText) {
  const mode = statusText.match(/^Seccomp:\s*(\d+)\s*$/m);
  const filters = statusText.match(/^Seccomp_filters:\s*(\d+)\s*$/m);
  return {
    mode: mode ? Number(mode[1]) : null,
    filters: filters ? Number(filters[1]) : null
  };
}

export function collectSandboxCapabilities({ readFile = fs.readFileSync, exists = fs.existsSync, probe = runUnshare } = {}) {
  let statusText = "";
  try { statusText = readFile("/proc/self/status", "utf8"); } catch {}
  let cgroupControllers = null;
  try { cgroupControllers = readFile("/sys/fs/cgroup/cgroup.controllers", "utf8").trim().split(/\s+/).filter(Boolean); } catch {}
  const seccomp = parseSeccompStatus(statusText);
  return {
    schemaVersion: 1,
    platform: process.platform,
    architecture: process.arch,
    userNamespace: probe(["--user", "--map-root-user", "true"]),
    mountAndPidNamespaces: probe(["--user", "--map-root-user", "--mount", "--pid", "--fork", "true"]),
    networkNamespace: probe(["--user", "--map-root-user", "--net", "true"]),
    bubblewrapPresent: exists("/usr/bin/bwrap") || exists("/bin/bwrap"),
    cgroupV2: Array.isArray(cgroupControllers),
    cgroupControllers,
    seccomp,
    egressDenyTest: "NOT_RUN: capability probe only; no sandbox network test performed",
    untrustedCodeExecuted: false,
    secretsAccessed: false
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = collectSandboxCapabilities();
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
