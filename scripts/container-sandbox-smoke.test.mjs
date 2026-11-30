import assert from "node:assert/strict";
import test from "node:test";
import { SANDBOX_IMAGE, buildCreateArgs, verifyContainerConfig } from "./container-sandbox-smoke.mjs";

function validInspect() {
  return {
    HostConfig: {
      NetworkMode: "none", ReadonlyRootfs: true, Privileged: false,
      CapDrop: ["ALL"], SecurityOpt: ["no-new-privileges:true"],
      Memory: 268435456, MemorySwap: 268435456, NanoCpus: 1000000000, PidsLimit: 64,
      Tmpfs: { "/tmp": "rw,noexec,nosuid,nodev,size=16m,uid=65532,gid=65532" },
      Binds: [], Devices: []
    },
    Config: { Image: SANDBOX_IMAGE, User: "65532:65532", WorkingDir: "/tmp", Env: ["HOME=/tmp", "NODE_VERSION=22.23.5"] },
    Mounts: [{ Type: "tmpfs", Destination: "/tmp" }]
  };
}

test("container create policy is immutable, no-network and bounded", () => {
  const args = buildCreateArgs();
  assert.equal(args[0], "create");
  for (const flag of ["--network=none", "--read-only", "--cap-drop=ALL",
    "--security-opt=no-new-privileges:true", "--pids-limit=64",
    "--memory=268435456", "--memory-swap=268435456", "--cpus=1", "--user=65532:65532"]) {
    assert.ok(args.includes(flag), "missing required flag " + flag);
  }
  assert.ok(args.includes(SANDBOX_IMAGE));
  assert.match(SANDBOX_IMAGE, /@sha256:[a-f0-9]{64}$/);
  for (const forbidden of ["--privileged", "--network=host", "--volume", "-v"]) {
    assert.ok(!args.includes(forbidden), "forbidden flag present " + forbidden);
  }
});

test("container inspect passes only when all required boundaries are present", () => {
  assert.equal(verifyContainerConfig(validInspect()), true);
});

test("container inspect rejects network, privilege and filesystem relaxations", () => {
  const network = validInspect(); network.HostConfig.NetworkMode = "bridge";
  assert.throws(() => verifyContainerConfig(network));
  const privileged = validInspect(); privileged.HostConfig.Privileged = true;
  assert.throws(() => verifyContainerConfig(privileged));
  const writable = validInspect(); writable.HostConfig.ReadonlyRootfs = false;
  assert.throws(() => verifyContainerConfig(writable));
  const hostMount = validInspect();
  hostMount.Mounts = [{ Type: "bind", Source: "/var/run/docker.sock", Destination: "/sock" }];
  assert.throws(() => verifyContainerConfig(hostMount));
});

test("container inspect rejects credentials and missing resource controls", () => {
  const credentials = validInspect(); credentials.Config.Env.push("GITHUB_TOKEN=must-not-appear");
  assert.throws(() => verifyContainerConfig(credentials));
  const noMemory = validInspect(); noMemory.HostConfig.Memory = 0;
  assert.throws(() => verifyContainerConfig(noMemory));
  const noPids = validInspect(); noPids.HostConfig.PidsLimit = 0;
  assert.throws(() => verifyContainerConfig(noPids));
  const capabilities = validInspect(); capabilities.HostConfig.CapDrop = [];
  assert.throws(() => verifyContainerConfig(capabilities));
});

test("container inspect rejects image substitution and host namespaces", () => {
  const image = validInspect(); image.Config.Image = "node:latest";
  assert.throws(() => verifyContainerConfig(image));
  const pid = validInspect(); pid.HostConfig.PidMode = "host";
  assert.throws(() => verifyContainerConfig(pid));
  const ipc = validInspect(); ipc.HostConfig.IpcMode = "host";
  assert.throws(() => verifyContainerConfig(ipc));
});
