#!/usr/bin/env python3
"""Read-only capability survey for gVisor/runsc and KVM on GitHub-hosted Ubuntu.

Does not install runtimes, change host policy, register Docker runtimes, launch
containers/VMs, or execute task/model-supplied code.
"""
from __future__ import annotations

import json
import os
import platform
import shutil
import subprocess
from pathlib import Path

KVM_GET_API_VERSION = 0xAE00


def read_text(path: str) -> str | None:
    try:
        return Path(path).read_text(encoding="utf-8").strip()
    except (OSError, UnicodeError):
        return None


def command(args: list[str]) -> dict[str, object]:
    try:
        p = subprocess.run(args, text=True, capture_output=True, timeout=5, check=False)
        return {
            "returncode": p.returncode,
            "stdout": p.stdout.strip()[:2000],
            "stderr": p.stderr.strip()[:1000],
        }
    except (OSError, subprocess.TimeoutExpired) as exc:
        return {"error": type(exc).__name__}


def main() -> int:
    cpuinfo = read_text("/proc/cpuinfo") or ""
    first_cpu = cpuinfo.split("\n\n", 1)[0]
    flags_line = next((line for line in first_cpu.splitlines()
                       if line.lower().startswith(("flags", "features"))), "")
    flags = set(flags_line.split(":", 1)[-1].split())
    kvm_path = Path("/dev/kvm")
    kvm = {
        "exists": kvm_path.exists(),
        "readable": os.access(kvm_path, os.R_OK),
        "writable": os.access(kvm_path, os.W_OK),
        "api_version": None,
        "api_probe": "NOT_RUN",
    }
    if kvm.get("exists") and kvm.get("readable") and kvm.get("writable"):
        fd = None
        try:
            import fcntl
            fd = os.open(kvm_path, os.O_RDWR | getattr(os, "O_CLOEXEC", 0))
            kvm["api_version"] = fcntl.ioctl(fd, KVM_GET_API_VERSION, 0)
            kvm["api_probe"] = "READ_ONLY_IOCTL_OK"
        except OSError as exc:
            kvm["api_probe"] = f"BLOCKED_{exc.errno}"
        finally:
            if fd is not None:
                os.close(fd)

    runsc_path = shutil.which("runsc")
    runsc = {
        "path": runsc_path,
        "version": command([runsc_path, "--version"]) if runsc_path else None,
        "runtime_registered_in_docker": False,
    }
    docker = command(["docker", "info", "--format", "{{range $name, $runtime := .Runtimes}}{{$name}} {{end}}"])
    if docker.get("returncode") == 0:
        runtime_names = [
            line.strip() for line in str(docker.get("stdout") or "").split()
            if line.strip()
        ]
        runsc["runtime_registered_in_docker"] = any(
            "runsc" in name.lower() for name in runtime_names
        )
        runsc["docker_runtime_names"] = sorted(runtime_names)

    report = {
        "probe": "pass151-gvisor-kvm-read-only-survey",
        "final_state": "OBSERVED_NOT_QUALIFIED",
        "host": {
            "system": platform.system(),
            "release": platform.release(),
            "machine": platform.machine(),
            "virtualization_cpu_flag_present": bool({"vmx", "svm"} & flags),
            "cpu_virtualization_flag": sorted({"vmx", "svm"} & flags),
            "kvm_module": Path("/sys/module/kvm").exists(),
            "kvm_intel_module": Path("/sys/module/kvm_intel").exists(),
            "kvm_amd_module": Path("/sys/module/kvm_amd").exists(),
            "kvm_intel_nested": read_text("/sys/module/kvm_intel/parameters/nested"),
            "kvm_amd_nested": read_text("/sys/module/kvm_amd/parameters/nested"),
        },
        "kvm": kvm,
        "gvisor_runsc": runsc,
        "kernel_security": {
            "seccomp_actions_available": read_text("/proc/sys/kernel/seccomp/actions_avail"),
            "unprivileged_userns_clone": read_text("/proc/sys/kernel/unprivileged_userns_clone"),
            "apparmor_restrict_unprivileged_userns": read_text(
                "/proc/sys/kernel/apparmor_restrict_unprivileged_userns"
            ),
            "apparmor_enabled": read_text("/sys/module/apparmor/parameters/enabled"),
            "process_seccomp_mode": next(
                (line.split(":", 1)[1].strip() for line in
                 (read_text("/proc/self/status") or "").splitlines()
                 if line.startswith("Seccomp:")), None
            ),
        },
        "docker_daemon": docker,
        "constraints": {
            "runtime_installed": False,
            "docker_daemon_modified": False,
            "host_policy_modified": False,
            "container_or_vm_started": False,
            "task_or_model_code_executed": False,
            "secrets_read": False,
            "provider_calls": 0,
        },
    }
    print(json.dumps(report, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
