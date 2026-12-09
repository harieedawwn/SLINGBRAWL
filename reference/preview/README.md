# Approved preview (reference only — not built, not shipped)

The single-file prototype the user played and approved for **look and feel** (Soft-Matte Vinyl style).
Reuse its pieces when porting into `src/view3d`, `src/audio`, `src/ui`:

| Piece | Where in `game.js` |
|---|---|
| Capy procedural model (body+muzzle merge, beanie lathe, nubs, face decal atlas 3×2) | `drawCapyFaces`, `capyBodyGeometry`, `muzzleGeometry`, `beanieGeometry`, `makeCapy` |
| Rim light injection, vinyl material | `addRim`, `vinyl` |
| Jelly squash & stretch rig (3 springs) | `class Jelly` |
| Spray-can jelly enemy | `drawCanFaces`, `makeCan` |
| Rooftop dressing, floor/brick/graffiti canvas textures, lights, fog, sky | top of file |
| Particles (instanced, per-instance alpha), rings, floor splats, trail ribbon | `Particles`, `ring`, `splat`, `Trail` |
| Procedural audio (pentatonic chain bell etc.) | `Sfx` |
| Camera fit with view offset between HUD bars | `resize` |
| Aim visuals (dots, band, power arc) | `drawAim`, `predict` |

**Do not port:** the Pixel HD pipeline (`rtColor`, `rtNormal`, `post`, `sizePixelTargets`, density buttons) — dropped by decision.
**Known problems to fix while porting** (from playtest, see `docs/spec/notes.md`): enemies never attack, hero dies on enemy contact (restitution 0.5), aim preview too short, tyres stuck in dead corners, HUD covers corner tyres on 844×390, rotate gate needs `.is-touch`, stats hidden under 420px height, graffiti wall out of frame.
`boot.js` comes from the web-ui-multidevice kit; the real app loads it first in `<head>`.
