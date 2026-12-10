# P17 — 36 relics, stacking, draft of 4 + reroll, new relic card UI
Status: DONE
Needs: P16
Touches: src/core/relics/**, src/core/run/draft*, src/core/run/economy*, src/data/relics.json, src/data/balance.json, src/data/schema.ts, src/ui/screens/** (draft, shop, relic list), src/ui/components/**, src/ui/icons/** (new), src/ui/styles.css, src/locales/vi.json, tests/**
Model: Sonnet 5.5 · medium — 36 entries with explicit numbers; hooks already exist
Chain: ok
Deploy: no · Screenshots: ≤3
Read: docs/spec/v2/DECISIONS.md (5,6,8), docs/spec/v2/01_NAMING_AND_COPY_V2.md §5, docs/spec/v2/03_3D_MODELS_AND_MOBILE_PERF_GUIDE.md §4, look once at docs/reference/v2/06_relic_cards_ui_tiers.jpg. Skills: art-direction, web-ui-multidevice.

## Do
1. relics.json: 36 entries per §5 (map old 24 by closest effect, keep ids; DECISIONS 6). `stackable`, per-stack params. Effects only through the existing hooks. Mode-aware stack cap (3 normal / 99 chaos; mode flag comes from run config, chaos wiring itself is P18).
2. Draft: card count and free rerolls come from data (normal stays 3 cards; P18 sets chaos to 4 + 1 free reroll). Relics "Đổi Bài Miễn Phí", "Thẻ Giảm Giá", "Túi Xu", "Hộp Quà", "Kho Báu", "Đạn Dự Phòng", "Tái Nạp Nhanh", "Huyết Chiến" hook into P15's shot/coin systems.
3. Card UI per §4 colours: Common cream/stone, Rare deep blue/cyan, Epic + Tiến Hoá deep purple/brass. Layout: rarity badge + `×N` → inline SVG icon (one small SVG per relic, in `src/ui/icons/relics/`, 24×24 viewBox, stroke style consistent) → name → 1–2 lines with numbers bold → optional "Cộng hưởng: …" tag. Matte depth via borders/shadows, no rainbow gradients, no images.
4. Names follow the naming rules (plain names; stylish names only for Epic/evolution).

## Done when
- [ ] Data test: 36 relics, unique ids, every template placeholder filled, every effect id registered, every relic has an icon.
- [ ] Core tests: stacking adds linearly; normal cap 3; Băng 3 stacks freezes 1.5 s; one test per new hook-based effect family.
- [ ] Old save with a removed relic id loads without error.
- [ ] Playwright: draft at 740×360 and 1280×720, 3 and 4 cards, no overflow; `tools/slop_scan.py src` (if present) clean.
- [ ] typecheck, tests, build green.

## Log
- 36 relics in `relics.json` (ids kept where an old relic mapped; 12 old ones dropped: push_glove, backstab, oil_trail, counter_punch, overload, giant_marble, wall_warp, last_stand, ...). New schema fields `scale` (param keys that grow per stack) and `synergy`; balance `run.stackCap` / `run.draft`.
- Engine: `stacksOf`, `maxed()`, `cap` (3 normal; `Run.chaos` flag + cap 99 for P18). Save has optional `stacks`; unknown ids dropped on restore.
- Run: `cards`, `freeRerolls`, gift draft at biome start (Hộp Quà), `extraShots`, `shopMul`, par coins x coinMul. Mods added: freeRerolls, shopMul, extraShots, overdraftSub, aimMul, maxHpAdd, giftPicks.
- UI: draft cards per §4 colours, inline SVG icons in `src/ui/icons/relics/*.svg`, ×N badge, bold numbers, "Cộng hưởng" tag. `main.ts` got 3 wiring lines (stacks, freeRerolls).
- Gotchas: Mắt Đại Bàng sets `mods.aimMul` but `view3d/aim.ts` is outside Touches, so the aim line is NOT longer yet (follow-up). Lửa is burn-on-hit, not a floor trail. Cố Thủ has damage only (no fire rate). Fabricated `enemyHit` events in tests also trigger other listeners, so assert on tick counts, not raw damage. `tools/check_p17.mjs` = draft overflow check.
