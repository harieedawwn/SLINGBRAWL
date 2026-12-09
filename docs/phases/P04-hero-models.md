Status: CLAIMED 2026-12-09T23:12:06Z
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
- [ ] Lineup screenshot of all 8 heroes reads clearly at 40 px tall; each silhouette distinct.
- [ ] All expressions work on every hero; squash/stretch looks right (no accessory detaching).
- [ ] Draw calls per hero ≤ 12; no new textures per frame.

## Log
