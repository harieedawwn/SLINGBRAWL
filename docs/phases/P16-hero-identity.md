# P16 — Distinct kits for the 6 starters (+ check 2 unlocks), hero select 4×2 (QA-6)
Status: CLAIMED 2026-12-10T13:47:03Z
Needs: P15
Touches: src/core/heroes/**, src/core/sim/game.ts (skill hooks only), src/data/heroes.json, src/data/schema.ts, src/ui/screens/** (hero select only), src/locales/vi.json, docs/spec/copy-vi.md (hero table), tests/**
Model: Sonnet 5.5 · medium — the kit table gives every number; one effect file per skill
Chain: ok
Deploy: no · Screenshots: ≤2
Read: docs/spec/v2/02_CHAOS_MODE_AND_COMBAT_SPEC.md §4, docs/spec/v2/01_NAMING_AND_COPY_V2.md §1, docs/spec/copy-vi.md. Skills: art-direction (UI copy), web-ui-multidevice.

## Do
1. Implement each starter's Launch + Bump skill and its trade-off exactly as the §4 table (HP, mass/speed, numbers). Reuse existing effect files where they fit; new behaviour = new file + registry line. Descriptions are templates filled from params.
2. Bọ Cánh Cứng (reflect armour + straight pierce) and Gấu Trúc Đỏ (2 mini bombs along the path, 0.6 s fuse): align their kits to the kit's one-line roles, keep them balanced against starters.
3. Hero select: 4×2 grid (8 slots, locked ones shown locked), a summary card for the focused hero: HP, weight/speed, Bắn skill, Đụng skill, điểm yếu. Fits 740×360 without scrolling the grid.
4. Update copy-vi.md hero table to the new kits.

## Done when
- [ ] One core test per skill effect (trigger + number), incl. Mèo Đen pass-through window 0.35 s, Ếch Xanh stacking cap 5, Rái Cá every 2nd contact.
- [ ] Data test: no two starters share both the same launch and bump effect ids.
- [ ] Playwright: select screen at 740×360 and 1280×720 shows 8 cards in 2 rows, no overflow.
- [ ] typecheck, tests, build green.

## Log
