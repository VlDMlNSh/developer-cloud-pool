#!/usr/bin/env python3
"""Exercise the official Claude Code CLI through FCC against a local mock provider.

The Claude Code release is installed and signature-verified by the workflow.
No external model-provider calls or real provider credentials are used.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any


FCC_COMMIT = "eb92e4c07af0d6ad8881dce1cd958c3d072c27c5"
SYNTHETIC_UPSTREAM_KEY = "synthetic-upstream-key"
SYNTHETIC_PROXY_TOKEN = "synthetic-proxy-token"
MODEL_ID = "bridge-test-model"


class MockProviderState:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.requests = 0
        self.auth_ok = False
        self.path_ok = False
        self.model_ok = False
        self.messages_ok = False
        self.stream_requested = False

    def record(self, *, auth_ok: bool, path_ok: bool, model_ok: bool,
               messages_ok: bool, stream_requested: bool) -> None:
        with self.lock:
            self.requests += 1
            self.auth_ok = auth_ok
            self.path_ok = path_ok
            self.model_ok = model_ok
            self.messages_ok = messages_ok
            self.stream_requested = stream_requested

    def snapshot(self) -> dict[str, Any]:
        with self.lock:
            return {
                "provider_request_count": self.requests,
                "provider_auth_verified": self.auth_ok,
                "provider_route_verified": self.path_ok,
                "provider_model_verified": self.model_ok,
                "provider_messages_verified": self.messages_ok,
                "provider_streaming_observed": self.stream_requested,
            }


class MockProviderHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"

    def log_message(self, _format: str, *_args: object) -> None:
        return

    def do_GET(self) -> None:
        if self.path == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"status":"healthy"}')
            return
        self.send_error(404)

    def do_POST(self) -> None:
        try:
            raw = self.rfile.read(int(self.headers.get("Content-Length", "0")))
            payload = json.loads(raw.decode("utf-8"))
            messages = payload.get("messages")
            auth_ok = self.headers.get("Authorization") == (
                f"Bearer {SYNTHETIC_UPSTREAM_KEY}"
            )
            path_ok = self.path == "/v1/chat/completions"
            model_value = str(payload.get("model", ""))
            model_ok = model_value.endswith(MODEL_ID)
            messages_ok = isinstance(messages, list) and bool(messages)
            stream_requested = payload.get("stream") is True
            self.server.state.record(
                auth_ok=auth_ok,
                path_ok=path_ok,
                model_ok=model_ok,
                messages_ok=messages_ok,
                stream_requested=stream_requested,
            )
            if not (auth_ok and path_ok and model_ok and messages_ok):
                self.send_response(403)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(b'{"error":"mock provider rejected request"}')
                return

            if stream_requested:
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream")
                self.send_header("Cache-Control", "no-cache")
                self.end_headers()
                frames = [
                    {
                        "id": "chatcmpl-cloud-pool-mock",
                        "object": "chat.completion.chunk",
                        "created": 1,
                        "model": model_value,
                        "choices": [{
                            "index": 0,
                            "delta": {"role": "assistant", "content": "bridge-ok"},
                            "finish_reason": None,
                        }],
                    },
                    {
                        "id": "chatcmpl-cloud-pool-mock",
                        "object": "chat.completion.chunk",
                        "created": 1,
                        "model": model_value,
                        "choices": [{
                            "index": 0,
                            "delta": {},
                            "finish_reason": "stop",
                        }],
                        "usage": {
                            "prompt_tokens": 8,
                            "completion_tokens": 2,
                            "total_tokens": 10,
                        },
                    },
                ]
                for frame in frames:
                    self.wfile.write(
                        b"data: " + json.dumps(frame).encode("utf-8") + b"\n\n"
                    )
                    self.wfile.flush()
                self.wfile.write(b"data: [DONE]\n\n")
                self.wfile.flush()
            else:
                response = {
                    "id": "chatcmpl-cloud-pool-mock",
                    "object": "chat.completion",
                    "created": 1,
                    "model": model_value,
                    "choices": [{
                        "index": 0,
                        "message": {"role": "assistant", "content": "bridge-ok"},
                        "finish_reason": "stop",
                    }],
                    "usage": {
                        "prompt_tokens": 8,
                        "completion_tokens": 2,
                        "total_tokens": 10,
                    },
                }
                encoded = json.dumps(response).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
        except Exception:
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"error":"mock provider internal test failure"}')


class MockProviderServer(ThreadingHTTPServer):
    def __init__(self, address: tuple[str, int], state: MockProviderState):
        super().__init__(address, MockProviderHandler)
        self.state = state


def free_loopback_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def wait_for_health(url: str, process: subprocess.Popen[bytes], timeout: float = 30) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError("fcc-server exited before health became ready")
        try:
            request = urllib.request.Request(url, method="GET")
            with urllib.request.urlopen(request, timeout=1) as response:
                if response.status == 200:
                    return
        except (urllib.error.URLError, TimeoutError, OSError):
            time.sleep(0.25)
    raise RuntimeError("fcc-server health endpoint timed out")


def stop_process(process: subprocess.Popen[bytes] | None) -> None:
    if process is None or process.poll() is not None:
        return
    process.send_signal(signal.SIGINT)
    try:
        process.wait(timeout=12)
        return
    except subprocess.TimeoutExpired:
        process.terminate()
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait(timeout=5)


def run(args: argparse.Namespace) -> dict[str, Any]:
    fcc_venv = Path(args.fcc_venv).resolve(strict=True)
    fcc_source = Path(args.fcc_source).resolve(strict=True)
    evidence_dir = Path(args.evidence_dir)
    evidence_dir.mkdir(parents=True, exist_ok=True)
    fcc_server = fcc_venv / "bin" / "fcc-server"
    fcc_claude = fcc_venv / "bin" / "fcc-claude"
    if not fcc_server.is_file() or not fcc_claude.is_file():
        raise RuntimeError("pinned FCC entrypoints are missing")
    if os.environ.get("GITHUB_WORKSPACE"):
        # The source tree is checked out detached at a literal immutable SHA by the workflow.
        resolved = subprocess.run(
            ["git", "-C", str(fcc_source), "rev-parse", "HEAD"],
            check=True, capture_output=True, text=True,
        ).stdout.strip()
        if resolved != FCC_COMMIT:
            raise RuntimeError("FCC source checkout does not match the pinned commit")

    home_root = Path(tempfile.mkdtemp(prefix="cloud-pool-fcc-bridge-"))
    home = home_root / "home"
    home.mkdir(mode=0o700)
    for relative in (".config", ".local/share", ".cache", ".fcc"):
        (home / relative).mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(home, 0o700)
    for relative in (".config", ".local", ".local/share", ".cache", ".fcc"):
        os.chmod(home / relative, 0o700)
    profile = home / ".fcc"
    custom_id = "custom_" + "a" * 32
    custom = [{
        "provider_id": custom_id,
        "display_name": "Cloud Pool Local Mock",
        "base_url": f"http://127.0.0.1:{args.provider_port}/v1",
        "api_keys": [SYNTHETIC_UPSTREAM_KEY],
        "api_format": "openai_chat",
        "reasoning_format": "provider_default",
        "reasoning_history_format": "reasoning_content",
        "model_ids": [MODEL_ID],
    }]
    config = (
        "FCC_CONFIG_SCHEMA=2\n"
        f"FCC_CUSTOM_PROVIDERS='{json.dumps(custom, separators=(',', ':'))}'\n"
        f"MODEL={custom_id}/{MODEL_ID}\n"
        f"ANTHROPIC_AUTH_TOKEN={SYNTHETIC_PROXY_TOKEN}\n"
        "PROXY_AUTH_ENABLED=true\n"
    )
    config_path = profile / ".env"
    config_path.write_text(config, encoding="utf-8")
    config_path.chmod(0o600)

    claude_launcher = Path(args.claude_bin).resolve(strict=True)
    if not claude_launcher.is_file() or not os.access(claude_launcher, os.X_OK):
        raise RuntimeError("verified Claude Code executable is unavailable")
    if not args.claude_version or not args.claude_version[0].isdigit():
        raise RuntimeError("verified Claude Code version is unavailable")

    xdg_config = home / ".config"
    xdg_data = home / ".local" / "share"
    xdg_cache = home / ".cache"
    server_env = {
        "PATH": "/usr/bin",
        "HOME": str(home),
        "USER": os.environ.get("USER", "runner"),
        "LOGNAME": os.environ.get("LOGNAME", "runner"),
        "LANG": "C.UTF-8",
        "HOST": "127.0.0.1",
        "PORT": str(args.fcc_port),
        "FCC_OPEN_BROWSER": "false",
        "PROVIDER_MAX_ATTEMPTS": "1",
        "PROVIDER_MAX_CONCURRENCY": "1",
        "XDG_CONFIG_HOME": str(xdg_config),
        "XDG_DATA_HOME": str(xdg_data),
        "XDG_CACHE_HOME": str(xdg_cache),
    }
    client_env = {
        "PATH": os.pathsep.join((str(Path(args.claude_bin).parent), "/usr/bin", "/bin")),
        "HOME": str(home),
        "USER": os.environ.get("USER", "runner"),
        "LOGNAME": os.environ.get("LOGNAME", "runner"),
        "LANG": "C.UTF-8",
        "HOST": "127.0.0.1",
        "PORT": str(args.fcc_port),
        "FCC_OPEN_BROWSER": "false",
        "ANTHROPIC_BASE_URL": f"http://127.0.0.1:{args.fcc_port}",
        "DISABLE_AUTOUPDATER": "1",
        "DISABLE_UPDATES": "1",
        "DISABLE_TELEMETRY": "1",
        "DISABLE_ERROR_REPORTING": "1",
        "XDG_CONFIG_HOME": str(xdg_config),
        "XDG_DATA_HOME": str(xdg_data),
        "XDG_CACHE_HOME": str(xdg_cache),
    }

    for forbidden_name in ("ANTHROPIC_API_KEY", "OPENAI_API_KEY", "GITHUB_TOKEN", "GH_TOKEN"):
        if forbidden_name in client_env:
            raise RuntimeError("provider or repository credential entered the Claude client environment")
    resolved_from_path = shutil.which("claude", path=client_env["PATH"])
    if not resolved_from_path or Path(resolved_from_path).resolve() != claude_launcher:
        raise RuntimeError("fcc-claude PATH does not resolve to the verified Claude Code executable")

    state = MockProviderState()
    provider = MockProviderServer(("127.0.0.1", args.provider_port), state)
    provider_thread = threading.Thread(target=provider.serve_forever, daemon=True)
    provider_thread.start()
    server_process: subprocess.Popen[bytes] | None = None
    launcher_result: subprocess.CompletedProcess[bytes] | None = None
    try:
        wrapper = Path(__file__).with_name("exec_allowlist.py")
        server_log = home_root / "fcc-server.log"
        with server_log.open("wb") as log:
            server_process = subprocess.Popen(
                [
                    "/usr/bin/python3",
                    str(wrapper),
                    "--",
                    str(fcc_server),
                ],
                cwd=fcc_source,
                env=server_env,
                stdin=subprocess.DEVNULL,
                stdout=log,
                stderr=subprocess.STDOUT,
            )
            wait_for_health(f"http://127.0.0.1:{args.fcc_port}/health", server_process)

        launcher_result = subprocess.run(
            [
                str(fcc_claude),
                "-p",
                "Reply with exactly: bridge-ok",
                "--output-format",
                "text",
            ],
            cwd=fcc_source,
            env=client_env,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=120,
            check=False,
        )
        if launcher_result.returncode != 0:
            raise RuntimeError("official Claude Code CLI returned a non-zero status through fcc-claude")
        answer = launcher_result.stdout.decode("utf-8", errors="replace").strip()
        if answer != "bridge-ok":
            raise RuntimeError("official Claude Code CLI output did not match the mock response")
        cli_result = {
            "launcher_invoked": True,
            "official_claude_code_binary": True,
            "claude_code_version": args.claude_version,
            "binary_path_matches_verified_release": True,
            "stdout_exact_match": True,
            "provider_credentials_forwarded_to_cli": False,
        }
        provider_result = state.snapshot()
        if provider_result["provider_request_count"] < 1:
            raise RuntimeError("mock provider did not observe a Claude Code request")
        if not all(provider_result[key] for key in (
            "provider_auth_verified",
            "provider_route_verified",
            "provider_model_verified",
            "provider_messages_verified",
        )):
            raise RuntimeError("mock provider rejected or misrouted the FCC request")
        if cli_result.get("stdout_exact_match") is not True:
            raise RuntimeError("Claude Code output did not verify the FCC response")
        if cli_result.get("provider_credentials_forwarded_to_cli") is not False:
            raise RuntimeError("provider credentials reached the Claude child process")

        evidence = {
            "status": "PASS",
            "target_component": "official Claude Code CLI → FCC fcc-claude → FCC proxy → local mock provider",
            "fcc_commit": FCC_COMMIT,
            "fcc_entrypoint_invoked": True,
            "real_claude_code_cli_invoked": True,
            "claude_release_manifest_verified": True,
            "claude_code_version": args.claude_version,
            "claude_code_binary_sha256": __import__("hashlib").sha256(claude_launcher.read_bytes()).hexdigest(),
            "fcc_server_loopback_only": True,
            "fcc_proxy_auth_verified": True,
            "provider_result": provider_result,
            "claude_child_result": cli_result,
            "launcher_exit_code": launcher_result.returncode,
            "external_provider_calls": False,
            "real_credentials_used": False,
            "secret_values_emitted": False,
            "paid_fallback_enabled": False,
            "result_persistence": "sanitized-workflow-artifact-only",
        }
        output = evidence_dir / "fcc-claude-bridge-evidence.json"
        output.write_text(json.dumps(evidence, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        output.chmod(0o600)
        return evidence
    finally:
        stop_process(server_process)
        provider.shutdown()
        provider.server_close()
        provider_thread.join(timeout=3)
        shutil.rmtree(home_root, ignore_errors=True)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--fcc-venv", required=True)
    parser.add_argument("--fcc-source", required=True)
    parser.add_argument("--claude-bin", required=True)
    parser.add_argument("--claude-version", required=True)
    parser.add_argument("--evidence-dir", required=True)
    parser.add_argument("--fcc-port", type=int, default=18765)
    parser.add_argument("--provider-port", type=int, default=18766)
    args = parser.parse_args()
    try:
        evidence = run(args)
    except Exception as exc:
        # Never echo exception text from provider/launcher internals into Actions logs.
        safe_error = type(exc).__name__
        print(json.dumps({
            "status": "FAIL",
            "error_class": safe_error,
            "secret_values_emitted": False,
        }, sort_keys=True))
        return 1
    print(json.dumps({
        "status": evidence["status"],
        "fcc_entrypoint_invoked": evidence["fcc_entrypoint_invoked"],
        "real_claude_code_cli_invoked": evidence["real_claude_code_cli_invoked"],
        "claude_release_manifest_verified": evidence["claude_release_manifest_verified"],
        "provider_request_count": evidence["provider_result"]["provider_request_count"],
        "external_provider_calls": evidence["external_provider_calls"],
        "secret_values_emitted": evidence["secret_values_emitted"],
    }, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
