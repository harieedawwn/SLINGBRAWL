# Art direction (locked)

**Style: Soft-Matte Vinyl 3D street-arcade** — chunky toy figures on a sunny concrete rooftop. Approved in the preview (`reference/preview/`); reference images in `docs/reference/images/`. Pixel HD was tried and dropped.

## Look
- Characters: one egg/bean body (pear-widened bottom, flattened base), species features as merged primitives (muzzle, ears, nubs for arms/feet), accessory on a hat socket, face as a decal from a 3×2 canvas atlas (idle, blink, aim, fly, hit, happy). Silhouette first: each hero readable at 40 px.
- Material: `MeshPhysicalMaterial` roughness ~0.6, light clearcoat 0.25, sheen 0.4, vertex-colour darkening on top, fresnel rim light (strength 0.3, power 3, warm white). Fabric accessories: roughness 0.9, sheen 0.7.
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
