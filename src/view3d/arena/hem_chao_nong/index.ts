import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BiomeDef } from '../../../data';
import { TAU, cnv, rand, shade, speckle, tex } from '../../util';
import { buildBumpers, hitBumper, updateBumper } from '../bumpers';
import type { ArenaView } from '../types';
import { bambooBasket } from './props';

function floorTexture(AW: number, AD: number, base: string, lines: string[]): THREE.Texture {
  const PX = 80; const W = 22; const D = 15;
  const [c, g] = cnv(W * PX, D * PX);
  g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  speckle(g, c.width, c.height, 2400, [shade(base, -16), shade(base, 28), shade(base, -28)], 1, 5);
  const P = (x: number, z: number): [number, number] => [(x + W / 2) * PX, (z + D / 2) * PX];
  // steel floor plates with rivets
  g.strokeStyle = 'rgba(20,16,14,.55)'; g.lineWidth = 4;
  for (let x = -W / 2; x <= W / 2; x += 3.7) { g.beginPath(); g.moveTo(...P(x, -D / 2)); g.lineTo(...P(x, D / 2)); g.stroke(); }
  for (let z = -D / 2; z <= D / 2; z += 3.7) { g.beginPath(); g.moveTo(...P(-W / 2, z)); g.lineTo(...P(W / 2, z)); g.stroke(); }
  g.fillStyle = shade(base, 38);
  for (let x = -W / 2 + 0.3; x < W / 2; x += 3.7) for (let z = -D / 2 + 0.3; z < D / 2; z += 3.7) for (const [dx, dz] of [[0, 0], [3.1, 0], [0, 3.1], [3.1, 3.1]] as const) { g.beginPath(); g.arc(...P(x + dx, z + dz), 5, 0, TAU); g.fill(); }
  const [l1 = '#e2a238', l2 = '#c95a3a'] = lines;
  const hw = AW / 2 - 0.45; const hd = AD / 2 - 0.45;
  g.globalAlpha = 0.92; g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = l1; g.lineWidth = 0.12 * PX; g.strokeRect(...P(-hw, -hd), 2 * hw * PX, 2 * hd * PX);
  g.lineWidth = 0.1 * PX; g.beginPath(); g.moveTo(...P(0, -hd)); g.lineTo(...P(0, hd)); g.stroke();
  g.beginPath(); g.arc(...P(0, 0), 1.6 * PX, 0, TAU); g.stroke();
  g.strokeStyle = l2; g.lineWidth = 0.09 * PX;
  for (const s of [-1, 1]) { g.beginPath(); g.arc(...P(s * hw, 0), 2.9 * PX, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); g.stroke(); }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out'; speckle(g, c.width, c.height, 700, ['#000'], 2, 8); g.globalCompositeOperation = 'source-over';
  const [b, bg] = cnv(c.width, c.height); bg.fillStyle = base; bg.fillRect(0, 0, b.width, b.height); speckle(bg, b.width, b.height, 1200, [shade(base, -18), shade(base, 24)], 1, 4); bg.drawImage(c, 0, 0);
  return tex(b);
}

function brickTexture(w: number, h: number, base: string, win: boolean): HTMLCanvasElement {
  const [c, g] = cnv(w, h); g.fillStyle = '#4a3630'; g.fillRect(0, 0, w, h);
  const bw = 32; const bh = 14;
  for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) { g.fillStyle = shade(base, rand(-12, 12)); g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
  speckle(g, w, h, 300, ['#000', '#fff'], 1, 3);
  if (win) for (let y = 40; y < h - 60; y += 112) for (let x = 36; x < w - 60; x += 96) {
    const lit = Math.random() < 0.6;
    g.fillStyle = '#d9cbb2'; g.fillRect(x - 5, y - 5, 54, 78); g.fillStyle = lit ? '#ffc766' : '#2f3550'; g.fillRect(x, y, 44, 68);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 3, y + 3, 14, 62); g.fillStyle = '#d9cbb2'; g.fillRect(x + 20, y, 4, 68); g.fillRect(x, y + 32, 44, 4);
  }
  return c;
}

function awningTexture(a: string, b: string): THREE.CanvasTexture {
  const [c, g] = cnv(128, 32); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 16, 0, 16, 32); }
  return tex(c, true, [1, 1]);
}

/** Hẻm Chảo Nóng: steel-plate court under paper lanterns, brick curbs, food carts and steamer stacks behind, a lit-window night skyline. */
export function buildHemChaoNong(biome: BiomeDef): ArenaView {
  const group = new THREE.Group();
  const AW = biome.arena.w; const AD = biome.arena.d;
  const pal = biome.palette;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 15), new THREE.MeshStandardMaterial({ map: floorTexture(AW, AD, pal.floor, pal.lines), roughness: 0.55, metalness: 0.15 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  {
    const [c, g] = cnv(256, 256); g.fillStyle = '#35302d'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 500, ['#27221f', '#4a443f'], 1, 4);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshStandardMaterial({ map: tex(c, true, [24, 18]), roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; group.add(ground);
  }

  // brick curbs with stone caps
  const T = 0.7; const hb = 0.55; const hf = 0.42;
  {
    const bm = new THREE.MeshStandardMaterial({ map: tex(brickTexture(256, 128, '#9a4a38', false), true, [2, 1]), roughness: 0.9 });
    const cap = new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.9 });
    const block = (x: number, z: number, w: number, d: number, h: number): void => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h - 0.1, d, 2, 0.05), bm); m.position.set(x, (h - 0.1) / 2, z); m.castShadow = m.receiveShadow = true; group.add(m);
      const t = new THREE.Mesh(new RoundedBoxGeometry(w + 0.04, 0.1, d + 0.04, 2, 0.04), cap); t.position.set(x, h - 0.05, z); t.castShadow = true; group.add(t);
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
  const lanternMats = [0xe8412b, 0xff8a2a, 0xffc53a].map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const cord = new THREE.LineBasicMaterial({ color: 0x2a211c });
  const lanternGeo = new THREE.SphereGeometry(0.2, 14, 10); const capGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10); const capMat = new THREE.MeshStandardMaterial({ color: 0x2a211c });
  const lanternString = (x1: number, z1: number, x2: number, z2: number, y: number, sag: number, n: number): void => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3(x1 + (x2 - x1) * t, y - Math.sin(Math.PI * t) * sag, z1 + (z2 - z1) * t)); }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cord));
    for (let i = 1; i < n; i++) {
      const t = i / n; const l = new THREE.Mesh(lanternGeo, lanternMats[i % 3]!);
      l.scale.set(1, 1.15, 1); l.position.set(x1 + (x2 - x1) * t, y - Math.sin(Math.PI * t) * sag - 0.22, z1 + (z2 - z1) * t); group.add(l);
      const c = new THREE.Mesh(capGeo, capMat); c.position.copy(l.position); c.position.y += 0.22; group.add(c);
    }
  };

  // low brick wall right behind the back curb, with chili strings
  const wallZ = -AD / 2 - T - 0.3; const wallH = 1.8; const wallW = AW + 2.2;
  {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wallW, wallH, 0.5), new THREE.MeshStandardMaterial({ map: tex(brickTexture(512, 256, '#8c4535', false), true, [3.2, 0.9]), roughness: 0.92 }));
    wall.position.set(0, wallH / 2, wallZ); wall.castShadow = wall.receiveShadow = true; group.add(wall);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(wallW + 0.3, 0.18, 0.7), new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.9 })); cap.position.set(0, wallH + 0.09, wallZ); group.add(cap);
    const chili = new THREE.MeshStandardMaterial({ color: 0xd8312e, roughness: 0.4 }); const cg = new THREE.CapsuleGeometry(0.05, 0.22, 4, 8);
    for (const x0 of [-5.6, 1.4, 5.2]) for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(cg, chili); c.position.set(x0 + i * 0.16, wallH + 0.1 - (i % 2) * 0.1, wallZ + 0.4); c.rotation.z = rand(-0.4, 0.4); group.add(c); }
  }
  lanternString(-AW / 2 - 1.5, wallZ - 0.1, AW / 2 + 1.5, wallZ - 0.1, wallH + 2.7, 0.5, 14);
  lanternString(-AW / 2 - 1.5, wallZ - 2.6, AW / 2 + 1.5, wallZ - 2.6, wallH + 3.5, 0.6, 15);

  // far dressing: stalls, steamer stacks, crates, tall brick buildings with lit windows, water tower, cones
  {
    const bricks = [brickTexture(512, 512, '#9a4a36', true), brickTexture(512, 512, '#7a4a3c', true), brickTexture(512, 512, '#b0603c', true)];
    const topMat = new THREE.MeshStandardMaterial({ color: 0xa79d90, roughness: 0.9 });
    const bld = (x: number, z: number, w: number, d: number, h: number, k: number): void => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex(bricks[k]!, true, [w / 6, h / 6]), roughness: 0.95 }));
      m.position.set(x, h / 2 - 3, z); group.add(m);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4), topMat); top.position.set(x, h - 3 + 0.17, z); group.add(top);
    };
    bld(-17, -20, 9, 6, 15, 0); bld(-7.5, -23, 8, 6, 19, 1); bld(1.5, -22, 9, 6, 13, 2); bld(11, -21, 8, 7, 17, 0); bld(20, -18, 8, 6, 12, 1);
    bld(-24, -8, 7, 10, 10, 2); bld(24, -6, 7, 10, 11, 0); bld(-23, 4, 6, 8, 8, 1); bld(23, 6, 6, 8, 9, 2);
    lanternString(-12, farZ - 3, 12, farZ - 5, 6.2, 0.9, 20);

    const stall = (x: number, z: number, a: string, b: string): void => {
      const s = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.2), new THREE.MeshStandardMaterial({ color: 0x6b5a4c, roughness: 0.8 })); body.position.y = 0.5; s.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.4), new THREE.MeshStandardMaterial({ color: 0xc9cdd3, metalness: 0.5, roughness: 0.4 })); top.position.y = 1.05; s.add(top);
      for (const sx of [-1.2, 1.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), capMat); p.position.set(sx, 1.8, -0.5); s.add(p); }
      const aw = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 1.5), new THREE.MeshStandardMaterial({ map: awningTexture(a, b), roughness: 0.8 })); aw.position.set(0, 2.55, -0.1); aw.rotation.x = 0.22; s.add(aw);
      const st = bambooBasket(0.42, 3); st.position.set(-0.6, 1.1, 0.05); s.add(st);
      const st2 = bambooBasket(0.34, 2); st2.position.set(0.55, 1.1, 0.05); s.add(st2);
      s.position.set(x, 0, z); s.traverse((o) => { o.castShadow = true; }); group.add(s);
    };
    stall(-6.2, farZ + 0.4, '#d8312e', '#f3ece0'); stall(5.4, farZ + 0.6, '#f2b630', '#d8312e');
    const crate = new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: 0.85 });
    for (const [x, z, s] of [[-2.2, farZ + 0.5, 0.8], [-1.4, farZ + 0.4, 0.6], [1.6, farZ + 0.5, 0.9], [9.6, farZ + 1.2, 0.8]] as const) { const c = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 2, 0.04), crate); c.position.set(x, s / 2, z); c.rotation.y = rand(-0.4, 0.4); c.castShadow = true; group.add(c); }
    for (const [x, z] of [[-9.6, farZ + 1.4], [9.2, farZ + 2.2], [-11.2, -1.5]] as const) { const sb = bambooBasket(0.5, 4); sb.position.set(x, 0, z); sb.traverse((o) => { o.castShadow = true; }); group.add(sb); }
    const wt = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.85 }); const metal = new THREE.MeshStandardMaterial({ color: 0x4d3b2f, roughness: 0.7, metalness: 0.3 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 3, 20), wood); tank.position.y = 4.2; wt.add(tank);
    const roofc = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.3, 20), metal); roofc.position.y = 6.35; wt.add(roofc);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 6), metal); leg.position.set(Math.cos(a) * 1.2, 1.4, Math.sin(a) * 1.2); wt.add(leg); }
    wt.position.set(11, 0, farZ - 2.4); wt.traverse((o) => { o.castShadow = true; }); group.add(wt);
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
    showcase: [{ x: -4.8, y: wallH + 2.6, z: wallZ }, { x: 4.8, y: wallH + 2.6, z: wallZ }],
    hit(i, speed) { const b = bumpers[i]; if (b) hitBumper(b, speed); },
    update(dt) { for (const b of bumpers) updateBumper(b, dt); },
  };
}
