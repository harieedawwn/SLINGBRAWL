import type { Body } from '../../sim/types';
import { numOf, setState } from '../ai';
import type { BossBrain } from './boss';
import { BOSS_ATTACKS, type BossAttack } from './registry';

interface Mem { armor?: { t: number; absorb: number; breaks: string[]; bossId: number; vulnPct: number; stun: number } }
const memOf = (br: BossBrain): Mem => br.mem as Mem;

function heroesOf(bodies: Body[]): Body[] { return bodies.filter((b) => b.kind === 'hero'); }

/** Throw ice blocks at the heroes. A hero who bats one back hits the snowman for `reflectDmgToBoss`. */
BOSS_ATTACKS.throw_ice_blocks = {
  pick(c, _b, a) {
    const hs = heroesOf(c.g.world.bodies); const n = Math.max(1, numOf(a.count, 2));
    return Array.from({ length: n }, (_, i) => { const h = hs[i % Math.max(1, hs.length)]; return { x: h?.x ?? 0, z: h?.z ?? 0 }; });
  },
  ring: (_a, b) => b.r * 1.5,
  fire(c, b, st, br) {
    const a = br.cur as BossAttack;
    const sp = numOf(a.speed, 8); const R = numOf(a.blockRadius, 0.4); const dmg = numOf(a.dmg, 12); const reflect = numOf(a.reflectDmgToBoss, 60);
    for (const t of br.targets) {
      const dx = t.x - b.x; const dz = t.z - b.z; const d = Math.hypot(dx, dz) || 1;
      c.projectiles.push({
        id: c.g.newId(), x: b.x + (dx / d) * (b.r + R), z: b.z + (dz / d) * (b.r + R), vx: (dx / d) * sp, vz: (dz / d) * sp, r: R,
        dmg, def: 'ice_block', ice: { bossId: b.id, reflectDmg: reflect }, deflected: false, shotId: 0, chain: 0, life: 6,
      });
    }
    c.g.events.emit('attack', { enemyId: b.id, enemyDef: br.def.id, kind: 'spit', x: b.x, z: b.z, r: b.r });
    setState(st, 'recover', 0.8);
  },
};

/** Ice armor soaks most of the damage until a chain of 2+ or a returned ice block breaks it (or it times out). */
BOSS_ATTACKS.ice_armor = {
  pick: () => [],
  ring: (_a, b) => b.r * 1.7,
  fire(c, b, st, br) {
    const a = br.cur as BossAttack;
    memOf(br).armor = {
      t: numOf(a.duration, 10), absorb: numOf(a.absorbPct, 85) / 100,
      breaks: Array.isArray(a.armorBreaksOn) ? (a.armorBreaksOn as string[]) : [],
      bossId: b.id, vulnPct: numOf(a.vulnerablePct, 50), stun: numOf(a.vulnerable, 1.5),
    };
    c.g.events.emit('bossArmor', { enemyId: b.id, on: true, x: b.x, z: b.z });
    setState(st, 'recover', 0.8);
  },
  tick(c, br, dt) {
    const m = memOf(br); if (!m.armor) return;
    m.armor.t -= dt;
    if (m.armor.t <= 0) {
      const b = c.g.body(m.armor.bossId); m.armor = undefined
      if (b) c.g.events.emit('bossArmor', { enemyId: b.id, on: false, x: b.x, z: b.z });
    }
  },
  absorb(c, b, st, br, dmg, chain, src) {
    const m = memOf(br); const ar = m.armor; if (!ar) return dmg;
    const breaks = (ar.breaks.includes('ice_block') && src === 'ice_block')
      || ar.breaks.some((k) => k.startsWith('chain>=') && chain >= Number(k.slice(7)));
    if (!breaks) return dmg * (1 - ar.absorb);
    m.armor = undefined;
    c.g.events.emit('bossArmor', { enemyId: b.id, on: false, x: b.x, z: b.z });
    br.vulnPct = ar.vulnPct;
    st.locked = false; setState(st, 'stun', ar.stun);
    return dmg;
  },
};
