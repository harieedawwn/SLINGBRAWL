# P15 — Shot budget, refunds, par, overdraft; enemy/boss HP; mini HP bars; QA-1
Status: DONE
Needs: P14
Touches: src/core/sim/**, src/core/run/**, src/core/combat/**, src/core/enemies/**, src/data/balance.json, src/data/enemies.json, src/data/bosses.json, src/data/biomes.json, src/data/schema.ts, src/ui/hud/**, src/view3d/aim.ts, src/view3d/hpbars.ts (new), src/view3d/view.ts, src/locales/vi.json, tests/**
Model: Sonnet 5.5 · medium — rules are numeric and fully testable in the pure core
Chain: ok
Deploy: no · Screenshots: ≤2
Read: docs/spec/v2/DECISIONS.md (2,3,4), docs/spec/v2/02_CHAOS_MODE_AND_COMBAT_SPEC.md §2 §3, docs/spec/v2/00_MANAGER_BRIEF.md §8 QA-1/QA-2. Skills: web-ui-multidevice.

## Do
1. Replace `charges` regen with per-wave budget (normal table; put Chaos numbers in data too, used in P18). Refunds: chain ×3+, interrupt, ≥2 kills in one shot; max +2 per shot; floating "+1 LƯỢT" event.
2. Par bonus at wave end: +15 Xu per spare shot (boss wave +20), quick 0.6 s count-up in the wave-end UI.
3. Overdraft (DECISIONS 4): counter shows `0 (ĐỔI MÁU)` blinking red; aim line/drag band turn deep red with a `-XX HP` tag next to the hero; core emits the cost before launch so the view can show it.
4. HP data per DECISIONS 2. Schema stays the single validation point.
5. Mini HP bars: 32×4 px look, dark 60% backing, red/orange fill, above each normal enemy; visible when <100% HP, when the aim preview passes through it, and always for elites. One InstancedMesh or one shared sprite batch, not a mesh per enemy per frame.
6. QA-1: wave 1 on Sân Thượng must pressure the team: enemies path around the centre fountain (or shrink/move it) and switch to active attack after 3.5 s idle.

## Done when
- [x] Core tests: budget per wave slot; each refund trigger; refund cap; par coins; overdraft 12/16/20% ignoring shield; lethal → 1 HP once; overdraft at 1 HP ends run; counter resets per wave.
- [x] Sim test: wave 1, team never launches for 10 s → team HP drops.
- [x] Data test: enemy HP = old × 1.7 (rounded 5), boss HP 1900/2600/3400.
- [x] `tools/bot/balance_bot` still finishes runs (retune budget only inside the spec ranges if it can't; log numbers).
- [x] typecheck, tests, build green.

## Log
- Shot budget: `balance.shots` (budget normal/chaos, refund, par, overdraft); `Game.charges` = shots left, `setBudget`, `refundShot` (all refunds incl. relic `kill_refund` go through it, cap +2/shot), `overdraftCost`, event `shotRefund`/`overdraft`/`par`; snapshot `overdraft` (HP cost of next shot, 0 if none). Run: `shotBudget(mode)`, `parBonus`. Regen and `chargeProgress` removed.
- Overdraft only when `combat` is on; plain physics games refuse a launch at 0 shots (sandbox budget 9).
- HP: enemies ×1.7 round 5 (100/155/185/75/120/170), bosses 1900/2600/3400; existing hpScale (+8%/wave, +70%/biome) kept.
- QA-1: `balance.idle` (3.5 s idle → walk ×1.8, windup range ×1.4) + enemies detour around bumpers (hydrant at centre) in `ai.ts`.
- View: `hpbars.ts` (2 InstancedMesh, billboard, 32×4 px; shows <100%, aim-hit, `elite:true`), aim goes dark red + `-XX HP` tag (`.hptag`) on overdraft, HUD counter replaces pips (`0 (ĐỔI MÁU)` blinking), `.parpop` 0.6 s count-up.
- Balance bot (12 runs/style): random 5/12 wins, greedy 2/12, human 3/12 — runs finish; no retune. Win rates look low: watch in P20.
- Gotcha: relic `fast_charge` (charge_regen) is now a dead effect and its desc is stale → P17 replaces it. `docs/spec/copy-vi.md` not updated (outside Touches): hud strings added in vi.json (`hud.overdraft`, `hud.hpTag`, `hud.par`, `float.refund` = "+1 LƯỢT").
- Not checked visually (no screenshots taken): check_devices passes on 7 sizes, no console errors.
