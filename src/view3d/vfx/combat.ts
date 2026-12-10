import type { Balance } from '../../data';
import type { EventBus } from '../../core/events';
import { TAU, rand } from '../util';
import type { JuiceUi } from '../juice';
import type { View } from '../view';

export interface CombatTexts { crit: string; interrupt: string; wallSlam: string; domino: string; blocked: string }

/** Combat events -> floating numbers and words, rings, sparks, stars, hero hit reactions. */
export function bindCombatFx(view: View, bus: EventBus, bal: Balance, ui: JuiceUi, tx: CombatTexts): () => void {
  const sh = bal.shake;
  const offs: (() => void)[] = [];
  const burst = (x: number, z: number, n: number, color: number, speed: number, add = false): void => {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU); const sp = rand(speed * 0.4, speed);
      (add ? view.fxAdd : view.fxNorm).emit({ x, y: 0.5, z, vx: Math.cos(a) * sp, vy: rand(0.5, 3), vz: Math.sin(a) * sp, life: rand(0.25, 0.5), size: rand(0.15, 0.3), size1: 0.04, color, g: add ? 0 : 6, drag: add ? 4 : 1 });
    }
  };

  offs.push(bus.on('damage', (e) => {
    const big = e.chain >= 3 || e.src === 'slam' || e.src === 'domino' || e.src === 'blast';
    ui.float(e.x, 1.5, e.z, String(e.dmg), e.crit ? 'crit' : big ? 'big' : 'dmg');
    if (e.crit && e.src === 'hit') return; // the interrupt word covers it
  }));
  offs.push(bus.on('interrupt', (e) => {
    const st = view.actor(e.enemyId); if (!st) return;
    ui.float(st.x, 2.3, st.z, tx.interrupt, 'crit');
    view.decals.ring(st.x, st.z, 0xffd24a, 3, 0.4);
    burst(st.x, st.z, 14, 0xffe066, 8, true);
    view.shake(sh.big);
  }));
  offs.push(bus.on('wallSlam', (e) => {
    const st = view.actor(e.enemyId); if (!st) return;
    ui.float(st.x, 2.3, st.z, tx.wallSlam, 'big');
    burst(st.x, st.z, 14, 0xe8e0d0, 5);
    view.decals.ring(st.x, st.z, 0xffffff, 2, 0.25);
  }));
  offs.push(bus.on('domino', (e) => {
    const a = view.actor(e.aId); const b = view.actor(e.bId); if (!a || !b) return;
    const x = (a.x + b.x) / 2; const z = (a.z + b.z) / 2;
    ui.float(x, 2.3, z, tx.domino, 'big');
    view.decals.ring(x, z, 0xff9a3a, 2.6, 0.35);
    burst(x, z, 12, 0xffc27a, 6, true);
  }));
  offs.push(bus.on('blocked', (e) => {
    ui.float(e.x, 2.1, e.z, tx.blocked, 'info');
    burst(e.x, e.z, 10, 0xfff2c0, 9, true);
  }));
  offs.push(bus.on('attack', (e) => {
    const st = view.actor(e.enemyId);
    const c = st?.actor.color ?? 0xffffff;
    if (e.kind === 'dash') burst(e.x, e.z, 8, 0xe8e0d0, 4);
    else if (e.kind === 'spit') burst(e.x, e.z, 8, c, 4);
    else if (e.kind === 'puddles') { burst(e.x, e.z, 14, c, 6); view.shake(sh.ally); }
    else if (e.kind === 'summon') { view.decals.ring(e.x, e.z, 0xffffff, e.r * 3, 0.4); burst(e.x, e.z, 16, c, 6); view.shake(sh.ally); }
    else if (e.kind === 'roll') { burst(e.x, e.z, 18, 0xe8e0d0, 7); view.shake(sh.enemy); }
    else if (e.kind === 'blast') { view.decals.ring(e.x, e.z, 0xff7a2a, e.r * 2, 0.5); burst(e.x, e.z, 36, 0xffb43a, 12, true); burst(e.x, e.z, 14, 0x3a2a24, 6); view.shake(sh.big); }
    else if (e.kind === 'burst') { view.decals.ring(e.x, e.z, 0xffffff, e.r * 2, 0.35); burst(e.x, e.z, 16, 0xf3ece0, 7); view.shake(sh.ally); }
    else {
      view.decals.ring(e.x, e.z, 0xff7a2a, e.r * 2.3, 0.45); burst(e.x, e.z, 30, 0xffb43a, 10, true); burst(e.x, e.z, 14, 0x3a2a24, 5);
      view.fxAdd.emit({ x: e.x, y: 0.6, z: e.z, vx: 0, vy: 0, vz: 0, life: 0.2, size: e.r * 2.2, size1: e.r * 3, color: 0xfff0c0 });
      view.shake(sh.big);
    }
  }));
  offs.push(bus.on('bossTelegraph', (e) => {
    if (e.kind === 'spit_puddles') for (const p of e.points) view.decals.ring(p.x, p.z, 0xff3b30, e.r * 2.1, e.dur);
    else if (e.kind === 'fire_lanes' && e.lanes) view.floor.showLanes(e.lanes, e.dur, false);
    else if (e.kind === 'throw_ice_blocks') for (const p of e.points) view.decals.ring(p.x, p.z, 0x7ad0ff, 1.2, e.dur);
    else if (e.kind === 'ice_armor') { const st = view.actor(e.enemyId); if (st) view.decals.ring(st.x, st.z, 0x9fe4ff, e.r * 2, e.dur); }
    else if (e.kind === 'spin_pull_blast') { const st = view.actor(e.enemyId); if (st) view.decals.ring(st.x, st.z, 0xff7a2a, e.r * 2, e.dur); }
  }));
  offs.push(bus.on('bossFire', (e) => {
    view.floor.showLanes(e.lanes, e.dur, true);
    const st = view.actor(e.enemyId); if (st) burst(st.x, st.z, 20, 0xffb43a, 8, true);
    view.shake(sh.ally);
  }));
  offs.push(bus.on('bossArmor', (e) => {
    const st = view.actor(e.enemyId); if (!st) return;
    const shell = (st.actor.root.userData as { armor?: { visible: boolean } }).armor; if (shell) shell.visible = e.on;
    burst(e.x, e.z, e.on ? 18 : 34, 0xbff0ff, e.on ? 6 : 12, true);
    if (!e.on) { view.decals.ring(e.x, e.z, 0xbff0ff, 4, 0.5); view.shake(sh.big); }
  }));
  offs.push(bus.on('bossPhase', (e) => {
    const st = view.actor(e.enemyId); if (!st) return;
    view.decals.ring(st.x, st.z, 0xffd24a, 6, 0.6); burst(st.x, st.z, 30, 0xffe066, 10, true); view.shake(sh.big);
    st.actor.flash.value = 1;
  }));
  offs.push(bus.on('deflect', (e) => { burst(e.x, e.z, 8, 0xfff2c0, 7, true); view.shake(sh.enemy); }));
  offs.push(bus.on('teamHit', (e) => {
    const b = view.snap?.bodies.find((o) => o.kind === 'hero' && o.defId === e.heroId);
    if (!b) return;
    view.setExpr(b.id, 'hit', 0.5);
    const st = view.actor(b.id);
    if (st) { st.actor.flash.value = 1; st.actor.rig.pulse(-3); }
    view.decals.ring(e.x, e.z, 0xff5a4a, 2.4, 0.35);
    burst(e.x, e.z, 10, 0xff7a6a, 6, true);
  }));
  return () => offs.forEach((f) => f());
}
