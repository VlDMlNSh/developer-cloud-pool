#!/usr/bin/env python3
"""No-secret Bubblewrap capability probe for an ephemeral GitHub Actions runner.

This is a capability assessment, not an executor. It executes only this
repository-owned synthetic probe in Bubblewrap; never task/model-generated code.
"""
from __future__ import annotations

import argparse
import json
import os
import pathlib
import re
import shutil
import socket
import socketserver
import subprocess
import threading
from typing import Any

MAX_LOG = 1200


def read_text(path: str) -> str | None:
    try:
        return pathlib.Path(path).read_text(encoding="utf-8").strip()
    except (OSError, UnicodeError):
        return None


def proc_status() -> dict[str, str]:
    raw = read_text("/proc/self/status") or ""
    keys = ("Seccomp", "Seccomp_filters", "NoNewPrivs", "CapEff", "CapBnd")
    return {
        key: match.group(1).strip()
        for key in keys
        if (match := re.search(rf"^{re.escape(key)}:\s*(.+)$", raw, re.MULTILINE))
    }


def namespace_probe(flags: list[str]) -> dict[str, Any]:
    unshare = shutil.which("unshare")
    if not unshare:
        return {"state": "BLOCKED", "reason": "unshare helper unavailable"}
    command = [unshare, "--user", "--map-root-user", *flags]
    if "--pid" in flags:
        command.append("--fork")
    command.append("/usr/bin/true")
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=5, check=False)
    except (OSError, subprocess.TimeoutExpired) as exc:
        return {"state": "BLOCKED", "reason": type(exc).__name__}
    if result.returncode == 0:
        return {"state": "AVAILABLE"}
    reason = (result.stderr or result.stdout or f"exit {result.returncode}").strip()
    return {"state": "BLOCKED", "reason": reason[:MAX_LOG]}


class Handler(socketserver.BaseRequestHandler):
    def handle(self) -> None:
        self.request.sendall(b"CLOUD_POOL_HOST_LOOPBACK_OK\n")


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


INNER = r"""
import errno, json, os, socket, sys
port, canary, host_pid = int(sys.argv[1]), sys.argv[2], int(sys.argv[3])
failures = []
interfaces = sorted(name for _, name in socket.if_nameindex())
if interfaces != ["lo"]:
    failures.append("unexpected network interfaces: " + repr(interfaces))
try:
    with socket.create_connection(("127.0.0.1", port), timeout=0.6):
        failures.append("sandbox reached host-only loopback listener")
except OSError:
    pass
if os.path.exists(canary):
    failures.append("host workspace canary is visible")
if os.path.exists("/proc/" + str(host_pid)):
    failures.append("host PID is visible")
try:
    with open("/usr/.cloud-pool-write-probe", "wb") as stream:
        stream.write(b"unexpected")
    os.unlink("/usr/.cloud-pool-write-probe")
    failures.append("read-only /usr accepted a write")
except OSError as exc:
    if exc.errno not in (errno.EROFS, errno.EACCES, errno.EPERM):
        failures.append("unexpected /usr write error: " + str(exc.errno))
try:
    path = "/tmp/cloud-pool-tmpfs-probe"
    with open(path, "wb") as stream:
        stream.write(b"temporary")
    os.unlink(path)
except OSError as exc:
    failures.append("tmpfs write failed: " + str(exc.errno))
status = {}
with open("/proc/self/status", encoding="utf-8") as stream:
    for line in stream:
        key, sep, value = line.partition(":")
        if sep and key in ("NoNewPrivs", "Seccomp", "Seccomp_filters"):
            status[key] = value.strip()
if status.get("NoNewPrivs") != "1":
    failures.append("NoNewPrivs is not enabled")
print(json.dumps({
    "interfaces": interfaces,
    "read_only_usr": "PASS" if not any("read-only /usr" in x for x in failures) else "FAIL",
    "tmpfs_write": "PASS" if not any("tmpfs" in x for x in failures) else "FAIL",
    "no_new_privs": status.get("NoNewPrivs"),
    "seccomp_mode": status.get("Seccomp"),
    "seccomp_filters": status.get("Seccomp_filters"),
    "failures": failures,
}, sort_keys=True))
sys.exit(30 if failures else 0)
"""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bwrap", required=True)
    args = parser.parse_args()

    controllers = read_text("/sys/fs/cgroup/cgroup.controllers")
    mountinfo = read_text("/proc/self/mountinfo") or ""
    host = {
        "kernel": read_text("/proc/sys/kernel/osrelease"),
        "proc_status": proc_status(),
        "apparmor_profile": read_text("/proc/self/attr/current"),
        "apparmor_enabled": read_text("/sys/module/apparmor/parameters/enabled"),
        "apparmor_restrict_unprivileged_userns": read_text(
            "/proc/sys/kernel/apparmor_restrict_unprivileged_userns"
        ),
        "unprivileged_userns_clone": read_text("/proc/sys/kernel/unprivileged_userns_clone"),
        "max_user_namespaces": read_text("/proc/sys/user/max_user_namespaces"),
        "cgroup_v2": {
            "present": bool(re.search(r"\s-\s+cgroup2\s", mountinfo)) and controllers is not None,
            "controllers": controllers.split() if controllers else [],
            "delegated_writable": os.access("/sys/fs/cgroup", os.W_OK),
        },
        "helpers": {name: shutil.which(name) for name in ("unshare", "python3", "meson", "ninja", "pkg-config")},
    }
    probes = {
        "user": ["--user"],
        "mount": ["--mount"],
        "pid": ["--pid"],
        "ipc": ["--ipc"],
        "uts": ["--uts"],
        "network": ["--net"],
        "cgroup": ["--cgroup"],
    }
    report: dict[str, Any] = {
        "schema": "cloud-pool.sandbox-capability-probe.v1",
        "runner": {
            "os": os.environ.get("RUNNER_OS", "unknown"),
            "arch": os.environ.get("RUNNER_ARCH", "unknown"),
            "image_os": os.environ.get("ImageOS", "unknown"),
            "image_version": os.environ.get("ImageVersion", "unknown"),
        },
        "host_observation": host,
        "namespace_probes": {name: namespace_probe(flags) for name, flags in probes.items()},
        "sandbox_probe": {"state": "BLOCKED", "reason": "not run"},
        "safety": {
            "untrusted_code_executed": False,
            "secrets_referenced": False,
            "provider_calls": 0,
            "external_network_destinations_contacted": 0,
            "sysctl_or_apparmor_changes": 0,
            "cgroup_writes": 0,
        },
    }

    bwrap = pathlib.Path(args.bwrap)
    if not bwrap.is_file() or not os.access(bwrap, os.X_OK):
        report["sandbox_probe"]["reason"] = "pinned Bubblewrap executable missing"
    else:
        try:
            version = subprocess.run(
                [str(bwrap), "--version"], capture_output=True, text=True, timeout=3, check=False
            )
            report["sandbox_probe"]["version"] = (version.stdout or version.stderr).strip()[:160]
            with Server(("127.0.0.1", 0), Handler) as server:
                port = int(server.server_address[1])
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                canary = pathlib.Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "cloud-pool-host-only-canary.txt"
                canary.write_text("synthetic-only\n", encoding="utf-8")
                try:
                    with socket.create_connection(("127.0.0.1", port), timeout=2) as client:
                        if client.recv(128) != b"CLOUD_POOL_HOST_LOOPBACK_OK\n":
                            raise RuntimeError("host loopback positive control failed")
                    command = [
                        str(bwrap),
                        "--unshare-user", "--unshare-pid", "--unshare-ipc",
                        "--unshare-uts", "--unshare-net", "--die-with-parent", "--new-session",
                        "--ro-bind", "/usr", "/usr",
                        "--symlink", "usr/lib", "/lib",
                        "--symlink", "usr/lib64", "/lib64",
                        "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
                        "--chdir", "/tmp", "--clearenv",
                        "--setenv", "PATH", "/usr/bin:/bin",
                        "--setenv", "HOME", "/tmp",
                        "--", "/usr/bin/python3", "-c", INNER,
                        str(port), str(canary), str(os.getpid()),
                    ]
                    result = subprocess.run(command, capture_output=True, text=True, timeout=12, check=False)
                    output = (result.stdout or "").strip()
                    stderr = (result.stderr or "").strip()
                    if result.returncode == 0:
                        try:
                            evidence = json.loads(output.splitlines()[-1])
                            report["sandbox_probe"] = {
                                "state": "VERIFIED_BASIC_BOUNDARY",
                                "version": report["sandbox_probe"].get("version", "unknown"),
                                "evidence": evidence,
                                "host_loopback_positive_control": "PASS",
                                "network_namespace_negative_control": "PASS",
                            }
                        except (ValueError, IndexError):
                            report["sandbox_probe"] = {
                                "state": "FAILED",
                                "reason": "no structured sandbox evidence",
                                "stderr": stderr[-MAX_LOG:],
                            }
                    else:
                        report["sandbox_probe"] = {
                            "state": "FAILED" if "failures" in output else "BLOCKED",
                            "returncode": result.returncode,
                            "reason": output[-MAX_LOG:] or stderr[-MAX_LOG:] or "bwrap did not complete",
                        }
                finally:
                    canary.unlink(missing_ok=True)
                    server.shutdown()
                    thread.join(timeout=2)
                    server.server_close()
        except (OSError, RuntimeError, subprocess.TimeoutExpired) as exc:
            report["sandbox_probe"] = {
                "state": "BLOCKED",
                "reason": type(exc).__name__ + ": " + str(exc)[:MAX_LOG],
            }

    report["final_state"] = report["sandbox_probe"]["state"]
    print(json.dumps(report, indent=2, sort_keys=True))
    summary = [
        "## Bubblewrap capability probe \u2014 Pass 149",
        "",
        f"**Probe state:** '{report['final_state']}'",
        "",
        "| Capability | Observation |",
        "|---|---|",
    ]
    for name, value in report["namespace_probes"].items():
        summary.append(f"| '{name}' | '{value['state']}' |")
    summary.extend([
        f"| cgroup v2 | '{host['cgroup_v2']['present']}' |",
        f"| cgroup delegated writable | '{host['cgroup_v2']['delegated_writable']}' |",
        f"| host seccomp mode | '{host['proc_status'].get('Seccomp', 'unknown')}' |",
        "",
        "Capability assessment only; not executor qualification. BLOCKED is a recorded outcome.",
        "No untrusted code, secrets, provider calls, external destinations, policy changes or cgroup writes.",
        "",
        "'''json",
        json.dumps(report, indent=2, sort_keys=True),
        "'''",
    ])
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as stream:
            stream.write("\n".join(summary) + "\n")
    return 1 if report["final_state"] == "FAILED" else 0


if __name__ == "__main__":
    raise SystemExit(main())
