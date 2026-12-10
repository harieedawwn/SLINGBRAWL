# P20 — Verify pass against the v2 spec, release 2.0.0
Status: DONE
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
- [x] Every brief item marked with evidence; all gaps fixed or listed under "Còn lại".
- [x] check_devices 7/7, typecheck, tests, build green; commit with `[deploy]`.

## Log
- Brief check (evidence from data/greps): §1 no "daily" left in src, 6 evolutions, chaos cards 4. §2 budget 9/9/10/11 normal, overdraft test 43 HP at 0 shots. §3 bosses 1900/2600/3400. §4 8 heroes with kits (P16 tests). §5 old names grep = 0 hits. §6 hero_fit test + P19 lineup. §7 combo_tier_1..5 in public/audio/sfx, bgm silent if missing. §8 presets/QA-1..8 in P14/P15 logs.
- Playwright `tools/check_p20.mjs`: normal wave 4 launches, forced budget 0 overdraft (-43 HP), Hỗn Loạn, draft, hero select: all pass, 0 console errors. check_devices 7/7. `tests/core/migrate.test.ts` covers run save + profile v1/v2 -> v3. 209 tests green.
- v2.0.0 notes: 2 modes, shot budget, 36 relics, 8 kit heroes, 3 presets. Còn lại (real device): fps on phones, preset auto-drop (no toast UI), Mắt Đại Bàng aim length (aim.ts), elite gold rim, tread/concrete not on arena, win rate looks low (balance bot 2-5/12).
