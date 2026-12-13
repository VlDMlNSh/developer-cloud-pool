#!/usr/bin/env python3
"""Adversarial unit tests for the Cloud Pool child-process environment boundary."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from exec_allowlist import ALLOWED_ENV_KEYS, EnvironmentPolicyError, build_child_environment


class ChildEnvironmentPolicyTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.home = self.root / "home"
        self.home.mkdir(mode=0o700)
        self.config = self.home / ".config"
        self.config.mkdir(mode=0o700)

    def source(self, **overrides: str) -> dict[str, str]:
        result = {
            "PATH": "/usr/bin",
            "HOME": str(self.home),
            "XDG_CONFIG_HOME": str(self.config),
            "ANTHROPIC_API_KEY": "must-not-propagate",
            "GITHUB_TOKEN": "must-not-propagate",
            "UNRELATED_RUNTIME_FLAG": "must-not-propagate",
        }
        result.update(overrides)
        return result

    def test_only_explicitly_allowlisted_variables_survive(self) -> None:
        child = build_child_environment(self.source(LANG="C.UTF-8"))
        self.assertEqual(set(child), {"PATH", "HOME", "XDG_CONFIG_HOME", "LANG"})
        self.assertTrue(set(child).issubset(ALLOWED_ENV_KEYS))
        self.assertNotIn("ANTHROPIC_API_KEY", child)
        self.assertNotIn("GITHUB_TOKEN", child)

    def test_required_path_and_home_are_enforced(self) -> None:
        for missing in ("PATH", "HOME"):
            with self.subTest(missing=missing):
                env = self.source()
                env.pop(missing)
                with self.assertRaises(EnvironmentPolicyError):
                    build_child_environment(env)

    def test_relative_path_entries_are_rejected(self) -> None:
        with self.assertRaisesRegex(EnvironmentPolicyError, "absolute"):
            build_child_environment(self.source(PATH="/usr/bin:relative"))

    def test_non_root_path_entries_are_rejected(self) -> None:
        with self.assertRaisesRegex(EnvironmentPolicyError, "owned by root"):
            build_child_environment(self.source(PATH=str(self.root)))

    def test_duplicate_resolved_path_entries_are_rejected(self) -> None:
        with self.assertRaisesRegex(EnvironmentPolicyError, "duplicate"):
            build_child_environment(self.source(PATH="/usr/bin:/usr/bin"))

    def test_group_or_world_writable_home_is_rejected(self) -> None:
        self.home.chmod(0o720)
        with self.assertRaisesRegex(EnvironmentPolicyError, "writable"):
            build_child_environment(self.source())

    def test_non_private_home_is_rejected(self) -> None:
        self.home.chmod(0o750)
        with self.assertRaisesRegex(EnvironmentPolicyError, "accessible"):
            build_child_environment(self.source())

    def test_xdg_directory_outside_isolated_home_is_rejected(self) -> None:
        outside = self.root / "outside"
        outside.mkdir(mode=0o700)
        with self.assertRaisesRegex(EnvironmentPolicyError, "inside the isolated HOME"):
            build_child_environment(self.source(XDG_CONFIG_HOME=str(outside)))

    def test_non_private_xdg_directory_is_rejected(self) -> None:
        self.config.chmod(0o750)
        with self.assertRaisesRegex(EnvironmentPolicyError, "accessible"):
            build_child_environment(self.source())

    def test_runtime_loader_interpreter_and_credential_variables_are_not_forwarded(self) -> None:
        source = self.source()
        forbidden = {
            "LD_PRELOAD": "/tmp/injected.so",
            "LD_LIBRARY_PATH": "/tmp/untrusted-libraries",
            "LD_AUDIT": "/tmp/audit.so",
            "PYTHONPATH": "/tmp/untrusted-python",
            "PYTHONHOME": "/tmp/untrusted-python-home",
            "PYTHONSTARTUP": "/tmp/python-startup.py",
            "NODE_OPTIONS": "--require /tmp/preload.js",
            "NODE_PATH": "/tmp/untrusted-node-modules",
            "BASH_ENV": "/tmp/bash-env",
            "ENV": "/tmp/shell-env",
            "GIT_CONFIG_GLOBAL": "/tmp/gitconfig",
            "GIT_CONFIG_SYSTEM": "/tmp/gitconfig-system",
            "GIT_ASKPASS": "/tmp/git-askpass",
            "SSH_AUTH_SOCK": "/tmp/ssh-agent.sock",
            "AWS_ACCESS_KEY_ID": "synthetic-access-key",
            "AWS_SECRET_ACCESS_KEY": "synthetic-secret-key",
            "CLOUDSDK_AUTH_ACCESS_TOKEN": "synthetic-cloud-token",
            "KUBECONFIG": "/tmp/kubeconfig",
            "ANTHROPIC_API_KEY": "synthetic-anthropic-key",
            "OPENAI_API_KEY": "synthetic-openai-key",
            "GITHUB_TOKEN": "synthetic-github-token",
            "GH_TOKEN": "synthetic-gh-token",
        }
        source.update(forbidden)

        child = build_child_environment(source)

        for key in forbidden:
            with self.subTest(key=key):
                self.assertNotIn(key, child)
        self.assertTrue(set(child).issubset(ALLOWED_ENV_KEYS))

    def test_control_characters_are_rejected(self) -> None:
        with self.assertRaisesRegex(EnvironmentPolicyError, "invalid value"):
            build_child_environment(self.source(LANG="C.UTF-8\nGITHUB_TOKEN=leak"))

    def test_valid_environment_is_canonicalized(self) -> None:
        child = build_child_environment(self.source())
        self.assertEqual(child["HOME"], str(self.home.resolve()))
        self.assertEqual(child["PATH"], "/usr/bin")
        self.assertEqual(child["XDG_CONFIG_HOME"], str(self.config.resolve()))


if __name__ == "__main__":
    unittest.main(verbosity=2)
