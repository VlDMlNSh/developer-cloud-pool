#!/usr/bin/env python3
"""Static security contract tests for the ephemeral SentinelX runner workflow."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = (ROOT / ".github/workflows/sentinelx-ephemeral-runner.yml").read_text()
RUNNER_WORKFLOW = (ROOT / ".github/workflows/sentinelx-ephemeral-runner-dispatch.yml").read_text()
POLICY = (ROOT / ".agent-browser/free-web-surfing.json").read_text()
ACTIONS = (ROOT / ".agent-browser/public-read-only-policy.json").read_text()


class SentinelXWorkflowContract(unittest.TestCase):
    def test_only_manual_dispatch_runs_host_job(self):
        self.assertIn("pull_request:", WORKFLOW)
        self.assertNotIn("workflow_dispatch:", WORKFLOW)
        self.assertIn("workflow_dispatch:", RUNNER_WORKFLOW)
        self.assertNotIn("pull_request:", RUNNER_WORKFLOW)
        self.assertIn("if: github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/Основной'", RUNNER_WORKFLOW)

    def test_minimal_permissions_and_serialized_execution(self):
        self.assertIn("permissions:\n  contents: read", WORKFLOW)
        self.assertIn("permissions:\n  contents: read", RUNNER_WORKFLOW)
        self.assertIn("group: sentinelx-ephemeral-runner-contract", WORKFLOW)
        self.assertIn("group: sentinelx-ephemeral-runner", RUNNER_WORKFLOW)
        self.assertIn("cancel-in-progress: false", WORKFLOW)
        self.assertIn("cancel-in-progress: false", RUNNER_WORKFLOW)
        self.assertIn("timeout-minutes: 16", RUNNER_WORKFLOW)

    def test_one_time_code_is_secret_only_and_masked(self):
        self.assertIn("secrets.SENTINELX_ENROLL_CODE", RUNNER_WORKFLOW)
        self.assertIn("::add-mask::", RUNNER_WORKFLOW)
        self.assertNotIn("\n    env:\n      SENTINELX_ENROLL_CODE", RUNNER_WORKFLOW)
        self.assertIn("Enrollment helper was not pinned", RUNNER_WORKFLOW)
        self.assertIn('git init --quiet "$stage"', RUNNER_WORKFLOW)
        self.assertIn('git -C "$stage" fetch --quiet --depth 1 origin "$ref"', RUNNER_WORKFLOW)
        self.assertIn('git -C "$stage" checkout --quiet --detach FETCH_HEAD', RUNNER_WORKFLOW)
        self.assertNotIn('git clone --quiet --depth 1 --no-checkout', RUNNER_WORKFLOW)
        self.assertNotIn("workflow_dispatch:\n    inputs:", RUNNER_WORKFLOW)
        self.assertNotIn("echo \"$SENTINELX_ENROLL_CODE\"", RUNNER_WORKFLOW)
        self.assertNotIn("printf '%s' \"$SENTINELX_ENROLL_CODE\"", RUNNER_WORKFLOW)

    def test_no_secret_persistence_or_artifact_upload(self):
        for forbidden in ("upload-artifact", "actions/cache", "SENTINELX_ENROLL_CODE >>", "GITHUB_OUTPUT"):
            self.assertNotIn(forbidden, RUNNER_WORKFLOW)

    def test_sentinelx_is_browser_only_and_filesystem_tools_are_disabled(self):
        expected_disabled = (
            "          disabled_ops:\n"
            "            - script_run\n"
            "            - service\n"
            "            - restart\n"
            "            - edit\n"
            "            - edit_upload_init\n"
            "            - edit_upload_file\n"
            "            - edit_upload_complete\n"
            "            - upload_file\n"
            "            - upload_init\n"
            "            - upload_chunk\n"
            "            - upload_complete\n"
            "            - file_export_init\n"
            "            - file_export_chunk\n"
            "            - file_export_complete\n"
            "            - read\n"
            "            - list\n"
            "            - search\n"
            "            - project_snapshot\n"
            "            - git\n"
            "            - read_audit\n"
            "            - move\n"
            "            - copy\n"
            "            - delete\n"
            "            - chmod\n"
            "            - chown\n"
        )
        self.assertIn(expected_disabled, RUNNER_WORKFLOW)
        self.assertIn("          file_ops:\n            paths: []", RUNNER_WORKFLOW)
        self.assertIn("          exec_mode: strict\n          allowed_commands:\n            - agent-browser", RUNNER_WORKFLOW)
        self.assertNotIn("          services:", RUNNER_WORKFLOW)

    def test_installer_log_is_private_and_removed(self):
        self.assertIn("          umask 077", RUNNER_WORKFLOW)
        self.assertEqual(RUNNER_WORKFLOW.count('rm -f "$RUNNER_TEMP/sentinelx-install.log"'), 2)
        self.assertIn("SentinelX installer diagnostic:", RUNNER_WORKFLOW)
        self.assertIn("SentinelX installer command basename:", RUNNER_WORKFLOW)
        self.assertIn('exit "$install_rc"', RUNNER_WORKFLOW)
        self.assertNotIn('cat "$RUNNER_TEMP/sentinelx-install.log"', RUNNER_WORKFLOW)
        self.assertNotIn('tail -n', RUNNER_WORKFLOW)

    def test_sentinelx_is_least_privilege(self):
        self.assertRegex(RUNNER_WORKFLOW, r"disabled_ops:\s+- script_run")
        self.assertIn("exec_mode: strict", RUNNER_WORKFLOW)
        self.assertRegex(RUNNER_WORKFLOW, r"allowed_commands:\s+- agent-browser")
        self.assertNotIn("SENTINELX_ENABLE_SUDO", RUNNER_WORKFLOW)

    def test_installer_and_agent_revisions_are_pinned(self):
        self.assertIn("918fa351cf1c487780e732f1ec50c49f8d0bcfa4", RUNNER_WORKFLOW)
        self.assertIn("5ea199dfbfe8da1b11f1013c51dd628775ee98ce", RUNNER_WORKFLOW)
        self.assertIn("agent-browser@0.45.0", RUNNER_WORKFLOW)

    def test_cleanup_is_unconditional_and_tears_down_identity(self):
        self.assertIn("if: always()", RUNNER_WORKFLOW)
        self.assertIn("systemctl disable --now sentinelx-cloud-core.service", RUNNER_WORKFLOW)
        cleanup_paths = (
            "/opt/sentinelx-browser",
            "/opt/sentinelx-cloud-core",
            "/etc/sentinelx",
        )
        self.assertIn("sudo rm -rf \\\n", RUNNER_WORKFLOW)
        for cleanup_path in cleanup_paths:
            self.assertIn(cleanup_path, RUNNER_WORKFLOW)

        self.assertIn("/etc/systemd/system/multi-user.target.wants/sentinelx-cloud-core.service", RUNNER_WORKFLOW)
        self.assertIn("sudo groupdel sentinelx", RUNNER_WORKFLOW)
        self.assertIn("userdel sentinelx", RUNNER_WORKFLOW)
        self.assertEqual(RUNNER_WORKFLOW.count("      - name: Install browser runtime for the SentinelX service identity"), 1)
        self.assertEqual(RUNNER_WORKFLOW.count("      - name: Open bounded remote-control window"), 1)
        self.assertEqual(RUNNER_WORKFLOW.count("      - name: Tear down SentinelX host and browser state"), 1)
        self.assertLess(RUNNER_WORKFLOW.index("      - name: Open bounded remote-control window"), RUNNER_WORKFLOW.index("      - name: Tear down SentinelX host and browser state"))
        self.assertTrue(RUNNER_WORKFLOW.rstrip().endswith(
            'echo "SentinelX ephemeral teardown VERIFIED: service inactive, identity and group absent, runtime paths removed."'
        ))

    def test_browser_policy_is_default_deny_and_read_focused(self):
        self.assertIn('"default": "deny"', ACTIONS)
        self.assertIn('"allow": [\n    "navigate",\n    "snapshot",\n    "close"', ACTIONS)
        self.assertIn('"contentBoundaries": true', POLICY)
        self.assertIn('"maxOutput": 30000', POLICY)
        self.assertIn('"actionPolicy": "/opt/sentinelx-cloud-core/.agent-browser/public-read-only-policy.json"', POLICY)


    def test_agent_browser_uses_absolute_executable_for_service_user(self):
        self.assertIn('agent_browser_bin="$(command -v agent-browser)"', RUNNER_WORKFLOW)
        self.assertIn('AGENT_BROWSER_CONFIG=/opt/sentinelx-cloud-core/.agent-browser/free-web-surfing.json', RUNNER_WORKFLOW)
        self.assertIn('AGENT_BROWSER_ACTION_POLICY=/opt/sentinelx-cloud-core/.agent-browser/public-read-only-policy.json', RUNNER_WORKFLOW)
        self.assertIn('AGENT_BROWSER_SOCKET_DIR=/run/sentinelx-agent-browser', RUNNER_WORKFLOW)
        self.assertIn('sudo install -d -o sentinelx -g sentinelx -m 0700 /run/sentinelx-agent-browser', RUNNER_WORKFLOW)
        self.assertIn('XDG_CONFIG_HOME=/run/sentinelx-agent-browser/chrome-config', RUNNER_WORKFLOW)
        self.assertIn('XDG_CACHE_HOME=/run/sentinelx-agent-browser/chrome-cache', RUNNER_WORKFLOW)
        self.assertIn('root_chrome_bin="/opt/sentinelx-browser/$(basename "$chrome_dir")/chrome"', RUNNER_WORKFLOW)
        self.assertIn('sudo chown -R root:root /opt/sentinelx-browser', RUNNER_WORKFLOW)
        self.assertIn('sudo chmod -R a-w /opt/sentinelx-browser', RUNNER_WORKFLOW)
        self.assertIn('/opt/sentinelx-browser/chrome-*/chrome flags=(unconfined)', RUNNER_WORKFLOW)
        self.assertIn('            userns,', RUNNER_WORKFLOW)
        self.assertIn('sudo apparmor_parser -r /etc/apparmor.d/agent-browser-chrome', RUNNER_WORKFLOW)
        self.assertIn('AGENT_BROWSER_EXECUTABLE_PATH="$chrome_bin"', RUNNER_WORKFLOW)
        self.assertIn('sudo apparmor_parser -R /etc/apparmor.d/agent-browser-chrome', RUNNER_WORKFLOW)
        self.assertIn("sudo rm -rf " + chr(92) + "\n", RUNNER_WORKFLOW)
        self.assertIn("/opt/sentinelx-browser", RUNNER_WORKFLOW)
        self.assertNotIn('CHROME_DEVEL_SANDBOX', RUNNER_WORKFLOW)
        self.assertIn('AGENT_BROWSER_SOCKET_DIR=/run/sentinelx-agent-browser', RUNNER_WORKFLOW[RUNNER_WORKFLOW.index('      - name: Tear down SentinelX host and browser state'):])
        self.assertIn('"$agent_browser_bin" doctor --offline --quick --json', RUNNER_WORKFLOW)
        self.assertIn('Agent Browser doctor failed check:', RUNNER_WORKFLOW)
        self.assertIn('"$agent_browser_bin" skills get core', RUNNER_WORKFLOW)
        self.assertIn('Agent Browser core skill loaded: sha256=', RUNNER_WORKFLOW)
        self.assertLess(
            RUNNER_WORKFLOW.index('"$agent_browser_bin" skills get core'),
            RUNNER_WORKFLOW.index('"$agent_browser_bin" open https://example.com')
        )
        self.assertIn('"$agent_browser_bin" open https://example.com', RUNNER_WORKFLOW)
        self.assertNotIn('"$agent_browser_bin" open about:blank', RUNNER_WORKFLOW)
        self.assertIn('"example.com"', POLICY)
        self.assertIn('"$agent_browser_bin" snapshot >/dev/null', RUNNER_WORKFLOW)
        self.assertIn('"$agent_browser_bin" close', RUNNER_WORKFLOW)
        self.assertNotIn('sudo -u sentinelx env HOME=/opt/sentinelx-cloud-core agent-browser ', RUNNER_WORKFLOW)

    def test_installer_failure_category_is_allowlisted_and_non_sensitive(self):
        for category in (
            "enrollment_code_already_used",
            "enrollment_code_invalid_or_expired",
            "host_disabled",
            "enrollment_input_empty",
            "unclassified",
        ):
            self.assertIn(f"SentinelX installer failure category: {category}", RUNNER_WORKFLOW)
        self.assertNotIn('echo "$SENTINELX_ENROLL_CODE"', RUNNER_WORKFLOW)


    def test_chrome_startup_diagnostic_is_bounded_private_and_sandboxed(self):
        self.assertIn('sudo -u sentinelx find /opt/sentinelx-cloud-core/.agent-browser/browsers', RUNNER_WORKFLOW)
        self.assertIn('! sudo -u sentinelx test -x "$chrome_bin"', RUNNER_WORKFLOW)
        self.assertIn('sudo -u sentinelx test -s "$direct_profile/DevToolsActivePort"', RUNNER_WORKFLOW)
        self.assertIn('--remote-debugging-address=127.0.0.1', RUNNER_WORKFLOW)
        self.assertIn('--remote-debugging-port=0', RUNNER_WORKFLOW)
        self.assertIn('--user-data-dir="$direct_profile"', RUNNER_WORKFLOW)
        self.assertIn('timeout 12s sudo -u sentinelx env', RUNNER_WORKFLOW)
        self.assertIn('TMPDIR=/run/sentinelx-agent-browser', RUNNER_WORKFLOW)
        self.assertIn('XDG_RUNTIME_DIR=/run/sentinelx-agent-browser', RUNNER_WORKFLOW)
        self.assertIn('XDG_CONFIG_HOME=/run/sentinelx-agent-browser/chrome-config', RUNNER_WORKFLOW)
        self.assertIn('XDG_CACHE_HOME=/run/sentinelx-agent-browser/chrome-cache', RUNNER_WORKFLOW)
        self.assertIn('AGENT_BROWSER_EXECUTABLE_PATH="$chrome_bin"', RUNNER_WORKFLOW)
        self.assertIn('sudo apparmor_parser -r /etc/apparmor.d/agent-browser-chrome', RUNNER_WORKFLOW)
        self.assertIn('timeout 15s sudo -u sentinelx env', RUNNER_WORKFLOW)
        self.assertIn('exit=bounded_after_ready', RUNNER_WORKFLOW)
        self.assertIn('DevToolsActivePort', RUNNER_WORKFLOW)
        self.assertIn('Chrome direct probe:', RUNNER_WORKFLOW)
        self.assertIn('Agent Browser open diagnostic:', RUNNER_WORKFLOW)
        self.assertIn('crashpad_connection_reset', RUNNER_WORKFLOW)
        self.assertIn('sandbox_initialization', RUNNER_WORKFLOW)
        self.assertIn('unclassified', RUNNER_WORKFLOW)
        self.assertNotIn('--no-sandbox', RUNNER_WORKFLOW)
        self.assertNotIn('cat "$direct_stderr"', RUNNER_WORKFLOW)
        self.assertNotIn('cat "$agent_open_log"', RUNNER_WORKFLOW)


    def test_cleanup_verifies_teardown_and_fails_closed(self):
        cleanup = RUNNER_WORKFLOW.split(
            '      - name: Tear down SentinelX host and browser state', 1
        )[1]
        self.assertIn('if: always()', cleanup)
        self.assertIn('cleanup_failed=0', cleanup)
        self.assertIn('cleanup_failed=1', cleanup)
        self.assertIn('systemctl disable --now sentinelx-cloud-core.service', cleanup)
        self.assertIn('service_identity_remove', cleanup)
        self.assertIn('service_still_active', cleanup)
        self.assertIn('service_identity_remains', cleanup)
        self.assertIn('residual_path=$residual_path', cleanup)
        self.assertIn('if [[ "$cleanup_failed" -ne 0 ]]; then', cleanup)
        self.assertIn('exit 1', cleanup)
        self.assertIn('SentinelX ephemeral teardown VERIFIED', cleanup)
        self.assertNotIn('cleanup attempted.', cleanup)


if __name__ == "__main__":
    unittest.main()
