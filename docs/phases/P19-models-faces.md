# P19 — Hero models, procedural materials, 6 face states, ear/hat fix
Status: DONE
Needs: P15
Touches: src/view3d/actors/**, src/view3d/materials/** (new), src/ui/portraits/**, docs/DESIGN.md
Model: Opus 5.5 · medium — new silhouettes, materials and faces are taste; nothing a test can pin down
Chain: no
Deploy: no · Screenshots: ≤6
Read: docs/spec/v2/DECISIONS.md (8), docs/spec/v2/03_3D_MODELS_AND_MOBILE_PERF_GUIDE.md §1–§3, docs/DESIGN.md, view each of docs/reference/v2/01–05 once. Skills: art-direction.

## Do
1. `src/view3d/materials/proceduralTextures.ts`: build the 6 materials (satin fur, knit, brushed metal, glazed ceramic, tyre tread, concrete) as small CanvasTextures (128–256 px) once at boot, cached and shared; respect the P14 quality presets (Thấp may drop bump maps).
2. Heroes (8): body ellipsoid, belly tint, stubby feet, a readable tail per hero, raised muzzle; props chunky with a light rim. Shiba helmet has 2 real ear holes (torus rims) and ears come out through them; Capy beanie sits above the ears, ears below the brim, no intersection. Enemies/bosses: apply metal/ceramic materials where the kit says (Golem Nắp Thùng, Vua Chảo).
3. Faces: one 128×128 CanvasTexture per actor redrawn only on state change: idle (blink), aiming (^▽^ big smile, blush; while the player drags), flying, hit, victory, overdraft (grim grin, from the P15 overdraft flag).
4. Keep the P14 segment counts and blob shadows; no image file loaded at runtime (DECISIONS 8).
5. Update docs/DESIGN.md with the material table and face states.

## Done when
- [x] A tiny Three.js test or script checks: Shiba ear meshes' bounding boxes pass through the helmet's hole positions, Capy ear boxes don't intersect the beanie box.
- [x] `grep -rn "docs/reference\|\.jpg\|\.png" src/view3d` finds no runtime image loads (icons excepted).
- [x] One contact sheet (≤6 tiles): 8 heroes front + 3/4 at Cao preset, plus aiming face close-up; compared against references 01–05 and DESIGN.md.
- [x] Draw calls per hero not higher than v1 (log renderer.info before/after).
- [x] typecheck, tests, build green.

## Log
- 2026-12-10: `materials/proceduralTextures.ts` (fur, knit, metal, ceramic, tread, concrete; cached tileable CanvasTextures; `setSurfaceQuality` drops bumps at Thấp, called from `View.setGraphics`). Kit generates spherical UVs per part, records tagged boxes, new buckets `metal` + `twill`. Capy moved onto `buildMochi` (13 → 3 draw calls; others unchanged 3–4). Shiba ears via `ear()`; helmet adds dark rims where ear axes exit the shell; beanie brim above temple ears. Tails/back features for all 8, muzzles for axolotl/frog/beetle, ceramic skins. Faces: 4×2 atlas per species (added victory, overdraft; aim redrawn as ^▽^). Kept a shared per-species atlas instead of a 128 px canvas per actor: state change = texture offset, zero redraw/upload. Wiring outside Touches (minimal): `view.ts` (debt → overdraft face, `cheer()`), `juice.ts` (waveEnd → cheer). Golem Nắp Thùng + Vua Chảo bodies dressed metal.
- Proof: `tests/view/hero_fit.test.ts` (ear holes, beanie clearance, tails); `node tools/check_p19.mjs` (needs `npm run dev`) logs draw calls and writes a 4-row lineup (front, 3/4, aim close-up, other states). Tread/concrete not wired to the arena (arena outside Touches).
