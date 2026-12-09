Status: DONE
Needs: P02
Touches: src/view3d/actors/recipes/** (except capy, spray_jelly), src/view3d/actors/accessories/**, src/ui/portraits/**
Model: Opus 5.5 · medium — new character designs are pure taste
Parallel: yes, with P03
Chain: no
Deploy: no · Screenshots: ≤4
Read: docs/DESIGN.md · docs/reference/images/02_* 08_* · src/data/heroes.json model blocks · skills: art-direction

# P04-hero-models

## Do
- Recipes shiba (knight helmet + scarf), axolotl (gills, backwards cap), cat (ears, tail, bandana), frog (big eye bumps, goggles), otter (round ears, headband, tail), beetle (shell + horn), red_panda (ears, striped tail, headphones). Same Jelly rig, same 3×2 face atlas layout (species-specific faces drawn on canvas), vinyl materials, accessory on hat socket.
- Portrait renderer: render each hero once to a texture/dataURL for HUD portraits and menus.
- A debug lineup scene (`?lineup`) like reference image 02 for review.

## Done when
- [x] Lineup screenshot of all 8 heroes reads clearly at 40 px tall; each silhouette distinct.
- [x] All expressions work on every hero; squash/stretch looks right (no accessory detaching).
- [x] Draw calls per hero ≤ 12; no new textures per frame.

## Log
- 2026-12-09: 7 species recipes (`recipes/{shiba,axolotl,cat,frog,otter,beetle,red_panda}.ts`) on a shared builder `recipes/mochi.ts`: egg body + muzzle painted with vertex colours (belly, cheeks, masks), all parts merged per material via `recipes/kit.ts` → skin / cloth / hard + face decal + blob = ≤5 draw calls per hero (≤8 with the shadow pass). Face atlases are drawn once per species (`recipes/faces.ts`, same 3×2 cells as Capy); no textures per frame.
- Accessories in `actors/accessories/index.ts` (knight_helmet, scarf, cap_backwards, bandana, goggles, headband, headphones, beanie), registered by `hat.kind` / `extra[].kind`; they read the body ring so they hug any species and live under `rig.tilt` (squash keeps them attached). Species can shift the socket with `hatTweak`.
- Portraits: `src/ui/portraits/render.ts` (auto-framed from bounds, cached per hero); `View.portrait` delegates to it. `?lineup` (+ `&expr=aim`, `&squash`, `&back`) in `src/ui/portraits/lineup.ts`, hooked at the top of `main.ts`.
- Gotcha fixed outside Touches (1 line, `src/ui/store.ts`): `useStore` subscribed in an effect, so the portrait `store.set` right after first render was lost and HUD portraits were blank since P02. Now re-syncs on subscribe.
- Capy (not in this phase's Touches) still uses ~14 meshes; could move onto `buildMochi` in P12 for the same ≤5.
