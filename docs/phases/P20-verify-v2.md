# P20 — Verify pass against the v2 spec, release 2.0.0
Status: CLAIMED 2026-12-10T14:41:47Z
Needs: P18 P19
Touches: anything needed for fixes found; package.json (version), docs/**
Model: Sonnet 5.5 · high — verify pass; cheaper than building at high
Chain: no
Deploy: yes · Screenshots: ≤4
Read: docs/spec/v2/* (all), docs/phases/P14–P19 Logs.

## Do
Report only spec gaps, missing edge-case tests, and correctness or data-loss bugs. Skip style. Paste the command output that proves each claim. Then fix what you found.
1. Walk 00_MANAGER_BRIEF.md §1–§8 item by item; mark each Done / Gap with evidence.
2. Scripted Playwright run (no manual play): menu → Chơi Thường wave 1 with 4 launches; overdraft reached by forcing budget 0 via a debug query flag; Hỗn Loạn wave 1; draft screen; hero select. Fail on any console error.
3. Save migration v1 → v3 and v2 → v3 tests.
4. Bump version to 2.0.0, release notes in this Log (what changed, what still needs a real device), update docs/HISTORY.md and HANDOFF.md current state, move P14–P19 to docs/phases/archive/.

## Done when
- [ ] Every brief item marked with evidence; all gaps fixed or listed under "Còn lại".
- [ ] check_devices 7/7, typecheck, tests, build green; commit with `[deploy]`.

## Log
