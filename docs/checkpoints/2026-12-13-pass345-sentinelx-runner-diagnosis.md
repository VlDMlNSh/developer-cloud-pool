# PASS345 checkpoint — SentinelX runner failure diagnosis and browser path correction

- Date: 2026-12-13
- Status: PR #269 implementation VERIFIED by exact-head CI (2/2 SUCCESS); runtime qualification NOT RUN after fix.
- Canonical base: `Основной` @ `6ca79d8cf474a5bfb3cc109a86007d4135271651`.
- Feature branch: `fix/sentinelx-agent-browser-service-path`.
- PR #269 head: `7528191dc6cc3308adf4fa45b7ef3b3c6315269e`; OPEN / DRAFT / UNMERGED at checkpoint.
- Failure diagnosis:
  - Run `49088054572`: SentinelX installer SUCCESS; browser runtime FAILED because service user could not resolve `agent-browser` from PATH (exit 127); teardown SUCCESS.
  - Run `49088119446`: later enrollment failed at installer line 520 after the earlier successful install had consumed the one-time enrollment code. Pinned upstream `enroll.py` explicitly documents single-use codes.
- Fix: resolve the Agent Browser executable path under the runner identity and invoke the absolute path for service-user install/doctor/close. Add fixed allowlisted enrollment failure categories; raw output remains withheld.
- Exact-head CI:
  - SentinelX Runner Contract run `49088433966`, job `150999204917`: SUCCESS.
  - Pool Contract Validation run `49088433965`, job `150999204970`: SUCCESS.
- Changed workflow blob: `a12195d571683dc3fbe28deeae97fb77949495a2`.
- Changed tests blob: `482ce08cf5cd5dfdf3376046bd9f95bdeb8de3fe`.
- No secrets read, no raw installer output exposed, no physical host enabled, no paid fallback, no production action, Gemini or Claude dispatch.
- Next: revalidate PR #269 reviews/mergeability and owner merge. Then replace the consumed Actions enrollment code with a fresh one-time code and perform exactly one bounded manual dispatch; verify connected host capabilities/allowlist, read-only Agent Browser smoke and teardown.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
