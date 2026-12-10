# P17 — 36 relics, stacking, draft of 4 + reroll, new relic card UI
Status: CLAIMED 14:02Z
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
