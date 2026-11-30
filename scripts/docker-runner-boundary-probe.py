#!/usr/bin/env python3
"""Read-only Docker daemon inventory plus a benign, constrained container probe.

This is not a sandbox qualification and never runs task/model-supplied code.
"""
from __future__ import annotations

import json
import shlex
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path

IMAGE = "ubuntu@sha256:9a04f13b3f80ef056361e30868593b1cfd2279fe19e4081cb93a90bf56819d6a"
MEMORY_BYTES = 128 * 1024 * 1024
CPU_NANOS = 500_000_000
PIDS_LIMIT = 32


def run(args: list[str], *, check: bool = True) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(args, text=True, capture_output=True, check=False)
    if check and result.returncode:
        raise RuntimeError(
            f"command failed ({result.returncode}): {shlex.join(args)}\n"
            f"stdout={result.stdout[-2000:]}\nstderr={result.stderr[-2000:]}"
        )
    return result


def main() -> int:
    report: dict[str, object] = {
        "probe": "pass150-docker-runner-boundary",
        "image": IMAGE,
        "final_state": "BLOCKED",
        "task_code_executed": False,
        "daemon_authority_warning": (
            "The workflow job can control the host Docker daemon; daemon access is "
            "host-root-equivalent. This probe does not make that authority safe for "
            "untrusted code running in the workflow job."
        ),
    }
    container_name = f"pool-pass150-{uuid.uuid4().hex[:12]}"
    try:
        version = run(["docker", "version", "--format", "{{json .}}"])
        info = run(["docker", "info", "--format", "{{json .}}"])
        info_obj = json.loads(info.stdout)
        report["docker_version"] = version.stdout.strip()
        report["daemon_security_options"] = info_obj.get("SecurityOptions", [])
        report["daemon_driver"] = info_obj.get("Driver")
        report["daemon_cgroup_version"] = info_obj.get("CgroupVersion")
        report["daemon_rootless_claim"] = any(
            "rootless" in str(item).lower()
            for item in info_obj.get("SecurityOptions", [])
        )

        run(["docker", "pull", IMAGE])
        with tempfile.TemporaryDirectory(prefix="pool-pass150-") as temp:
            root = Path(temp)
            out = root / "artifact"
            out.mkdir()
            out.chmod(0o777)  # only the isolated synthetic artifact mount is writable
            canary = root / "host-only-canary.txt"
            canary.write_text("host-only synthetic canary\n", encoding="utf-8")

            container_script = "\n".join([
                "set -eu",
                "test ! -e /var/run/docker.sock",
                "test ! -e /run/docker.sock",
                f"test ! -e {shlex.quote(str(canary))}",
                "if touch /root/pass150-root-write 2>/dev/null; then exit 31; fi",
                "printf 'tmpfs-write-ok\\n' > /tmp/pass150-write-test",
                "cap_eff=$(awk '/^CapEff:/ {print $2}' /proc/self/status)",
                "test \"$cap_eff\" = \"0000000000000000\"",
                "nnp=$(awk '/^NoNewPrivs:/ {print $2}' /proc/self/status)",
                "test \"$nnp\" = \"1\"",
                "printf 'synthetic-artifact\\n' > /out/result.txt",
                "printf '{\"cap_eff\":\"%s\",\"no_new_privs\":%s,\"docker_socket_visible\":false,\"host_canary_visible\":false}\\n' \"$cap_eff\" \"$nnp\" > /out/result.json",
            ])
            create_args = [
                "docker", "create",
                "--name", container_name,
                "--network", "none",
                "--read-only",
                "--cap-drop", "ALL",
                "--security-opt", "no-new-privileges=true",
                "--pids-limit", str(PIDS_LIMIT),
                "--memory", str(MEMORY_BYTES),
                "--cpus", "0.5",
                "--shm-size", "16m",
                "--user", "65532:65532",
                "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=16m",
                "--mount", f"type=bind,src={out},dst=/out",
                "--entrypoint", "/bin/bash",
                IMAGE,
                "-lc", container_script,
            ]
            run(create_args)
            inspect = json.loads(run(["docker", "inspect", container_name]).stdout)[0]
            host = inspect["HostConfig"]
            config = inspect["Config"]
            mounts = inspect.get("Mounts", [])

            checks = {
                "network_none": host.get("NetworkMode") == "none",
                "readonly_rootfs": host.get("ReadonlyRootfs") is True,
                "cap_drop_all": "ALL" in (host.get("CapDrop") or []),
                "no_new_privileges": any(
                    "no-new-privileges=true" in str(option)
                    or "no-new-privileges" == str(option)
                    for option in (host.get("SecurityOpt") or [])
                ),
                "pids_limit": host.get("PidsLimit") == PIDS_LIMIT,
                "memory_limit": host.get("Memory") == MEMORY_BYTES,
                "cpu_limit": host.get("NanoCpus") == CPU_NANOS,
                "non_root_user": config.get("User") == "65532:65532",
                "private_pid_namespace_default": host.get("PidMode") in (None, ""),
                "only_artifact_bind_mount": (
                    len([item for item in mounts if item.get("Type") == "bind"]) == 1
                    and all(
                        item.get("Destination") == "/out"
                        and item.get("RW") is True
                        and Path(item.get("Source", "/nonexistent")).resolve() == out.resolve()
                        for item in mounts if item.get("Type") == "bind"
                    )
                    and all(
                        item.get("Type") == "tmpfs" and item.get("Destination") == "/tmp"
                        for item in mounts if item.get("Type") != "bind"
                    )
                ),
                "no_privileged_mode": host.get("Privileged") is False,
            }
            report["container_checks"] = checks
            report["container_mounts"] = [
                {
                    "type": item.get("Type"),
                    "destination": item.get("Destination"),
                    "read_write": item.get("RW"),
                    "source_is_probe_output_only": (
                        Path(item.get("Source", "/nonexistent")).resolve() == out.resolve()
                    ),
                }
                for item in mounts
            ]
            if not all(checks.values()):
                raise RuntimeError("one or more container configuration checks failed")

            run(["docker", "start", container_name])
            wait = run(["docker", "wait", container_name])
            report["container_exit_code"] = int(wait.stdout.strip())
            logs = run(["docker", "logs", container_name])
            report["container_output"] = logs.stdout[-2000:]
            if report["container_exit_code"] != 0:
                raise RuntimeError("synthetic container exited non-zero")
            artifact = out / "result.txt"
            result_json = out / "result.json"
            if not artifact.is_file() or artifact.read_text(encoding="utf-8") != "synthetic-artifact\n":
                raise RuntimeError("artifact export verification failed")
            payload = json.loads(result_json.read_text(encoding="utf-8"))
            if payload.get("cap_eff") != "0000000000000000" or payload.get("no_new_privs") != 1:
                raise RuntimeError("in-container security state verification failed")
            report["artifact_export"] = "PASS"
            report["in_container_checks"] = payload
            report["final_state"] = "PROBE_PASS_NOT_SANDBOX_QUALIFICATION"
    except Exception as exc:  # report failure without leaking environment variables
        report["error"] = str(exc)
        report["final_state"] = "BLOCKED"
    finally:
        run(["docker", "rm", "-f", container_name], check=False)
    print(json.dumps(report, sort_keys=True))
    return 0 if report["final_state"] == "PROBE_PASS_NOT_SANDBOX_QUALIFICATION" else 1


if __name__ == "__main__":
    sys.exit(main())
