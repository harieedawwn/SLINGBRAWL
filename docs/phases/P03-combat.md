Status: DONE
Needs: P02
Touches: src/core/combat/**, src/core/enemies/**, src/view3d/actors/enemy*/**, src/view3d/vfx/**, src/ui/hud/**, src/audio/**, tests/core/combat*
Model: Sonnet 5.5 · medium — clear state machines and formulas; tuning happens in P12
Parallel: yes, with P04
Chain: no
Deploy: yes (Mốc 1: real fights) · Screenshots: ≤4
Read: docs/spec/game.md#5 #6 #7 · src/data/enemies.json · balance.json combat

# P03-combat

## Do
- Team HP (sum of squad hp), damage to team only from attacks, hero i-frames, knock on hit, lose state hook.
- Enemy state machine approach → windup → attack → recover → cooldown with attack kinds dash, spit (projectile bodies that heroes can knock away), burst, fuse (keeps ticking when knocked).
- Interrupt: hit during windup ⇒ crit ×1.5, stun 1 s, hit-stop 80 ms, `onInterrupt`. Recover window +25% damage. Golem front shield (blocks from the front, backstab works). Bùn Nhựa slows a hero hitting it head-on.
- Wall-slam and domino damage per spec, attributed to the shot.
- Telegraph visuals: red filling ring + lane arrow/line, angry face, whine; stun stars; projectile and puddle visuals; models for goo_blob, trash_golem, firecracker (vinyl, same rig).
- HUD: real team HP bar with damage flash; floating texts Chí mạng!/Ngắt đòn!/Đập tường!/Va dây chuyền!/Bị chặn!.
- Sandbox now spawns mixed waves of the 4 rooftop enemies; game over → restart button.

## Done when
- [x] Tests: interrupt only during windup; crit numbers; wall-slam threshold; domino propagates; fuse explodes after knock; team HP never below 0; i-frames.
- [x] Playable: a careless player loses within ~2 min of sandbox; interrupts and slams visibly matter.
- [x] Deployed for the user's Mốc 1 check.

## Log
- Core: `src/core/combat/{combat,damage}.ts` (team HP, i-frames, interrupt, shield, slam, domino, projectiles, blast) + `src/core/enemies/{ai,waves}.ts`. Game opt-in via `createGame(..., { combat: true, waves: true })`; without it enemies stay passive so the P01 physics tests are unchanged. `game.reset()` restarts in place.
- Touched outside the listed paths (needed glue): `core/events.ts` (+damage/blocked/attack/deflect, enemyHit.hvx/hvz), `core/sim/{game,types}.ts`, `locales/vi.json`, `ui/{store,app,overlays,fx,styles}`, `main.ts`, `view3d/view.ts`, `view3d/actors/recipes/index.ts`. `src/ui/sandbox.ts` removed. New models live in `view3d/actors/enemy/` (goo_blob, trash_golem, firecracker). Telegraph/projectile/puddle visuals: `view3d/vfx/telegraph.ts`; combat juice: `view3d/vfx/combat.ts`.
- Gotchas: non-shot heroes touching enemies deal no damage and cause no knock (walking contact rule). Golem faces its nearest hero, so a backstab needs another hero closer to it (or `locked`). A fuse enemy that dies from damage just pops (no blast); interrupting a fuse enemy gives crit + hit-stop but no stun. Burst (Bánh Bao) and spit-puddle code exist but Chai Tương `deathPuddle` is P08. Fixed a P02 bug: `.teamhp__bar/fill` were inline (0×0) so the bar never filled.
- Sandbox waves: 2+wave enemies, pool grows (bùn/pháo from wave 2, golem from wave 3), HP ×(1+0.08·(wave−1)); HUD wave cycles 1..5. Real run loop is P06. Balance numbers untouched (P12).
- Checked: 43 tests, typecheck, build, check_devices 7/7 PASS, 14-enemy crowd at 740×360, game-over card at 844×390.
