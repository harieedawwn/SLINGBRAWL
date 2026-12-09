Status: CLAIMED 2026-12-09T23:11:49Z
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
- [ ] Tests: interrupt only during windup; crit numbers; wall-slam threshold; domino propagates; fuse explodes after knock; team HP never below 0; i-frames.
- [ ] Playable: a careless player loses within ~2 min of sandbox; interrupts and slams visibly matter.
- [ ] Deployed for the user's Mốc 1 check.

## Log
