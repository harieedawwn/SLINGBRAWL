#!/usr/bin/env python3
"""PreToolUse hook: run noisy build/test commands with full output in /tmp/cmd-*.log.
Claude sees only error-looking lines, a 12-line tail and the exit code.
Skips commands that already pipe/redirect. Escape hatch: prefix QUIET_OFF=1."""
import json, re, sys, time

NOISY = re.compile(r"^\s*(npm (run )?(test|build|typecheck)|npx (vitest|tsc|vite|playwright)|node tools/check_devices\.mjs)\b")

def main():
    try:
        data = json.load(sys.stdin)
    except Exception:
        return
    cmd = (data.get("tool_input") or {}).get("command", "")
    if not cmd or "QUIET_OFF=1" in cmd or "|" in cmd or ">" in cmd or "&&" in cmd or ";" in cmd:
        return
    if not NOISY.search(cmd):
        return
    log = f"/tmp/cmd-{int(time.time())}.log"
    wrapped = (
        f"( {cmd} ) > {log} 2>&1; rc=$?; "
        f"grep -n -i -E 'error|fail|✗|×|TS[0-9]{{4}}' {log} | grep -v -i 'no error' | head -40; "
        f"echo '--- tail ---'; tail -12 {log}; echo \"exit=$rc log={log}\"; exit $rc"
    )
    out = dict(data.get("tool_input") or {})
    out["command"] = wrapped
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "allow",
        "permissionDecisionReason": "quiet build/test wrapper",
        "updatedInput": out}}))

main()
