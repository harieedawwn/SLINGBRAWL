# P16 — Distinct kits for the 6 starters (+ check 2 unlocks), hero select 4×2 (QA-6)
Status: DONE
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
- [x] One core test per skill effect (trigger + number), incl. Mèo Đen pass-through window 0.35 s, Ếch Xanh stacking cap 5, Rái Cá every 2nd contact.
- [x] Data test: no two starters share both the same launch and bump effect ids.
- [x] Playwright: select screen at 740×360 and 1280×720 shows 8 cards in 2 rows, no overflow.
- [x] typecheck, tests, build green.

## Log
- 13 new effect files (armor_stun, cushion, aim_ally, heal_chain, heal_cleanse, phase_through, tempo, spring_stack, tongue_pull, every_n_zap, tether_zap, reflect_pierce, mini_bombs); pierce_first got `ignoreShield`. Old effects stay registered (tests swap them in with `kit()`).
- Core plumbing: Arm gets onBumper/onChain; Skills gets hitScale (per-shot damage mul), phase (pass-through window, game.ts collidePair calls `skills.isPhasing/phaseHit`), heal(), nearestEnemy(). `stats.dmgMul` (optional, schema) = permanent damage trade-off (Axolotl 0.85). Heroes also have `weak` + `weight` text for the select card.
- Gotchas: param name `window` trips purity test (DOM global) → `span`. Axolotl "cleanse" is a no-op (heroes carry no ailments). Rái Cá "weak vs boss" and Capy/Shiba/Bọ speed/bounce trade-offs are stats + text only, no special boss rule.
- Hero select: 4×2 grid + summary card (HP, weight/speed, Bắn, Đụng, Điểm yếu); tap focuses and toggles. `node tools/check_p16.mjs <url>` passes at 740×360, 640×360, 1280×720. Screenshots dir is read-denied, so layout checked by numbers only.

