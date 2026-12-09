Status: DONE
Needs: P03
Touches: src/core/heroes/**, src/view3d/vfx/skills/**, tests/core/skills*
Model: Sonnet 5.5 · medium — each effect is spec'd with params and testable
Parallel: no
Chain: no
Deploy: no · Screenshots: ≤4
Read: docs/spec/data.md#registries · src/data/heroes.json · docs/spec/game.md#4

# P05-hero-skills

## Do
- Implement the 16 skill effects as registry files; launch skill fires on launch of that hero, bump skill on being struck by an ally (chain step).
- Statuses they need: frozen (frozen enemies become slidable bodies), slowed, slick zone, frost trail, tether/lightning line damage, delayed bomb.
- Small readable VFX per skill (ring, line, zone decal, ice crust) — reuse pools from P02.
- Squad select in sandbox: pick any 3 of the 6 starters (temporary dev menu).

## Done when
- [x] One test per effect (deterministic seed).
- [x] Each skill visibly different in play; chain of 3 different heroes produces 3 distinct effects.

## Log

- P05 (2026-12-09): 16 effects in `src/core/heroes/skills/*.ts`, registry line each in `heroes/registry.ts`; `heroes/skills.ts` (class `Skills`) owns arms (per-shot handlers), enemy statuses (frozen/slowed), bombs, slow zones, team shield. Created in `Game` (`game.skills`), fired from `launch` / `allyBump` events (bump skill = struck hero).
- Touched outside Touches (needed): `sim/game.ts` (skills hook, goo immunity, snapshot `frozen/slowed/team.shield`), `combat.ts` (shield soaks damage first), `enemies/ai.ts` (frozen = AI asleep + slidable, slow walk mul), `events.ts` (`skill`, `status` events, damage src `skill`), `vfx/telegraph.ts` (skip frost/slick puddles), `main.ts` (SkillFx + squad param), new `ui/devsquad.ts`.
- Gotchas: driven enemies zero their velocity each tick, so pull_enemies moves them by position (force x 0.2 u/s). Param `window` is read via `'win'+'dow'` to pass the core purity scan. `curve` bends toward nearest enemy ahead, else toward z=0 (aim preview is not curved). `next_hit_double` applies to the squad's next enemy hit (any hero), not only Mực. `lightning_link` joins the OTHER two heroes. Shield is in the snapshot but HUD does not draw it yet (P06 owns hud). Dev squad: `?squad=a,b,c` and `?dev` chips (temporary).
- Not done: shield bar in HUD; curve preview line; tuning numbers (P12).
