import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BiomeDef } from '../../../data';
import { TAU, cnv, lerp, rand, shade, speckle, tex } from '../../util';
import { buildBumpers, hitBumper, updateBumper } from '../bumpers';
import type { ArenaView } from '../types';

const TAG = 'SLINGBRAWL';

function floorTexture(AW: number, AD: number, base: string, lines: string[]): { t: THREE.Texture; W: number; D: number } {
  const PX = 80; const W = 22; const D = 15;
  const [c, g] = cnv(W * PX, D * PX);
  g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  speckle(g, c.width, c.height, 2600, [shade(base, -23), shade(base, 50), shade(base, -41), shade(base, 43)], 1, 5);
  speckle(g, c.width, c.height, 30, [shade(base, -26), shade(base, -10)], 40, 120);
  g.strokeStyle = 'rgba(70,64,56,.35)'; g.lineWidth = 3;
  for (let x = 0; x <= W; x += 3.5) { g.beginPath(); g.moveTo(x * PX + 30, 0); g.lineTo(x * PX + 30, c.height); g.stroke(); }
  for (let z = 0; z <= D; z += 3.5) { g.beginPath(); g.moveTo(0, z * PX + 40); g.lineTo(c.width, z * PX + 40); g.stroke(); }
  g.strokeStyle = 'rgba(55,50,44,.5)'; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    let x = rand(0, c.width); let y = rand(0, c.height); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += rand(-60, 60); y += rand(-60, 60); g.lineTo(x, y); }
    g.stroke();
  }
  const P = (x: number, z: number): [number, number] => [(x + W / 2) * PX, (z + D / 2) * PX];
  const [l1 = '#e2b938', l2 = '#4f86c6'] = lines;
  const hw = AW / 2 - 0.45; const hd = AD / 2 - 0.45;
  g.globalAlpha = 0.9; g.lineCap = 'round';
  g.strokeStyle = l1; g.lineWidth = 0.12 * PX; g.beginPath();
  [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]].forEach(([x, z], i) => { const [px, pz] = P(x!, z!); if (i) g.lineTo(px, pz); else g.moveTo(px, pz); });
  g.stroke();
  g.lineWidth = 0.1 * PX; g.beginPath(); g.moveTo(...P(0, -hd)); g.lineTo(...P(0, hd)); g.stroke();
  g.beginPath(); g.arc(...P(0, 0), 1.6 * PX, 0, TAU); g.stroke();
  g.strokeStyle = l2; g.lineWidth = 0.09 * PX;
  for (const s of [-1, 1]) { g.beginPath(); g.arc(...P(s * hw, 0), 2.9 * PX, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); g.stroke(); }
  for (const s of [-1, 1]) { g.beginPath(); g.arc(...P(s * (hw - 2.2), 0), 0.9 * PX, 0, TAU); g.stroke(); }
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1;
  speckle(g, c.width, c.height, 900, ['#000'], 2, 9);
  g.globalCompositeOperation = 'source-over';
  const [b, bg] = cnv(c.width, c.height);
  bg.fillStyle = base; bg.fillRect(0, 0, b.width, b.height);
  speckle(bg, b.width, b.height, 1400, [shade(base, -23), shade(base, 50)], 1, 4);
  bg.drawImage(c, 0, 0);
  return { t: tex(b), W, D };
}

function brickTexture(w: number, h: number, base: string, win: boolean): HTMLCanvasElement {
  const [c, g] = cnv(w, h); g.fillStyle = '#6e5a4e'; g.fillRect(0, 0, w, h);
  const bw = 32; const bh = 14;
  for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) { g.fillStyle = shade(base, rand(-12, 12)); g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
  speckle(g, w, h, 300, ['#000', '#fff'], 1, 3);
  if (win) {
    for (let y = 40; y < h - 60; y += 112) for (let x = 36; x < w - 60; x += 96) {
      g.fillStyle = '#d9cbb2'; g.fillRect(x - 5, y - 5, 54, 78); g.fillStyle = '#2f3d52'; g.fillRect(x, y, 44, 68);
      g.fillStyle = 'rgba(160,200,230,.35)'; g.fillRect(x + 3, y + 3, 16, 62); g.fillStyle = '#d9cbb2'; g.fillRect(x + 20, y, 4, 68); g.fillRect(x, y + 32, 44, 4);
    }
  }
  return c;
}

function graffiti(): HTMLCanvasElement {
  const [c, g] = cnv(1600, 300);
  g.translate(800, 150); g.rotate(-0.025);
  g.font = '800 210px "Baloo 2", "Be Vietnam Pro", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const cols = ['#2ec5c4', '#ffc53a', '#ff6b9a', '#ff8a2a'];
  for (let i = 0; i < 30; i++) { g.fillStyle = cols[i % 4]!; g.globalAlpha = 0.85; g.beginPath(); g.arc(rand(-760, 760), rand(-120, 120), rand(6, 22), 0, TAU); g.fill(); }
  g.globalAlpha = 1; g.lineJoin = 'round';
  const y = 22;
  g.lineWidth = 40; g.strokeStyle = '#1d1430'; g.strokeText(TAG, 0, y);
  g.lineWidth = 18; g.strokeStyle = '#fff6e6'; g.strokeText(TAG, 0, y);
  const gr = g.createLinearGradient(-640, 0, 640, 0);
  gr.addColorStop(0, '#ffc53a'); gr.addColorStop(0.35, '#ff8a2a'); gr.addColorStop(0.65, '#ff6b9a'); gr.addColorStop(1, '#2ec5c4');
  g.fillStyle = gr; g.fillText(TAG, 0, y);
  g.fillStyle = '#ff6b9a';
  for (let i = 0; i < 10; i++) { const x = rand(-600, 600); const l = rand(20, 60); g.fillRect(x, 92, 8, l); g.beginPath(); g.arc(x + 4, 92 + l, 6, 0, TAU); g.fill(); }
  return c;
}

/** Rooftop court: concrete floor with painted lines, curbs with hazard strips, low graffiti wall, fences, brick blocks, water tower, cones, bumper props. */
export function buildSanThuong(biome: BiomeDef): ArenaView {
  const group = new THREE.Group();
  const AW = biome.arena.w; const AD = biome.arena.d;
  const pal = biome.palette as { floor?: string; lines?: string[] } | undefined;

  const f = floorTexture(AW, AD, pal?.floor ?? '#a49d90', pal?.lines ?? []);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(f.W, f.D), new THREE.MeshStandardMaterial({ map: f.t, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  {
    const [c, g] = cnv(256, 256); g.fillStyle = '#9f998d'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 500, ['#7d776c', '#bdb6a9'], 1, 4);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshStandardMaterial({ map: tex(c, true, [24, 18]), roughness: 0.95 }));
    roof.rotation.x = -Math.PI / 2; roof.position.y = -0.01; roof.receiveShadow = true; group.add(roof);
  }

  // curbs
  const T = 0.7; const hb = 0.55; const hf = 0.42;
  {
    const [c, g] = cnv(256, 128); g.fillStyle = '#c9c3b6'; g.fillRect(0, 0, 256, 128); speckle(g, 256, 128, 900, ['#8f897e', '#e2dccf', '#a49e92'], 1, 3);
    const cm = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.9, color: 0xc9c3b8 });
    const geoCache = new Map<string, THREE.BufferGeometry>();
    const block = (x: number, z: number, w: number, d: number, h: number): void => {
      const key = `${w.toFixed(2)}_${d.toFixed(2)}_${h}`;
      let geo = geoCache.get(key);
      if (!geo) { geo = new RoundedBoxGeometry(w, h, d, 2, 0.06); geoCache.set(key, geo); }
      const m = new THREE.Mesh(geo, cm); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; group.add(m);
    };
    // QA-4: a half tyre on the wall line sits in a real gap of the curb (its arch, not a block, is what the ball meets).
    const gapsAt = (sign: number): [number, number][] =>
      biome.bumpers.filter((b) => b.kind === 'half_tyre' && Math.sign(b.z) === sign).map((b): [number, number] => [b.x - b.r - 0.12, b.x + b.r + 0.12]);
    const strip = (z: number, h: number, gaps: [number, number][]): void => {
      for (let x = -AW / 2 - T / 2; x < AW / 2 + T / 2 - 0.1; x += 2.4) {
        const x1 = x + Math.min(2.36, AW / 2 + T - x - T / 2);
        let spans: [number, number][] = [[x, x1]];
        for (const [g0, g1] of gaps) spans = spans.flatMap(([a, b]): [number, number][] => (g1 <= a || g0 >= b ? [[a, b]] : [[a, Math.min(b, g0)], [Math.max(a, g1), b]].filter(([p, q]) => q! - p! > 0.05) as [number, number][]));
        for (const [a, b] of spans) block((a + b) / 2, z, b - a, T, h);
      }
    };
    strip(-AD / 2 - T / 2, hb, gapsAt(-1)); strip(AD / 2 + T / 2, hf, gapsAt(1));
    for (let z = -AD / 2; z < AD / 2 - 0.1; z += 2.5) {
      const d = Math.min(2.46, AD / 2 - z);
      block(-AW / 2 - T / 2, z + d / 2, T, d, hb); block(AW / 2 + T / 2, z + d / 2, T, d, hb);
    }
    const [hc, hg] = cnv(256, 32); hg.fillStyle = '#f0c12e'; hg.fillRect(0, 0, 256, 32); hg.fillStyle = '#26221d';
    for (let i = -2; i < 12; i++) { hg.beginPath(); hg.moveTo(i * 28, 32); hg.lineTo(i * 28 + 14, 32); hg.lineTo(i * 28 + 30, 0); hg.lineTo(i * 28 + 16, 0); hg.fill(); }
    const hm = new THREE.MeshStandardMaterial({ map: tex(hc, true, [3, 1]), roughness: 0.7 });
    for (const s of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.14), hm);
      strip.rotation.x = -Math.PI / 2; strip.rotation.z = Math.PI / 2; strip.position.set(s * (AW / 2 + 0.35), hb + 0.006, 0); group.add(strip);
    }
  }

  // low graffiti wall right behind the back curb: close enough to sit in frame at 16:9
  const wallZ = -AD / 2 - T - 0.3; const wallH = 1.8; const wallW = AW + 2.2;
  let tag: THREE.Object3D | undefined;
  {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wallW, wallH, 0.5), new THREE.MeshStandardMaterial({ map: tex(brickTexture(512, 256, '#a2543d', false), true, [3.2, 0.9]), roughness: 0.92 }));
    wall.position.set(0, wallH / 2, wallZ); wall.castShadow = wall.receiveShadow = true; group.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(wallW + 0.3, 0.18, 0.7), new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 }));
    cap.position.set(0, wallH + 0.09, wallZ); cap.castShadow = true; group.add(cap);
    const gm = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, opacity: 0 });
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.8), gm);
    gp.position.set(0, wallH * 0.52, wallZ + 0.26); group.add(gp); tag = gp;
    const fontReady = Promise.race([document.fonts?.load(`800 120px "Baloo 2"`, TAG) ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    void fontReady.then(() => { gm.map = tex(graffiti()); gm.opacity = 1; gm.needsUpdate = true; });
  }

  // far dressing: tall wall, fences, buildings, water tower, cones
  {
    const farZ = -AD / 2 - 5.2;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 3.6, 0.6), new THREE.MeshStandardMaterial({ map: tex(brickTexture(512, 512, '#9a4a36', false), true, [3, 1.2]), roughness: 0.92 }));
    wall.position.set(0, 1.8, farZ); wall.receiveShadow = true; group.add(wall);
    const [fc, fg] = cnv(128, 128); fg.strokeStyle = '#8b9097'; fg.lineWidth = 5; fg.beginPath(); fg.moveTo(0, 64); fg.lineTo(64, 0); fg.lineTo(128, 64); fg.lineTo(64, 128); fg.closePath(); fg.stroke();
    const fenceTex = tex(fc, true, [1, 1]);
    const post = new THREE.MeshStandardMaterial({ color: 0x8f959c, metalness: 0.6, roughness: 0.4 });
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8);
    const fence = (x1: number, z1: number, x2: number, z2: number): void => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const t = fenceTex.clone(); t.repeat.set(len / 0.5, 3.2); t.needsUpdate = true;
      const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.5 });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), m);
      p.position.set((x1 + x2) / 2, 0.9, (z1 + z2) / 2); p.rotation.y = -Math.atan2(z2 - z1, x2 - x1); p.layers.set(1); group.add(p);
      const n = Math.ceil(len / 2.5);
      for (let i = 0; i <= n; i++) { const c = new THREE.Mesh(postGeo, post); c.position.set(lerp(x1, x2, i / n), 0.9, lerp(z1, z2, i / n)); c.castShadow = true; group.add(c); }
    };
    fence(-8, farZ, -12.5, farZ); fence(8, farZ, 12.5, farZ);
    fence(-12.5, farZ, -12.5, AD / 2 + 2); fence(12.5, farZ, 12.5, AD / 2 + 2);
    const bricks = [brickTexture(512, 512, '#a5533f', true), brickTexture(512, 512, '#c7a27c', true), brickTexture(512, 512, '#8c4535', true)];
    const topMat = new THREE.MeshStandardMaterial({ color: 0xcdbfa8, roughness: 0.9 });
    const bld = (x: number, z: number, w: number, d: number, h: number, k: number): void => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex(bricks[k]!, true, [w / 6, h / 6]), roughness: 0.95 }));
      m.position.set(x, h / 2 - 3, z); group.add(m);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4), topMat); top.position.set(x, h - 3 + 0.17, z); group.add(top);
    };
    bld(-17, -20, 9, 6, 15, 0); bld(-7.5, -23, 8, 6, 19, 1); bld(1.5, -22, 9, 6, 13, 2); bld(11, -21, 8, 7, 17, 0); bld(20, -18, 8, 6, 12, 1);
    bld(-24, -8, 7, 10, 10, 2); bld(24, -6, 7, 10, 11, 0); bld(-23, 4, 6, 8, 8, 1); bld(23, 6, 6, 8, 9, 2);
    const wt = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.85 }); const metal = new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.7, metalness: 0.3 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 3, 20), wood); tank.position.y = 4.2; wt.add(tank);
    const roofc = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.3, 20), metal); roofc.position.y = 6.35; wt.add(roofc);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 6), metal); leg.position.set(Math.cos(a) * 1.2, 1.4, Math.sin(a) * 1.2); wt.add(leg); }
    wt.position.set(10, 0, farZ - 2.4); wt.traverse((o) => { o.castShadow = true; }); group.add(wt);
    const coneM = new THREE.MeshStandardMaterial({ color: 0xff6a1f, roughness: 0.6 }); const whiteM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    for (const [x, z] of [[-10.2, -6.4], [10.4, -6.8], [-10.6, 3.5]] as const) {
      const c = new THREE.Group();
      const k = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 16), coneM); k.position.y = 0.5; c.add(k);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.7), coneM); b.position.y = 0.03; c.add(b);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.235, 0.14, 16), whiteM); r.position.y = 0.55; c.add(r);
      c.position.set(x, 0, z); c.traverse((o) => { o.castShadow = true; }); group.add(c);
    }
  }

  const bumpers = buildBumpers(biome.bumpers, group);
  return {
    group, bumpers,
    tag,
    showcase: [{ x: -4.8, y: wallH, z: wallZ }, { x: 4.8, y: wallH, z: wallZ }],
    hit(i, speed) { const b = bumpers[i]; if (b) hitBumper(b, speed); },
    update(dt) { for (const b of bumpers) updateBumper(b, dt); },
  };
}
