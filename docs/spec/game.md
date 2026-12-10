# Game rules (source of truth)

All numbers here are defaults that live in `src/data/balance.json`; change the JSON, not code. Player-facing words come from `src/locales/vi.json`.

## 1. Loop
Run = 3 biomes × 5 waves (4 enemy waves + 1 boss wave), ~12–15 min. After each enemy wave: pick 1 of 3 relics (reroll costs Xu). After each biome: Rest Stop (pick 1 of: heal 50% team HP / buy a rare relic / +20% damage for one hero). Lose when team HP hits 0. Win after boss 3 → unlock Endless.

## 2. Simulation
- 2D circles on the XZ plane; the 3D view only draws it. Fixed step 1/240 s, accumulator fed by `realDt × timeScale`.
- Bodies: heroes (r 0.66), enemies (r per data), bosses, static bumpers (circles), arena walls (AABB, 13.4 × 8.4 default, per biome).
- Drag: `speed -= (a + b·speed)·dt`, a = 1.9, b = 0.30 (longer glide than the preview). Biome friction multiplies a and b. Below `vStop` 0.25 → velocity 0.
- Restitution: wall 0.86, tyre/bumper = reflect × `boost` (1.35), hero–hero 0.96, hero–enemy 0.75.
- **Carry-through:** after a hero hits an enemy, the hero keeps at least `carryMin` = 55% of its pre-impact speed (rescale its post-impact velocity; if that is ~0, use the reflected direction). Enemies are lighter than heroes (mass 0.6–0.8) except tanks. This is what lets one shot hit 2–3 things.
- Speed cap 28. Overlapping bodies are pushed apart along the normal before impulses (anti-stuck).
- A shot ends when all its members rest, or after 4 s / 15 bounces drag ×3 (overtime).

## 3. Aim & time
- Touch/click anywhere: nearest hero within max(64px, 100px·ui) of the press becomes selected, otherwise the selected hero aims (portraits also select). Drag back, release to launch. Pull 0.35–3.2 world units → speed 5–19.5.
- While a valid aim is held: timeScale → 0.15 (lerp ×14/s), for at most 2 s real time, then back to 1 while still aiming. Audio low-passes; screen gets the teal vignette.
- **Aim preview:** dashed dots from the hero, length 4 + 10·power, continues through **one** wall or bumper bounce (second segment dimmer), stops at the first body it would touch with a ring on that body: teal = ally (chain), red = enemy, **gold = enemy in wind-up (interrupt)**.
- Charges: 3, regen 2.5 s game time each. Reaching Chain ×3 in a shot refunds 1 charge once.

## 4. Chain
- A shot owns a chain counter starting at 1. Each hero–hero collision with relative speed ≥ 2.2 (pair cooldown 0.28 s) where at least one side belongs to the shot: chain +1, both join the shot, the struck hero fires its **bump skill** at the contact point.
- Damage bonus by chain: ×2 +30%, ×3 +60%, ≥ ×4 +100% and breaks shields ("Tăng tốc cực đại!").
- Bell note per chain step on the pentatonic ladder C5 D5 E5 G5 A5 C6 D6 E6.

## 5. Damage
- Hero → enemy: `round(impactSpeed × 2.5 × (1 + chainBonus) × mods)`, only if the hero belongs to an active shot and impact ≥ 1.6.
- **Crit** ×1.5 (gold number + "Chí mạng!"): interrupt hits, Mèo Đen backstab, relic crits.
- **Wall-slam:** an enemy in knockback hitting a wall at ≥ 6 u/s takes `(v − 4) × 3`, text "Đập tường!", dust + shake 2px.
- **Domino:** a knocked-back enemy hitting another enemy at relative speed ≥ 5: both take `(v − 3) × 2.5`, the struck one enters knockback too (so it can wall-slam / domino further), text "Va dây chuyền!".
- Wall-slam and domino damage belong to the shot that caused the knockback (chain bonus applies, kills count for relics).
- Enemy HP is tuned so a single straight hit rarely kills a basic enemy (Bình Sơn 60 HP vs ~49 max direct hit): combos, slams and interrupts are the intended way.

## 6. Team HP
- One shared bar for the squad: max = sum of the 3 heroes' `hp` stat. Shown top-centre. Heal and shield effects apply to the bar.
- Why shared: one readable bar on a phone, arcade pacing, and heroes never leave the court (the squad is the "ball set").
- Hero hit by an enemy attack: bar −damage, hero gets knocked (physics impulse), face "hit", 0.5 s i-frames on that hero, bar shakes, hit-stop 40 ms. Walking contact does no damage — only attacks do.

## 7. Enemy behaviour (state machine, data-driven)
`approach → windup → attack → recover → cooldown → approach`
- **approach:** walk toward target (nearest hero, or per behaviour) at `walk` speed; keep `range`.
- **windup** (`telegraph` ≈ 1.0–1.5 s): stops, faces target; a red ring fills under it and an arrow/line shows the attack lane; face switches to "angry"; rising whine sound.
- **attack:** per type — `dash` (lunge at `dashSpeed` for `dashTime`), `spit` (paint projectile), `burst` (radial push), `fuse` (explodes). Projectiles are circles in the sim and can be knocked away by heroes.
- **recover** (0.8 s): takes +25% damage.
- **cooldown:** random in `cooldown` range, then approach.
- **Interrupt:** any hero hit (impact ≥ 2) during windup cancels the attack: crit ×1.5, stun 1.0 s (dizzy stars), hit-stop 80 ms, text "Ngắt đòn!", `onInterrupt` fires. A gold ring in the aim preview advertises it. This is the main reason to use slow-mo.
- Knockback (`knock` timer) suspends AI; enemies in knockback use full drag and can wall-slam/domino.
- Pháo Chạy special: the fuse keeps ticking when knocked, so it explodes wherever it lands (hurts enemies too). Interrupting it = shoving it into a crowd.

## 8. Arena
- Bumpers are data per biome (`bumpers: [{x,z,r,boost,kind}]`). Default rooftop: 4 tyre stacks pulled in from the corners (±5.2, ±2.85), plus **one hydrant post at the centre (r 0.45)** and **two half-tyres on the mid-points of the long walls** (0, ±4.2) — these give bank shots in open court.
- Floor zones (oil, ice, slick paint, hot sauce) are circles with friction/speed/damage modifiers.

## 9. Juice (all from events)
- Hit-stop: enemy 20 ms, ally bump 50 ms, chain ≥ 3 / kill on chain ≥ 3 / boss 100 ms, interrupt 80 ms, team hit 40 ms.
- Shake: enemy 1.5 px, ally 3, big 6, wall-slam 2 (px converted to world at fit time; off when the "Rung màn hình" setting is Tắt, halved on Nhẹ).
- Squash & stretch: 3 springs (velocity axis stretch, impact squash along normal, vertical). Aim = stretch along pull + lean back. Faces: idle, blink, aim, fly, hit, happy.
- Floating text: damage numbers, chain burst in the HUD, short status words from `copy-vi.md`.

## 10. Hero skills
Defined per hero in `src/data/heroes.json` (`launch` and `bump` blocks: `effect` + `params`). Effects are registry files in `src/core/heroes/skills/`. See `docs/spec/data.md` for the effect list.

## 11. Bosses
Big bodies (r 1.2–1.4, heavy), 2 phases switched at 50% HP, every attack telegraphed ≥ 1 s, a vulnerable window after each big attack (+50% damage). Details per boss in `src/data/bosses.json`.

## 12. Meta (offline)
Xu earned per run → cosmetics gacha (looks only). Unlocks: Bọ Cánh Cứng (beat boss 3), Gấu Trúc Đỏ (reach Chain ×5). Difficulty tiers 1–10 after first win. Hỗn Loạn mode (replaces the daily challenge): relic stacks to 99, enemy crowds ×1.5/1.8/2.0 in 2 pulses, 15% Quái Tinh Anh (+20% size, +60% HP, ×2 Xu, drops +1 shot), 4-card drafts + 1 free reroll, shop −15%, +2 shots per wave, and 6 Tiến Hoá Cộng Hưởng offered once their pair is held (numbers in `balance.json` → `chaos`). Endless after boss 3. Save in localStorage with a `version` field and migrations.
