# Art direction (locked)

**Style: Soft-Matte Vinyl 3D street-arcade** — chunky toy figures on a sunny concrete rooftop. Approved in the preview (`reference/preview/`); reference images in `docs/reference/images/`. Pixel HD was tried and dropped.

## Look
- Characters: one egg/bean body (pear-widened bottom, flattened base, lighter belly), raised muzzle bump, stubby feet, a tail or back feature per hero (Shiba curl, Axolotl fin, Cat tail, Otter flat tail, Red panda ringed tail, Frog back spots + thighs, Beetle abdomen tip, Capy stub), accessory on a hat socket. All 8 heroes use `buildMochi` (Capy included): one merged mesh per bucket, ≤4 draw calls + face. Silhouette first: each hero readable at 40 px.
- Hat fit: helmets cut a dark rolled rim where each ear's axis leaves the shell (ears registered with `ear()`); the beanie brim sits above temple ears. Guarded by `tests/view/hero_fit.test.ts`.
- Faces: one 4×2 canvas atlas per species, drawn once; a state change only moves the texture offset (no redraw, no draw call). States: idle (+ blink), **aim** `^▽^` big laugh + rosy cheeks while the player drags, fly (determined), hit (spiral eyes + sweat), happy (bump / shot end), victory (star eyes, wave cleared), overdraft (grim clenched grin + sweat, aiming on a Máu shot).
- Surfaces (`src/view3d/materials/proceduralTextures.ts`, tileable CanvasTextures drawn once and shared; Thấp drops bump maps; no image files):

| Surface | Used on | Recipe |
|---|---|---|
| Satin fur | Capy, Shiba, Cat, Otter, Red panda bodies | 256 px, ~520 soft down-strokes ±6 % → map + bump, roughness 0.62, metal 0.04 |
| Knit wool | beanie, scarf, headband (`cloth` bucket) | 128 px, V-stitch ribs → map + bump, roughness 0.92 |
| Twill | cap, bandana, goggle strap (`twill` bucket) | plain fabric, roughness 0.8 |
| Brushed metal | Shiba helmet (`metal` bucket), Golem Nắp Thùng, Vua Chảo | 256 px horizontal scratches → roughness map, metal 0.55–0.7 |
| Glazed ceramic | Axolotl, Frog, Beetle bodies | faint mottle map, roughness 0.28, clearcoat 0.5 (no heavy physical extras) |
| Tyre tread / Concrete | bumpers / court (available, not wired in P19) | diagonal grooves / sand speckles + hairline cracks |

- Base material: `MeshPhysicalMaterial` roughness ~0.6, light clearcoat 0.25, sheen 0.4, vertex-colour darkening on top, fresnel rim light (strength 0.3, power 3, warm white). Fabric accessories: roughness 0.9, sheen 0.7.
- Enemies: glossy jelly (roughness 0.2, clearcoat 1) with metal parts; faces on flat planes (angry / shocked).
- Light: hemisphere 0xcfe4ff/0x7d6a55 at 0.62, warm sun 0xffe9cc at 3.4 from (-7,14,9) with soft shadows, cool back light 0.9, RoomEnvironment at 0.32, ACES filmic exposure 0.92, fog 0xe9dcc6 34–95.
- Camera: perspective FOV 30, pitch 47°, fit to court (see platform.md). Fixed; only shake moves it.
- Ground contact: real shadow + radial blob under every actor.
- Rooftop dressing per biome: curb blocks with hazard strips, chain-link fences, brick buildings with windows, water tower, cones. Back wall graffiti reads **SLINGBRAWL** and must be in frame on 16:9 (move the wall forward / lower it, or put the tag on the back curb face).

## Palette & UI tokens
| Token | Value | Use |
|---|---|---|
| `--ink` | #10162a | page background, text stroke |
| `--navy` | rgba(20,28,52,.82) | HUD chips, sheets |
| `--yellow` | #ffc53a | primary accent, selected, wordmark |
| `--orange` | #ff8a2a | chain ×3, fire |
| `--teal` | #2ec5c4 | charges, ally, slow-mo |
| `--pink` | #ff6b9a | chain ≥ ×4 |
| `--red` | #ff4d5e | enemy wind-up, damage taken |
| `--cream` | #fff6e6 | text on dark |
Rarity: Thường #4aa3ff (blue), Hiếm #ffc53a (gold), Cực hiếm #a66bff (purple).

## Type
Baloo 2 800 for wordmark, numbers, bursts (thick dark stroke via `paint-order: stroke fill`). Be Vietnam Pro 600/700 for UI text. Both self-hosted woff2 with latin + vietnamese subsets. Line-height ≥ 1.25 on anything with diacritics.

## Motion
Bursts pop with overshoot (`cubic-bezier(.2,1.6,.4,1)`), floating numbers rise and fade in 0.8 s, buttons press to scale .96. Reduced motion: no bursts scaling, instant fades, no camera shake.

## Sound
Procedural Web Audio (see preview `Sfx`): rubber stretch while aiming, whoosh launch, thud wall, boing tyre, pentatonic bell per chain step, squishy hit, pop on kill. Add: wind-up whine (rising), interrupt "clank + bell", team hit low thump, wall-slam crunch. One CC0 music loop may come later (credit it).

## Bans
No Pixel HD / post-process stacks. No emoji icons (inline SVG only). No purple gradients, no neon-on-black, no generic glassmorphism panels. No English UI words except the game name. No "AI-slop" Vietnamese (see copy-vi.md).
