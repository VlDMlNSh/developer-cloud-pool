#!/usr/bin/env python3
"""Pass 282: prove non-root user-namespace creation in a constrained Docker container.

This offline capability proof runs no Chromium, task/model code, browser content,
credentials, or arbitrary repository code. Docker daemon access is host-root-equivalent;
the workflow is deliberately push/workflow_dispatch only, never pull_request.
"""
from __future__ import annotations

import hashlib
import json
import os
import shlex
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path
from typing import Any

IMAGE = "ubuntu@sha256:9a04f13b3f80ef056361e30868593b1cfd2279fe19e4081cb93a90bf56819d6a"
PROFILE_COMMIT = "9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae"
PROFILE_URL = f"https://raw.githubusercontent.com/moby/profiles/{PROFILE_COMMIT}/seccomp/default.json"
PROFILE_SHA256 = "3320527d4568265ac97a077609b1bfd4cfd0d789eeb9239b7e094b1526675406"
CLONE_NEWUSER = 0x10000000
NAMESPACE_FLAGS_MASK = 0x7E020000
MEMORY_BYTES = 128 * 1024 * 1024
CPU_NANOS = 500_000_000
PIDS_LIMIT = 32
CONTAINER_NAME = "pool-pass282-userns-proof"
IMAGE_TAG = "pool-userns-proof:pass282"


def run(args: list[str], *, check: bool = True, timeout: int = 180) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(args, text=True, capture_output=True, check=False, timeout=timeout)
    if check and result.returncode:
        raise RuntimeError(
            f"command failed ({result.returncode}): {shlex.join(args)}\n"
            f"stdout={result.stdout[-2000:]}\nstderr={result.stderr[-2000:]}"
        )
    return result


def build_seccomp_profile(path: Path) -> dict[str, Any]:
    request = urllib.request.Request(PROFILE_URL, headers={"User-Agent": "Cloud-Pool-Pass282-UserNS-Proof/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        raw = response.read(512 * 1024 + 1)
    if len(raw) > 512 * 1024:
        raise RuntimeError("pinned Moby seccomp profile exceeded size bound")
    digest = hashlib.sha256(raw).hexdigest()
    if digest != PROFILE_SHA256:
        raise RuntimeError(f"pinned Moby seccomp SHA-256 mismatch: {digest}")

    profile = json.loads(raw)
    if profile.get("defaultAction") != "SCMP_ACT_ERRNO":
        raise RuntimeError("Moby profile defaultAction is not fail-closed")
    rules = profile.get("syscalls")
    if not isinstance(rules, list):
        raise RuntimeError("Moby profile lacks syscall rules")
    if not any(
        "unshare" in item.get("names", [])
        and "CAP_SYS_ADMIN" in item.get("includes", {}).get("caps", [])
        for item in rules
    ):
        raise RuntimeError("expected CAP_SYS_ADMIN-gated Moby unshare rule not found")

    # The only extra allowance is unshare(CLONE_NEWUSER); no setns/clone allowance.
    rules.append({
        "names": ["unshare"],
        "action": "SCMP_ACT_ALLOW",
        "args": [{
            "index": 0,
            "value": NAMESPACE_FLAGS_MASK,
            "valueTwo": CLONE_NEWUSER,
            "op": "SCMP_CMP_MASKED_EQ"
        }],
        "comment": "Pass 282 test-only: permit only CLONE_NEWUSER in namespace flag mask",
        "includes": {},
        "excludes": {}
    })
    path.write_text(json.dumps(profile, indent=2) + "\n", encoding="utf-8")
    return {
        "source_commit": PROFILE_COMMIT,
        "source_url": PROFILE_URL,
        "source_sha256": digest,
        "source_bytes": len(raw),
        "default_action": profile["defaultAction"],
        "extension": "unshare syscall; flags masked to CLONE_NEWUSER only",
        "setns_added": False,
        "clone_added": False,
        "generated_profile_bytes": path.stat().st_size
    }


def main() -> int:
    report: dict[str, Any] = {
        "probe": "pass282-docker-userns-seccomp-proof",
        "image": IMAGE,
        "final_state": "BLOCKED_INFRA",
        "task_code_executed": False,
        "container_network": "none",
        "docker_daemon_authority_warning": (
            "Docker daemon access is host-root-equivalent. This workflow is push/"
            "workflow_dispatch only and is not enabled for pull_request."
        )
    }

    with tempfile.TemporaryDirectory(prefix="pool-pass282-userns-") as temp:
        root = Path(temp)
        seccomp_path = root / "seccomp-userns.json"
        canary = root / "host-only-canary.txt"
        canary.write_text("host-only canary; not mounted into container\n", encoding="utf-8")

        try:
            report["seccomp_profile"] = build_seccomp_profile(seccomp_path)
            docker_version = run(["docker", "version", "--format", "{{json .}}"])
            docker_info = json.loads(run(["docker", "info", "--format", "{{json .}}"]).stdout)
            report["docker_version"] = json.loads(docker_version.stdout)
            report["daemon_security_options"] = docker_info.get("SecurityOptions", [])
            report["daemon_driver"] = docker_info.get("Driver")
            report["daemon_cgroup_version"] = docker_info.get("CgroupVersion")
            report["daemon_rootless"] = any("rootless" in str(v).lower() for v in docker_info.get("SecurityOptions", []))

            run(["docker", "pull", IMAGE], timeout=240)
            image_info = json.loads(run(["docker", "image", "inspect", IMAGE]).stdout)[0]
            report["pulled_image_id"] = image_info.get("Id")
            report["pulled_image_repo_digests"] = image_info.get("RepoDigests", [])

            # Build phase downloads only util-linux from Ubuntu repositories.
            # The proof container below is strictly network-none.
            dockerfile = root / "Dockerfile"
            dockerfile.write_text(
                f"FROM {IMAGE}\n"
                "RUN apt-get update \\\n && apt-get install -y --no-install-recommends util-linux \\\n && rm -rf /var/lib/apt/lists/*\n",
                encoding="utf-8"
            )
            run(["docker", "build", "--pull", "--no-cache", "--tag", IMAGE_TAG, "--file", str(dockerfile), str(root)], timeout=480)

            container_script = f"""set -eu
[ "$(id -u)" = "65532" ]
[ "$(id -g)" = "65532" ]
[ "$(awk '/^CapEff:/ {{print $2}}' /proc/self/status)" = "0000000000000000" ]
grep -q '^NoNewPrivs:[[:space:]]*1$' /proc/self/status
test ! -e /run/docker.sock
test ! -e /var/run/docker.sock
test ! -e /tmp/{canary.name}
test ! -e /sys/class/net/eth0
if touch /etc/pass282-readonly-probe 2>/dev/null; then exit 31; fi
unshare --user --map-root-user --fork /bin/sh -eu -c '
  [ "$(id -u)" = "0" ]
  [ "$(id -g)" = "0" ]
  grep -q "^NoNewPrivs:[[:space:]]*1$" /proc/self/status
  read -r u0 u1 uc < /proc/self/uid_map
  read -r g0 g1 gc < /proc/self/gid_map
  [ "$u0:$u1:$uc" = "0:65532:1" ]
  [ "$g0:$g1:$gc" = "0:65532:1" ]
  printf "USERNS_PROOF inside_uid=%s inside_gid=%s uid_map=%s:%s:%s gid_map=%s:%s:%s no_new_privs=1\\\\n" \\
    "$(id -u)" "$(id -g)" "$u0" "$u1" "$uc" "$g0" "$g1" "$gc"
'
"""
            create_args = [
                "docker", "create",
                "--name", CONTAINER_NAME,
                "--network", "none",
                "--read-only",
                "--cap-drop", "ALL",
                "--security-opt", "no-new-privileges=true",
                "--security-opt", f"seccomp={seccomp_path}",
                "--pids-limit", str(PIDS_LIMIT),
                "--memory", str(MEMORY_BYTES),
                "--cpus", "0.5",
                "--shm-size", "16m",
                "--user", "65532:65532",
                "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=16m",
                "--entrypoint", "/bin/bash",
                IMAGE_TAG,
                "-lc", container_script
            ]
            run(create_args)
            obj = json.loads(run(["docker", "inspect", CONTAINER_NAME]).stdout)[0]
            host = obj["HostConfig"]
            config = obj["Config"]
            checks = {
                "network_none": host.get("NetworkMode") == "none",
                "readonly_rootfs": host.get("ReadonlyRootfs") is True,
                "cap_drop_all": "ALL" in (host.get("CapDrop") or []),
                "no_new_privileges": any("no-new-privileges=true" in str(v) for v in (host.get("SecurityOpt") or [])),
                "custom_seccomp_profile": any(str(v).startswith("seccomp=") for v in (host.get("SecurityOpt") or [])),
                "tmpfs_tmp": "/tmp" in (host.get("Tmpfs") or {}),
                "pids_limit": host.get("PidsLimit") == PIDS_LIMIT,
                "memory_limit": host.get("Memory") == MEMORY_BYTES,
                "cpu_limit": host.get("NanoCpus") == CPU_NANOS,
                "non_root_user": config.get("User") == "65532:65532",
                "private_pid_namespace": host.get("PidMode") in (None, ""),
                "no_privileged_mode": host.get("Privileged") is False,
                "no_host_bind_mounts": not any(
                    mount.get("Type") in ("bind", "volume")
                    for mount in obj.get("Mounts", [])
                )
            }
            report["container_config_checks"] = checks
            report["docker_inspect_mounts"] = [
                {"type": mount.get("Type"), "destination": mount.get("Destination")}
                for mount in obj.get("Mounts", [])
            ]
            if not all(checks.values()):
                raise RuntimeError("one or more Docker container configuration assertions failed")

            run(["docker", "start", CONTAINER_NAME])
            exit_code = int(run(["docker", "wait", CONTAINER_NAME]).stdout.strip())
            logs = run(["docker", "logs", CONTAINER_NAME], check=False)
            output = (logs.stdout + logs.stderr)[-4000:]
            report["container_exit_code"] = exit_code
            report["container_logs"] = output
            if exit_code != 0:
                report["final_state"] = "BLOCKED_USERNS_OR_HOST_POLICY"
                raise RuntimeError("non-root unshare(CLONE_NEWUSER) failed inside constrained container")
            expected = "USERNS_PROOF inside_uid=0 inside_gid=0 uid_map=0:65532:1 gid_map=0:65532:1 no_new_privs=1"
            if expected not in output:
                raise RuntimeError("container did not emit the expected user namespace mapping proof")
            report["final_state"] = "USERNS_PASS_NOT_CHROMIUM_SANDBOX_QUALIFICATION"

        except Exception as exc:
            report["error"] = str(exc)
            if report.get("final_state") == "BLOCKED_INFRA":
                report["final_state"] = "BLOCKED_INFRA_OR_PROFILE"
        finally:
            for args in (
                ["docker", "rm", "-f", CONTAINER_NAME],
                ["docker", "image", "rm", "-f", IMAGE_TAG]
            ):
                try:
                    run(args, check=False)
                except OSError:
                    pass

    print(json.dumps(report, sort_keys=True))
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as stream:
            stream.write("## Docker user namespace proof — Pass 282\n\n")
            stream.write(json.dumps(report, indent=2, sort_keys=True) + "\n")
    return 0 if report["final_state"] == "USERNS_PASS_NOT_CHROMIUM_SANDBOX_QUALIFICATION" else 1


if __name__ == "__main__":
    sys.exit(main())
