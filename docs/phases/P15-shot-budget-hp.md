# P15 — Shot budget, refunds, par, overdraft; enemy/boss HP; mini HP bars; QA-1
Status: CLAIMED 13:37Z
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
- [ ] Core tests: budget per wave slot; each refund trigger; refund cap; par coins; overdraft 12/16/20% ignoring shield; lethal → 1 HP once; overdraft at 1 HP ends run; counter resets per wave.
- [ ] Sim test: wave 1, team never launches for 10 s → team HP drops.
- [ ] Data test: enemy HP = old × 1.7 (rounded 5), boss HP 1900/2600/3400.
- [ ] `tools/bot/balance_bot` still finishes runs (retune budget only inside the spec ranges if it can't; log numbers).
- [ ] typecheck, tests, build green.

## Log
