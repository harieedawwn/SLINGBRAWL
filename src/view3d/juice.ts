import type { Balance } from '../data';
import type { EventBus } from '../core/events';
import { clamp, rand, TAU } from './util';
import { shakeMul } from '../platform/settings';
import type { View } from './view';

/** HUD-side reactions the view asks for (floating text, chain burst). Coordinates are world positions. */
export interface JuiceUi {
  float(x: number, y: number, z: number, text: string, kind: 'dmg' | 'big' | 'info' | 'crit'): void;
  chain(n: number): void;
}

/** Buzz follows the shake setting (Tắt or reduced motion = no buzz). */
function vibrate(ms: number): void { if (shakeMul() === 0) return; try { navigator.vibrate?.(ms); } catch { /* ignore */ } }

/** Events -> squash, faces, particles, rings, splats, shake. Hit-stop itself lives in core. */
export function bindJuice(view: View, bus: EventBus, bal: Balance, ui: JuiceUi, refundText: string): () => void {
  const sh = bal.shake;
  const offs: (() => void)[] = [];

  offs.push(bus.on('launch', (e) => {
    const st = view.actor(e.bodyId); if (!st) return;
    const p = clamp((e.speed - bal.aim.launchMin) / (bal.aim.launchMax - bal.aim.launchMin), 0, 1);
    st.actor.rig.pulse(-3 * p); st.actor.rig.impact(-e.dirX, -e.dirZ, -2.5 * p);
    view.setExpr(e.bodyId, 'fly', 0.3);
    for (let i = 0; i < 12; i++) view.fxNorm.emit({ x: e.x - e.dirX * 0.5, y: 0.15, z: e.z - e.dirZ * 0.5, vx: -e.dirX * rand(1, 4) + rand(-1.5, 1.5), vy: rand(0.3, 1.5), vz: -e.dirZ * rand(1, 4) + rand(-1.5, 1.5), life: rand(0.4, 0.7), size: rand(0.3, 0.5), size1: 0.9, color: 0xe2dbcc, g: 1.5 });
  }));

  offs.push(bus.on('wall', (e) => {
    const v = e.speed; if (v < 1.5) return;
    const st = view.actor(e.bodyId); if (!st) return;
    const hero = e.bodyKind === 'hero';
    st.actor.rig.impact(e.nx, e.nz, clamp(v / 9, 0.1, 1.6) * (hero ? 5 : 3));
    const r = hero ? 0.66 : 0.56;
    const cx = e.x - e.nx * r; const cz = e.z - e.nz * r;
    for (let i = 0; i < Math.min(8, v | 0); i++) view.fxNorm.emit({ x: cx, y: 0.2, z: cz, vx: e.nx * rand(1, 3) + rand(-1.5, 1.5), vy: rand(0.8, 2.4), vz: e.nz * rand(1, 3) + rand(-1.5, 1.5), life: rand(0.35, 0.6), size: rand(0.25, 0.45), size1: 0.7, color: 0xd8d0c0, g: 3 });
    if (hero && v > 7) { view.shake(1); view.fxAdd.emit({ x: cx, y: 0.45, z: cz, vx: 0, vy: 0, vz: 0, life: 0.12, size: 1.1, size1: 1.6, color: 0xfff0c0 }); }
    if (hero && v > 13) view.setExpr(e.bodyId, 'hit', 0.35);
  }));

  offs.push(bus.on('bumper', (e) => {
    const idx = view.arena.bumpers.findIndex((b) => Math.hypot(b.x - e.x, b.z - e.z) < b.r + 1.0);
    const b = view.arena.bumpers[idx];
    if (b) {
      view.arena.hit(idx, e.speed);
      const d = Math.hypot(e.x - b.x, e.z - b.z) || 1; const nx = (e.x - b.x) / d; const nz = (e.z - b.z) / d;
      for (let i = 0; i < 6; i++) view.fxAdd.emit({ x: b.x + nx * b.r, y: 0.5, z: b.z + nz * b.r, vx: nx * rand(2, 5) + rand(-2, 2), vy: rand(0.5, 3), vz: nz * rand(2, 5) + rand(-2, 2), life: rand(0.2, 0.35), size: 0.18, size1: 0.02, color: 0xffd060, drag: 3 });
      if (e.bodyKind === 'hero') { view.actor(e.bodyId)?.actor.rig.impact(nx, nz, clamp(e.speed / 9, 0.2, 1.4) * 4); view.shake(1.5); }
    }
  }));

  offs.push(bus.on('allyBump', (e) => {
    const a = view.actor(e.strikerId); const c = view.actor(e.struckId);
    const k = clamp(e.relSpeed / 9, 0.2, 1.5) * 5;
    if (a && c) {
      const dx = c.x - a.x; const dz = c.z - a.z; const d = Math.hypot(dx, dz) || 1;
      a.actor.rig.impact(dx / d, dz / d, k); c.actor.rig.impact(-dx / d, -dz / d, k);
    }
    const n = e.chain;
    view.decals.ring(e.x, e.z, n >= 3 ? 0xffb43a : 0x7ff3ea, 2.6, 0.38);
    for (let i = 0; i < 18; i++) { const an = rand(0, TAU); const sp = rand(3, 8); view.fxAdd.emit({ x: e.x, y: 0.6, z: e.z, vx: Math.cos(an) * sp, vy: rand(1, 4), vz: Math.sin(an) * sp, life: rand(0.25, 0.45), size: rand(0.12, 0.22), size1: 0.02, color: n >= 3 ? 0xffb43a : 0x9ff7ef, drag: 4 }); }
    view.fxAdd.emit({ x: e.x, y: 0.6, z: e.z, vx: 0, vy: 0, vz: 0, life: 0.14, size: 2.2, size1: 3, color: 0xffffff });
    view.setExpr(e.struckId, 'hit', 0.22); view.setExpr(e.strikerId, 'happy', 0.4);
    if (n >= 3) { view.shake(sh.big); vibrate(30); } else { view.shake(sh.ally); vibrate(14); }
    ui.chain(n);
  }));

  offs.push(bus.on('charge', (e) => {
    if (e.reason !== 'refund') return;
    const snap = view.snap; const sel = snap?.bodies.find((b) => b.kind === 'hero' && b.shotId);
    if (sel) ui.float(sel.x, 2.2, sel.z, refundText, 'info');
  }));

  offs.push(bus.on('enemyHit', (e) => {
    const h = view.actor(e.heroBodyId); const en = view.actor(e.enemyId);
    h?.actor.rig.impact(e.nx, e.nz, clamp(e.impact / 9, 0.2, 1.4) * 4);
    if (en) { en.actor.rig.impact(-e.nx, -e.nz, clamp(e.impact / 8, 0.3, 1.6) * 5); en.hurtT = 0.35; en.actor.flash.value = 0.9; }
    if (!e.shotId) return;
    view.shake(sh.enemy);
    const color = en?.actor.color ?? 0x37cfc6;
    for (let i = 0; i < 10; i++) { const an = rand(0, TAU); const sp = rand(2, 6); view.fxNorm.emit({ x: e.x, y: 0.55, z: e.z, vx: Math.cos(an) * sp + e.nx * 3, vy: rand(1.5, 4.5), vz: Math.sin(an) * sp + e.nz * 3, life: rand(0.35, 0.6), size: rand(0.14, 0.26), size1: 0.05, color, g: 12, fade: false }); }
    for (let i = 0; i < 8; i++) { const an = rand(0, TAU); const sp = rand(4, 9); view.fxAdd.emit({ x: e.x, y: 0.6, z: e.z, vx: Math.cos(an) * sp, vy: rand(0, 3), vz: Math.sin(an) * sp, life: rand(0.12, 0.25), size: 0.16, size1: 0.02, color: 0xfff0b0, drag: 5 }); }
  }));

  offs.push(bus.on('kill', (e) => {
    const en = view.actor(e.enemyId);
    const color = en?.actor.color ?? 0x37cfc6;
    view.decals.splat(e.x, e.z, color, rand(1.6, 2.2));
    for (let i = 0; i < 26; i++) { const an = rand(0, TAU); const sp = rand(2, 7); view.fxNorm.emit({ x: e.x, y: 0.5, z: e.z, vx: Math.cos(an) * sp, vy: rand(2, 6), vz: Math.sin(an) * sp, life: rand(0.5, 0.8), size: rand(0.16, 0.32), size1: 0.05, color, g: 14, fade: false }); }
    for (let i = 0; i < 6; i++) view.fxStar.emit({ x: e.x, y: 0.9, z: e.z, vx: rand(-3, 3), vy: rand(2, 5), vz: rand(-3, 3), life: 0.6, size: 0.32, size1: 0.1, color: 0xffe066, g: 8 });
    const snap = view.snap; const shot = snap?.shots.find((s) => s.id === e.shotId);
    if (shot) { view.setExpr(shot.owner, 'happy', 0.6); if (shot.chain >= 3) view.shake(sh.big); }
  }));

  offs.push(bus.on('teamHit', () => view.shake(sh.teamHit)));
  offs.push(bus.on('wallSlam', () => view.shake(sh.wallSlam)));
  return () => offs.forEach((f) => f());
}
