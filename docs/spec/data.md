# Data files and registries

All files in `src/data/` carry `"version": 2` and are validated by `src/data/schema.ts` (zod) at load and in a unit test. A bad edit must fail with the file, the entry id and the field name.

| File | Holds |
|---|---|
| `balance.json` | physics, aim, time, shake, charges, shot, chain, combat, run, meta numbers |
| `heroes.json` | 8 heroes: stats, model recipe, `launch` / `bump` skill = `{effect, params, desc}` |
| `enemies.json` | 6 enemies: hp, radius, mass, walk, range, traits, `attack` block (state machine params) |
| `bosses.json` | 3 bosses: phases → attacks with telegraph times |
| `biomes.json` | arena size, friction, bumpers, floor zones, waves, palette |
| `relics.json` | 24 relics: rarity, hook, effect, params, desc template, group (1 stat, 2 event, 3 new object) |
| `../locales/vi.json` | all UI text with `{placeholders}` |

## Templates
`desc` strings use `{param}` filled from `params` (`fillTemplate(desc, params)`). A unit test fails if a template names a param that does not exist.

## Registries (1 file + 1 line each)
- **Hero skill effects** (`src/core/heroes/skills/`): `pull_enemies`, `shockwave`, `pierce_first`, `ally_speed_boost`, `curve`, `slick_zone`, `backstab`, `next_hit_double`, `frost_trail`, `freeze_nova`, `no_wall_loss`, `lightning_link`, `immune_slow`, `spring_pad`, `blast_first`, `delayed_bomb`. Signature: `(ctx: SkillCtx, hero: Body, params) => void`, with `ctx` giving read access to the world, a damage API, zone/status spawners and the event bus.
- **Enemy attack kinds** (`src/core/enemies/attacks/`): `dash`, `spit`, `burst`, `fuse`. The state machine (`approach → windup → attack → recover → cooldown`) is shared; kinds only implement `start`, `update`, `end`.
- **Boss attack kinds** (`src/core/enemies/boss/`): `spit_puddles`, `summon`, `roll`, `fire_lanes`, `spin_pull_blast`, `throw_ice_blocks`, `ice_armor`.
- **Relic effects** (`src/core/relics/effects/`): one per `effect` value in `relics.json`. Passive effects return stat modifiers; hook effects receive the event payload.
- **Model recipes** (`src/view3d/actors/recipes/`): `capy` (port from preview), `shiba`, `axolotl`, `cat`, `frog`, `otter`, `beetle`, `red_panda`; enemies `spray_jelly` (port), `goo_blob`, `trash_golem`, `firecracker`, `sauce_bottle`, `bun`; bosses `aerosol_king`, `giant_pan`, `concrete_snowman`. Every recipe shares the Jelly rig and the 3×2 face atlas layout so expressions work everywhere.
- **Bumper kinds / zone kinds** (`src/view3d/arena/props/`): `tyre`, `half_tyre`, `hydrant`, `pan_lid_spring`, `steamer`, `frozen_fountain`, `snow_tyre`; zones `oil`, `slick`, `hot_sauce`, `frost`, `goo`.

## Save
`localStorage["slingbrawl.save"] = { version, coins, unlocked, cosmetics, equipped, settings, best, daily, tierMax, run? }`. `src/core/run/save.ts` owns migrations; unknown or broken saves fall back to defaults without crashing.

## Changing your mind later
- Rename anything → edit `name` in data / text in `vi.json`.
- Switch to turn-based pacing → `balance.json` gains `pacing: "turn"`; only `src/core/sim/pacing.ts` changes.
- Swap a procedural model for a GLB → set `model.recipe: "glb"`, `model.src: "assets/models/x.glb"`; the actor factory loads it into the same rig.
