Status: CLAIMED 2026-12-09T23:29Z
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
- [ ] One test per effect (deterministic seed).
- [ ] Each skill visibly different in play; chain of 3 different heroes produces 3 distinct effects.

## Log
