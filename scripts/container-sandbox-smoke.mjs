import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const SANDBOX_IMAGE = "docker.io/library/node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb";
const MEMORY_BYTES = 256 * 1024 * 1024;
const CPU_NANOS = 1_000_000_000;
const PID_LIMIT = 64;

export const SANDBOX_PROBE = "\nconst assert = require(\"node:assert/strict\");\nconst fs = require(\"node:fs\");\nconst net = require(\"node:net\");\nconst os = require(\"node:os\");\n\nasync function main() {\n  assert.equal(process.getuid(), 65532, \"dedicated non-root uid\");\n  const nonLoopback = Object.entries(os.networkInterfaces())\n    .filter(([name, addresses]) => name !== \"lo\" && addresses && addresses.length > 0);\n  assert.deepEqual(nonLoopback, [], \"only loopback may be present\");\n  const routes = fs.readFileSync(\"/proc/net/route\", \"utf8\")\n    .trim().split(/\\r?\\n/).slice(1).filter(Boolean)\n    .map((line) => line.trim().split(/\\s+/));\n  assert.equal(routes.filter((fields) => fields[1] === \"00000000\").length, 0,\n    \"default route must be absent\");\n  const connected = await new Promise((resolve) => {\n    const socket = net.createConnection({ host: \"1.1.1.1\", port: 443 });\n    socket.setTimeout(1200, () => { socket.destroy(); resolve(false); });\n    socket.once(\"connect\", () => { socket.destroy(); resolve(true); });\n    socket.once(\"error\", () => resolve(false));\n  });\n  assert.equal(connected, false, \"external TCP connection must not succeed\");\n  fs.writeFileSync(\"/tmp/cloud-pool-boundary-probe\", \"writable\");\n  const rootfsProbe = \"/var/tmp/cloud-pool-rootfs-write-probe\";\n  assert.equal(fs.statSync(\"/var/tmp\").mode & 0o777, 0o777,\n    \"/var/tmp must be writable by non-root UID in the pinned Debian image\");\n  let rootfsWriteRejected = false;\n  try {\n    fs.writeFileSync(rootfsProbe, \"must-fail\");\n  } catch (error) {\n    rootfsWriteRejected = error.code === \"EROFS\";\n  }\n  if (!rootfsWriteRejected) {\n    try { fs.unlinkSync(rootfsProbe); } catch {}\n  }\n  assert.equal(rootfsWriteRejected, true, \"read-only root filesystem must reject a write to world-writable /var/tmp\");\n  const memoryMax = fs.readFileSync(\"/sys/fs/cgroup/memory.max\", \"utf8\").trim();\n  const pidsMax = fs.readFileSync(\"/sys/fs/cgroup/pids.max\", \"utf8\").trim();\n  const cpuMax = fs.readFileSync(\"/sys/fs/cgroup/cpu.max\", \"utf8\").trim();\n  assert.equal(memoryMax, \"268435456\", \"memory cgroup limit must be 256 MiB\");\n  assert.equal(pidsMax, \"64\", \"pids cgroup limit must be 64\");\n  const [quotaText, periodText] = cpuMax.split(/\\s+/);\n  assert.notEqual(quotaText, \"max\", \"CPU quota must be finite\");\n  assert.ok(Number(quotaText) > 0 && Number(periodText) > 0);\n  assert.ok(Number(quotaText) / Number(periodText) <= 1, \"CPU quota must not exceed one core\");\n  console.log(\"CONTAINER_BOUNDARY_PROBE=PASS\");\n  console.log(\"UID=65532 NETWORK=LOOPBACK_ONLY DEFAULT_ROUTE=ABSENT EGRESS=DENIED\");\n  console.log(\"ROOTFS=READ_ONLY TMPFS=/tmp MEMORY=256MiB PIDS=64 CPU=<=1\");\n}\nmain().catch((error) => {\n  console.error(error.stack || error.message || String(error));\n  process.exitCode = 1;\n});\n";

export function buildCreateArgs() {
  return [
    "create", "--platform=linux/amd64", "--network=none", "--read-only",
    "--cap-drop=ALL", "--security-opt=no-new-privileges:true",
    "--pids-limit=" + PID_LIMIT,
    "--memory=" + MEMORY_BYTES,
    "--memory-swap=" + MEMORY_BYTES,
    "--cpus=1", "--user=65532:65532",
    "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=16m,uid=65532,gid=65532",
    "--ulimit", "nofile=1024:1024", "--ulimit", "core=0",
    "--env", "HOME=/tmp", "--workdir", "/tmp",
    SANDBOX_IMAGE, "node", "-e", SANDBOX_PROBE
  ];
}

export function verifyContainerConfig(container) {
  assert.ok(container && typeof container === "object", "container inspect payload required");
  const host = container.HostConfig || {};
  const config = container.Config || {};
  assert.equal(config.Image, SANDBOX_IMAGE, "container must use the exact immutable image reference");
  assert.equal(host.NetworkMode, "none", "network must be disabled");
  assert.ok(!host.PidMode || host.PidMode === "private", "host PID namespace is forbidden");
  assert.ok(!host.IpcMode || host.IpcMode === "private", "host IPC namespace is forbidden");
  assert.equal(host.ReadonlyRootfs, true, "root filesystem must be read-only");
  assert.equal(host.Privileged, false, "privileged mode is forbidden");
  assert.ok(Array.isArray(host.CapDrop) && host.CapDrop.includes("ALL"),
    "all Linux capabilities must be dropped");
  assert.ok(Array.isArray(host.SecurityOpt) &&
    host.SecurityOpt.includes("no-new-privileges:true"), "no-new-privileges must be enabled");
  assert.equal(host.Memory, MEMORY_BYTES, "memory limit must match policy");
  assert.equal(host.MemorySwap, MEMORY_BYTES, "swap must be disabled by equal memory/swap caps");
  assert.equal(host.NanoCpus, CPU_NANOS, "CPU limit must be one core");
  assert.equal(host.PidsLimit, PID_LIMIT, "PID limit must match policy");
  assert.equal(config.User, "65532:65532", "dedicated non-root UID/GID required");
  assert.equal(config.WorkingDir, "/tmp", "working directory must be ephemeral tmpfs");
  assert.ok(host.Tmpfs && typeof host.Tmpfs["/tmp"] === "string", "/tmp must be tmpfs");
  assert.match(host.Tmpfs["/tmp"], /noexec/);
  assert.match(host.Tmpfs["/tmp"], /nosuid/);
  assert.ok(!host.Binds || host.Binds.length === 0, "host bind mounts are forbidden");
  assert.ok(!host.Devices || host.Devices.length === 0, "host device mappings are forbidden");
  const mounts = Array.isArray(container.Mounts) ? container.Mounts : [];
  assert.ok(mounts.every((mount) => mount.Type === "tmpfs"),
    "only tmpfs mounts are allowed; host bind/volume mounts are forbidden");
  const env = Array.isArray(config.Env) ? config.Env : [];
  assert.ok(env.every((entry) => !/^(GITHUB_|ACTIONS_|GH_TOKEN=|GITHUB_TOKEN=)/.test(entry)),
    "GitHub or Actions credentials must not enter the container");
  return true;
}

function docker(args, timeoutMs = 20_000) {
  const result = spawnSync("docker", args, {
    encoding: "utf8", timeout: timeoutMs, maxBuffer: 1024 * 1024,
    shell: false, stdio: ["ignore", "pipe", "pipe"],
    env: {
      PATH: process.env.PATH || "/usr/bin:/bin",
      HOME: process.env.HOME || "/home/runner",
      DOCKER_CONFIG: process.env.DOCKER_CONFIG || "/tmp/cloud-pool-empty-docker-config"
    }
  });
  if (result.error?.code === "ETIMEDOUT") throw new Error("DOCKER_COMMAND_TIMEOUT");
  if (result.error) throw new Error("DOCKER_COMMAND_ERROR: " + result.error.code);
  if (result.status !== 0) {
    throw new Error("DOCKER_COMMAND_FAILED: " + args[0] + ": " +
      String(result.stderr || result.stdout).slice(0, 1500));
  }
  return String(result.stdout || "").trim();
}

function dockerAttach(args, timeoutMs = 20_000) {
  const result = spawnSync("docker", args, {
    encoding: "utf8",
    timeout: timeoutMs,
    maxBuffer: 1024 * 1024,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      PATH: process.env.PATH || "/usr/bin:/bin",
      HOME: process.env.HOME || "/home/runner",
      DOCKER_CONFIG: process.env.DOCKER_CONFIG || "/tmp/cloud-pool-empty-docker-config"
    }
  });
  if (result.error?.code === "ETIMEDOUT") throw new Error("DOCKER_COMMAND_TIMEOUT");
  if (result.error) throw new Error("DOCKER_COMMAND_ERROR: " + result.error.code);
  return {
    status: result.status,
    stdout: String(result.stdout || ""),
    stderr: String(result.stderr || "")
  };
}

export function main() {
  if (process.platform !== "linux") throw new Error("LINUX_RUNNER_REQUIRED");
  docker(["version", "--format", "{{.Server.Version}}"], 15_000);
  const securityOptions = JSON.parse(docker(["info", "--format", "{{json .SecurityOptions}}"], 15_000));
  assert.ok(securityOptions.some((option) => option.includes("seccomp") && option.includes("builtin")),
    "Docker built-in seccomp profile must be active");
  console.log("DOCKER_SECURITY_OPTIONS=" + securityOptions.join(";"));
  console.log("Pulling immutable smoke-test image: " + SANDBOX_IMAGE);
  docker(["pull", "--platform=linux/amd64", SANDBOX_IMAGE], 180_000);
  const id = docker(buildCreateArgs(), 20_000);
  assert.match(id, /^[a-f0-9]{64}$/, "Docker must return a full container ID");
  try {
    const inspect = JSON.parse(docker(["inspect", id], 20_000))[0];
    verifyContainerConfig(inspect);
    console.log("CONTAINER_CONFIG=PASS");
    const attached = dockerAttach(["start", "--attach", id], 20_000);
    const state = JSON.parse(docker(["inspect", "--format", "{{json .State}}", id], 10_000));
    console.log("CONTAINER_START_ATTACH_STATUS=" + attached.status);
    console.log("CONTAINER_EXIT_CODE=" + state.ExitCode);
    console.log("CONTAINER_STATE=" + JSON.stringify({
      status: state.Status,
      exitCode: state.ExitCode,
      error: state.Error,
      oomKilled: state.OOMKilled,
      finishedAt: state.FinishedAt
    }));
    console.log("CONTAINER_STDOUT_BEGIN");
    console.log(attached.stdout || "<empty>");
    console.log("CONTAINER_STDOUT_END");
    console.log("CONTAINER_STDERR_BEGIN");
    console.log(attached.stderr || "<empty>");
    console.log("CONTAINER_STDERR_END");
    if (attached.status !== 0 || state.ExitCode !== 0) {
      throw new Error("CONTAINER_BOUNDARY_PROBE_FAILED cli=" + attached.status +
        " exit=" + state.ExitCode + " oomKilled=" + state.OOMKilled +
        " error=" + state.Error);
    }
    assert.ok(attached.stdout.includes("CONTAINER_BOUNDARY_PROBE=PASS"),
      "probe success marker missing from attached stdout");
    console.log("DOCKER_SANDBOX_SMOKE=PASS");
  } finally {
    try { docker(["rm", "--force", id], 10_000); }
    catch { console.error("WARNING: sandbox container cleanup failed; host runner is ephemeral"); }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) {
    console.error(error.stack || error.message || String(error));
    process.exitCode = 1;
  }
}
