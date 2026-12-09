import * as THREE from 'three';
import type { EventBus } from '../../../core/events';
import type { Snapshot } from '../../../core/sim';
import { TAU, rand } from '../../util';
import type { View } from '../../view';

/** Tint per skill effect (hex). Cold = blue, fire = orange, paint = pink, wind = cream. */
const COLOR: Record<string, number> = {
  pull_enemies: 0xd7b98a, shockwave: 0xfff1d0, pierce_first: 0xff9a3a, ally_speed_boost: 0xffd24a, curve: 0xf6a3b6,
  slick_zone: 0xf08ab0, backstab: 0xb06aff, next_hit_double: 0xffd24a, frost_trail: 0x9fe4ff, freeze_nova: 0xbff0ff,
  no_wall_loss: 0x7fc8ff, lightning_link: 0xfff06a, spring_pad: 0xd9964a, blast_first: 0xff7a2a, delayed_bomb: 0xff5a3a,
};
const ZONE_COLOR: Record<string, number> = { frost: 0xaee8ff, slick: 0xf08ab0 };
const ZONE_KINDS = new Set(Object.keys(ZONE_COLOR));
const MAX_ZONES = 14; const MAX_CRUST = 8; const MAX_BOMBS = 6; const MAX_BOLTS = 3;

interface Bomb { x: number; z: number; t: number; dur: number; m: THREE.Mesh }
interface Bolt { m: THREE.Mesh; t: number }

/** Skill events -> rings, sparks, lightning line, bomb countdown; snapshot -> slick/frost decals and ice crust on frozen enemies. */
export class SkillFx {
  private readonly zoneMeshes: THREE.Mesh[] = [];
  private readonly crust: THREE.Mesh[] = [];
  private readonly bombs: Bomb[] = [];
  private readonly bolts: Bolt[] = [];
  private readonly offs: (() => void)[] = [];
  private time = 0;

  constructor(private readonly view: View, bus: EventBus) {
    const scene = view.stage.scene;
    const disc = new THREE.CircleGeometry(1, 40);
    for (let i = 0; i < MAX_ZONES; i++) {
      const m = new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.035; m.visible = false; m.layers.set(1); m.renderOrder = 1; scene.add(m); this.zoneMeshes.push(m);
    }
    const ice = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < MAX_CRUST; i++) {
      const m = new THREE.Mesh(ice, new THREE.MeshStandardMaterial({ color: 0xbfeaff, roughness: 0.08, transparent: true, opacity: 0.55, emissive: 0x2a5a78, flatShading: true }));
      m.visible = false; scene.add(m); this.crust.push(m);
    }
    const sph = new THREE.SphereGeometry(1, 14, 10);
    for (let i = 0; i < MAX_BOMBS; i++) {
      const m = new THREE.Mesh(sph, new THREE.MeshStandardMaterial({ color: 0xff5a3a, roughness: 0.3, emissive: 0x6a1a08 }));
      m.visible = false; scene.add(m);
      this.bombs.push({ x: 0, z: 0, t: 1, dur: 1, m });
    }
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < MAX_BOLTS; i++) {
      const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0xfff06a, toneMapped: false, transparent: true }));
      m.visible = false; scene.add(m); this.bolts.push({ m, t: 1 });
    }
    this.offs.push(bus.on('skill', (e) => this.onSkill(e)));
    this.offs.push(bus.on('status', (e) => {
      if (e.kind === 'frozen') this.sparks(e.x, e.z, 8, 0xbff0ff);
      else if (rand(0, 1) < 0.25) this.sparks(e.x, e.z, 2, 0x9fe4ff);
    }));
  }

  dispose(): void { this.offs.forEach((f) => f()); }

  private sparks(x: number, z: number, n: number, color: number, speed = 4): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU); const sp = rand(speed * 0.3, speed);
      this.view.fxAdd.emit({ x, y: 0.5, z, vx: Math.cos(a) * sp, vy: rand(0.5, 3), vz: Math.sin(a) * sp, life: rand(0.25, 0.5), size: rand(0.12, 0.26), size1: 0.03, color, g: 4, drag: 3 });
    }
  }

  private onSkill(e: import('../../../core/events').GameEvents['skill']): void {
    const v = this.view;
    const c = COLOR[e.effect.replace(/_(hit|boom)$/, '')] ?? 0xffffff;
    const big = e.slot === 'bump' || e.effect.endsWith('_boom') || e.effect === 'blast_first_hit';
    switch (e.effect) {
      case 'lightning_link': {
        const b = this.bolts.find((q) => q.t >= 1) ?? this.bolts[0]!;
        const x2 = e.x2 ?? e.x; const z2 = e.z2 ?? e.z;
        const len = Math.hypot(x2 - e.x, z2 - e.z) || 0.01;
        b.m.position.set((e.x + x2) / 2, 0.6, (e.z + z2) / 2); b.m.scale.set(len, 0.1, 0.1);
        b.m.rotation.y = -Math.atan2(z2 - e.z, x2 - e.x); b.m.visible = true; b.t = 0;
        for (let i = 0; i <= 8; i++) { const u = i / 8; this.sparks(e.x + (x2 - e.x) * u, e.z + (z2 - e.z) * u, 2, c, 3); }
        v.shake(2); return;
      }
      case 'delayed_bomb': {
        const bm = this.bombs.find((q) => q.t >= q.dur) ?? this.bombs[0]!;
        bm.x = e.x; bm.z = e.z; bm.t = 0; bm.dur = e.dur ?? 1; bm.m.visible = true;
        v.decals.ring(e.x, e.z, c, 0.8, 0.25); return;
      }
      case 'delayed_bomb_boom':
        v.decals.ring(e.x, e.z, 0xffc27a, e.r * 2.2, 0.4); this.sparks(e.x, e.z, 26, 0xffb43a, 9); v.shake(4); return;
      case 'slick_zone': case 'frost_trail': case 'curve': case 'next_hit_double': case 'no_wall_loss': case 'backstab': case 'pull_enemies': case 'pierce_first': case 'blast_first':
        // launch-time cue: a small ring under the hero (zones draw themselves from the snapshot)
        if (e.slot === 'launch') { v.decals.ring(e.x, e.z, c, 1.2, 0.25); return; }
        v.decals.ring(e.x, e.z, c, e.r * 2, 0.35); this.sparks(e.x, e.z, 10, c); return;
      default: break;
    }
    v.decals.ring(e.x, e.z, c, Math.max(1, e.r * 2), big ? 0.4 : 0.25);
    this.sparks(e.x, e.z, big ? 18 : 8, c, big ? 7 : 4);
    if (e.effect === 'shockwave' || e.effect === 'freeze_nova' || e.effect === 'spring_pad') v.shake(3);
    if (e.effect.endsWith('_hit')) v.shake(2);
  }

  /** Call once per frame after view.frame(). */
  update(snap: Snapshot, dt: number): void {
    this.time += dt;
    let n = 0;
    for (const z of snap.zones) {
      if (!ZONE_KINDS.has(z.kind) || n >= this.zoneMeshes.length) continue;
      const m = this.zoneMeshes[n++]!;
      m.position.set(z.x, 0.035, z.z); m.scale.setScalar(z.r); m.visible = true;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.color.setHex(ZONE_COLOR[z.kind]!); mat.opacity = Math.min(0.6, z.life * 1.2);
    }
    for (let i = n; i < this.zoneMeshes.length; i++) this.zoneMeshes[i]!.visible = false;

    let c = 0;
    for (const b of snap.bodies) {
      if (!b.frozen || c >= this.crust.length) continue;
      const m = this.crust[c++]!;
      m.position.set(b.x, b.r * 0.9, b.z); m.scale.setScalar(b.r * 1.22); m.rotation.y = this.time * 0.2; m.visible = true;
    }
    for (let i = c; i < this.crust.length; i++) this.crust[i]!.visible = false;

    for (const bm of this.bombs) {
      if (bm.t >= bm.dur) { bm.m.visible = false; continue; }
      bm.t += dt; const u = Math.min(1, bm.t / bm.dur);
      bm.m.position.set(bm.x, 0.28, bm.z);
      bm.m.scale.setScalar(0.24 * (1 + 0.25 * Math.sin(this.time * (10 + 25 * u))));
      if (bm.t >= bm.dur) bm.m.visible = false;
    }
    for (const b of this.bolts) {
      if (b.t >= 1) { b.m.visible = false; continue; }
      b.t += dt / 0.3; (b.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - b.t);
      b.m.scale.y = b.m.scale.z = 0.1 + 0.08 * Math.sin(this.time * 90);
    }
  }
}
