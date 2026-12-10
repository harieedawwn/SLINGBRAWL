import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BiomeDef } from '../../../data';
import { TAU, cnv, rand, shade, speckle, tex } from '../../util';
import { buildBumpers, hitBumper, updateBumper } from '../bumpers';
import type { ArenaView } from '../types';
import { icicles } from './props';

function floorTexture(AW: number, AD: number, base: string, lines: string[]): THREE.Texture {
  const PX = 80; const W = 22; const D = 15;
  const [c, g] = cnv(W * PX, D * PX);
  g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  speckle(g, c.width, c.height, 2200, [shade(base, -10), shade(base, 18), '#ffffff'], 1, 5);
  const P = (x: number, z: number): [number, number] => [(x + W / 2) * PX, (z + D / 2) * PX];
  // frozen cracks
  g.strokeStyle = 'rgba(110,160,200,.5)'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    let x = rand(-W / 2, W / 2); let z = rand(-D / 2, D / 2); let a = rand(0, TAU);
    g.beginPath(); g.moveTo(...P(x, z));
    for (let s = 0; s < 6; s++) { a += rand(-0.7, 0.7); x += Math.cos(a) * rand(0.4, 1.1); z += Math.sin(a) * rand(0.4, 1.1); g.lineTo(...P(x, z)); }
    g.stroke();
  }
  const [l1 = '#ffffff', l2 = '#8fb6d6'] = lines;
  const hw = AW / 2 - 0.45; const hd = AD / 2 - 0.45;
  g.globalAlpha = 0.9; g.lineJoin = 'round';
  g.strokeStyle = l1; g.lineWidth = 0.12 * PX; g.strokeRect(...P(-hw, -hd), 2 * hw * PX, 2 * hd * PX);
  g.lineWidth = 0.1 * PX; g.beginPath(); g.moveTo(...P(0, -hd)); g.lineTo(...P(0, hd)); g.stroke();
  g.strokeStyle = l2; g.lineWidth = 0.09 * PX;
  g.beginPath(); g.arc(...P(0, 0), 2.1 * PX, 0, TAU); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(...P(s * hw, 0), 2.9 * PX, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); g.stroke(); }
  g.globalAlpha = 1;
  return tex(c);
}

function frostBrick(w: number, h: number, base: string, win: boolean): HTMLCanvasElement {
  const [c, g] = cnv(w, h); g.fillStyle = '#7d8a99'; g.fillRect(0, 0, w, h);
  const bw = 32; const bh = 14;
  for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) { g.fillStyle = shade(base, rand(-10, 10)); g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
  speckle(g, w, h, 500, ['#ffffff', '#cfe3f0'], 1, 3);
  if (win) for (let y = 40; y < h - 60; y += 112) for (let x = 36; x < w - 60; x += 96) {
    const lit = Math.random() < 0.4;
    g.fillStyle = '#e9f1f7'; g.fillRect(x - 5, y - 5, 54, 78); g.fillStyle = lit ? '#ffe6a0' : '#4a6178'; g.fillRect(x, y, 44, 68);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 3, y + 3, 14, 62); g.fillStyle = '#e9f1f7'; g.fillRect(x + 20, y, 4, 68); g.fillRect(x, y + 32, 44, 4);
  }
  return c;
}

/** Quảng Trường Băng: pale frozen plaza, snow-banked curbs, icicle-hung shopfronts, snowy pines and lamp posts under a cold sky. */
export function buildQuangTruongBang(biome: BiomeDef): ArenaView {
  const group = new THREE.Group();
  const AW = biome.arena.w; const AD = biome.arena.d;
  const pal = biome.palette;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 15), new THREE.MeshPhysicalMaterial({ map: floorTexture(AW, AD, pal.floor, pal.lines), roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  {
    const [c, g] = cnv(256, 256); g.fillStyle = '#e8eff5'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 500, ['#ffffff', '#cfdce8'], 1, 4);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshStandardMaterial({ map: tex(c, true, [24, 18]), roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; group.add(ground);
  }

  // snow-banked curbs
  const T = 0.7; const hb = 0.5; const hf = 0.38;
  {
    const wall = new THREE.MeshStandardMaterial({ color: 0xdfe9f1, roughness: 0.9 });
    const bank = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    const block = (x: number, z: number, w: number, d: number, h: number): void => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h - 0.1, d, 2, 0.06), wall); m.position.set(x, (h - 0.1) / 2, z); m.castShadow = m.receiveShadow = true; group.add(m);
      const t = new THREE.Mesh(new RoundedBoxGeometry(w + 0.1, 0.16, d + 0.1, 3, 0.07), bank); t.position.set(x, h - 0.04, z); t.castShadow = true; group.add(t);
    };
    for (let x = -AW / 2 - T / 2; x < AW / 2 + T / 2 - 0.1; x += 2.4) {
      const w = Math.min(2.36, AW / 2 + T - x - T / 2);
      block(x + w / 2, -AD / 2 - T / 2, w, T, hb); block(x + w / 2, AD / 2 + T / 2, w, T, hf);
    }
    for (let z = -AD / 2; z < AD / 2 - 0.1; z += 2.5) {
      const d = Math.min(2.46, AD / 2 - z);
      block(-AW / 2 - T / 2, z + d / 2, T, d, hb); block(AW / 2 + T / 2, z + d / 2, T, d, hb);
    }
  }

  const farZ = -AD / 2 - 5.2;
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xcfeeff, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.85 });
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf6fafd, roughness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2f3a4a, roughness: 0.7, metalness: 0.3 });

  // shopfront row behind the back curb, icicles along the roof edge
  {
    const bricks = [frostBrick(512, 512, '#9fb3c6', true), frostBrick(512, 512, '#b8a898', true), frostBrick(512, 512, '#8ea6bb', true)];
    const bld = (x: number, z: number, w: number, d: number, h: number, k: number): void => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex(bricks[k]!, true, [w / 6, h / 6]), roughness: 0.95 }));
      m.position.set(x, h / 2 - 3, z); group.add(m);
      const top = new THREE.Mesh(new RoundedBoxGeometry(w + 0.5, 0.5, d + 0.5, 3, 0.2), snowM); top.position.set(x, h - 3 + 0.2, z); group.add(top);
      const ic = icicles(Math.round(w * 1.6), 0.9, w - 0.4); ic.position.set(x, h - 3, z + d / 2 + 0.2); group.add(ic);
    };
    bld(-17, -20, 9, 6, 15, 0); bld(-7.5, -23, 8, 6, 19, 2); bld(1.5, -22, 9, 6, 13, 1); bld(11, -21, 8, 7, 17, 0); bld(20, -18, 8, 6, 12, 2);
    bld(-24, -8, 7, 10, 10, 1); bld(24, -6, 7, 10, 11, 0); bld(-23, 4, 6, 8, 8, 2); bld(23, 6, 6, 8, 9, 1);
    // low wall right behind the back curb with its own icicles
    const wallZ = -AD / 2 - T - 0.3; const wallH = 1.4;
    const w = new THREE.Mesh(new THREE.BoxGeometry(AW + 2.2, wallH, 0.5), new THREE.MeshStandardMaterial({ map: tex(frostBrick(512, 256, '#a9bccd', false), true, [3.2, 0.9]), roughness: 0.92 }));
    w.position.set(0, wallH / 2, wallZ); w.castShadow = w.receiveShadow = true; group.add(w);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(AW + 2.5, 0.24, 0.8, 3, 0.1), snowM); cap.position.set(0, wallH + 0.1, wallZ); group.add(cap);
    for (const x0 of [-4.5, 0.5, 4.8]) { const ic = icicles(7, 0.45, 2.2); ic.position.set(x0, wallH, wallZ + 0.28); group.add(ic); }

    // snowy pines, lamp posts, snow piles
    const trunk = new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.9 }); const pine = new THREE.MeshStandardMaterial({ color: 0x3f7a62, roughness: 0.85 });
    const tree = (x: number, z: number, s: number): void => {
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8), trunk); tr.position.y = 0.4; t.add(tr);
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.85 - i * 0.2, 1.1, 14), pine); c.position.y = 1.15 + i * 0.75; t.add(c);
        const sn = new THREE.Mesh(new THREE.ConeGeometry(0.6 - i * 0.16, 0.5, 14), snowM); sn.position.y = 1.45 + i * 0.75; t.add(sn);
      }
      t.position.set(x, 0, z); t.scale.setScalar(s); t.traverse((o) => { o.castShadow = true; }); group.add(t);
    };
    for (const [x, z, s] of [[-9.8, farZ + 1.6, 1.2], [9.6, farZ + 2.0, 1.4], [-10.8, -1.6, 1], [10.9, 2.2, 1.1], [-6.6, farZ + 0.6, 0.9], [6.2, farZ + 0.4, 1]] as const) tree(x, z, s);
    const lamp = (x: number, z: number): void => {
      const l = new THREE.Group();
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 8), dark); p.position.y = 1.6; l.add(p);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff1c4, toneMapped: false })); bulb.position.y = 3.3; l.add(bulb);
      const cp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 8, 0, TAU, 0, Math.PI / 2), snowM); cp.scale.y = 0.5; cp.position.y = 3.5; l.add(cp);
      l.position.set(x, 0, z); l.traverse((o) => { o.castShadow = true; }); group.add(l);
    };
    lamp(-7.4, wallZ - 0.4); lamp(7.4, wallZ - 0.4); lamp(-11.6, 1.2); lamp(11.8, -2.4);
    for (const [x, z, s] of [[-11.2, -5.4, 1.2], [11.4, -5.8, 1.5], [-3.4, farZ + 0.3, 1], [3.8, farZ + 0.5, 1.2], [11.6, 4.6, 1]] as const) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 10, 0, TAU, 0, Math.PI / 2), snowM); sp.scale.set(s, 0.6 * s, s * 0.9); sp.position.set(x, 0, z); sp.castShadow = true; group.add(sp);
    }
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.6, 6), iceMat); shard.position.set(-10.2, 0.8, -5.9); shard.rotation.z = 0.2; group.add(shard);
  }

  const bumpers = buildBumpers(biome.bumpers, group);
  return {
    group, bumpers,
    showcase: [{ x: -4.8, y: 4.2, z: -AD / 2 - T - 0.3 }, { x: 4.8, y: 4.2, z: -AD / 2 - T - 0.3 }],
    hit(i, speed) { const b = bumpers[i]; if (b) hitBumper(b, speed); },
    update(dt) { for (const b of bumpers) updateBumper(b, dt); },
  };
}
