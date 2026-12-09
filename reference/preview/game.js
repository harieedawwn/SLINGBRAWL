import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

window.__bnReady = true;
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const $ = (s) => document.querySelector(s);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; };
const rand = (a, b) => a + Math.random() * (b - a);

/* ------------------------------------------------------------------ tuning (all feel numbers live here) */
const CFG = {
  arena: { w: 13.4, d: 8.4 },
  heroR: 0.66, enemyR: 0.56,
  launchMax: 19.5, pullMax: 3.2, pullMin: 0.35,
  drag: { a: 2.6, b: 0.42 }, enemyDrag: { a: 7, b: 2.4 },
  vStop: 0.25, maxSpeed: 28,
  wallE: 0.84, tireBoost: 1.35, heroE: 0.96, heroEnemyE: 0.5,
  slowmo: { scale: 0.15, maxReal: 2.0 },
  hitstop: { enemy: 0.02, ally: 0.05, big: 0.1 },
  shake: { enemy: 1.5, ally: 3, big: 6, wall: 1 },
  charges: { max: 3, regen: 2.5 },
  shotMax: 4, shotMaxBounces: 15,
  chainBonus: (c) => (c >= 4 ? 1.0 : c === 3 ? 0.6 : c === 2 ? 0.3 : 0),
  enemyHP: 40, dmgPerSpeed: 2.5,
  notes: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51],
};
const H = 1 / 240;

/* ------------------------------------------------------------------ renderer */
const canvas = $('#c');
Boot.watchCanvas(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 160);
camera.layers.enable(1);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

/* ------------------------------------------------------------------ canvas textures */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true, rep) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function speckle(g, w, h, n, colors, rmin, rmax) {
  for (let i = 0; i < n; i++) { g.fillStyle = colors[(Math.random() * colors.length) | 0]; g.globalAlpha = rand(0.04, 0.16); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rand(rmin, rmax), 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}
function softDot(size = 128) {
  const [c, g] = cnv(size, size); const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size); return tex(c, false);
}
function starTex() {
  const [c, g] = cnv(128, 128); g.translate(64, 64); g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 58, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.fill(); return tex(c, false);
}
function splatTex() {
  const [c, g] = cnv(256, 256); g.fillStyle = '#fff'; g.translate(128, 128);
  g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = 62 + Math.sin(i * 2.7) * 12 + rand(-8, 8); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  for (let i = 0; i < 14; i++) { const a = rand(0, TAU), d = rand(70, 118), r = rand(5, 14); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, TAU); g.fill();
    g.lineWidth = r * 0.9; g.beginPath(); g.moveTo(Math.cos(a) * 55, Math.sin(a) * 55); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.strokeStyle = '#fff'; g.stroke(); }
  return tex(c, false);
}
function shadowTex() {
  const [c, g] = cnv(128, 128); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.5, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return tex(c, false);
}
const T = { dot: softDot(), star: starTex(), splat: splatTex(), shadow: shadowTex() };

/* concrete court floor with painted lines */
function floorTexture() {
  const PX = 96, W = 22, D = 15; // world size of the texture area
  const [c, g] = cnv(W * PX, D * PX);
  g.fillStyle = '#a49d90'; g.fillRect(0, 0, c.width, c.height);
  speckle(g, c.width, c.height, 2600, ['#8d877c', '#d6d0c4', '#7b766d', '#cfc8ba'], 1, 5);
  speckle(g, c.width, c.height, 30, ['#8a8478', '#9a9387'], 40, 120);
  // slab seams
  g.strokeStyle = 'rgba(70,64,56,.35)'; g.lineWidth = 3;
  for (let x = 0; x <= W; x += 3.5) { g.beginPath(); g.moveTo(x * PX + 30, 0); g.lineTo(x * PX + 30, c.height); g.stroke(); }
  for (let z = 0; z <= D; z += 3.5) { g.beginPath(); g.moveTo(0, z * PX + 40); g.lineTo(c.width, z * PX + 40); g.stroke(); }
  // cracks
  g.strokeStyle = 'rgba(55,50,44,.5)'; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) { let x = rand(0, c.width), y = rand(0, c.height); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rand(-60, 60); y += rand(-60, 60); g.lineTo(x, y); } g.stroke(); }
  const P = (x, z) => [(x + W / 2) * PX, (z + D / 2) * PX];
  const line = (pts, color, w) => { g.strokeStyle = color; g.lineWidth = w * PX; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); };
  const hw = CFG.arena.w / 2 - 0.45, hd = CFG.arena.d / 2 - 0.45;
  g.globalAlpha = 0.9;
  line([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]], '#e2b938', 0.12);
  line([[0, -hd], [0, hd]], '#e2b938', 0.1);
  let q = P(0, 0); g.strokeStyle = '#e2b938'; g.lineWidth = 0.1 * PX; g.beginPath(); g.arc(q[0], q[1], 1.6 * PX, 0, TAU); g.stroke();
  g.strokeStyle = '#4f86c6'; g.lineWidth = 0.09 * PX;
  for (const s of [-1, 1]) { q = P(s * hw, 0); g.beginPath(); g.arc(q[0], q[1], 2.9 * PX, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); g.stroke(); }
  for (const s of [-1, 1]) { q = P(s * (hw - 2.2), 0); g.beginPath(); g.arc(q[0], q[1], 0.9 * PX, 0, TAU); g.stroke(); }
  // wear the paint
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = 1;
  speckle(g, c.width, c.height, 900, ['#000'], 2, 9);
  g.globalCompositeOperation = 'source-over';
  // repaint base where we erased (keeps concrete, removes paint only): draw concrete under
  const base = document.createElement('canvas'); base.width = c.width; base.height = c.height; const bg = base.getContext('2d');
  bg.fillStyle = '#a49d90'; bg.fillRect(0, 0, c.width, c.height); speckle(bg, c.width, c.height, 1400, ['#8d877c', '#d6d0c4'], 1, 4); bg.drawImage(c, 0, 0);
  const t = tex(base); return { t, W, D };
}
function brickTexture(w = 512, h = 512, base = '#9a4a36', win = false) {
  const [c, g] = cnv(w, h); g.fillStyle = '#6e5a4e'; g.fillRect(0, 0, w, h);
  const bw = 32, bh = 14;
  for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) {
    const l = rand(-12, 12); g.fillStyle = shade(base, l); g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
  }
  speckle(g, w, h, 300, ['#000', '#fff'], 1, 3);
  if (win) {
    for (let y = 40; y < h - 60; y += 112) for (let x = 36; x < w - 60; x += 96) {
      g.fillStyle = '#d9cbb2'; g.fillRect(x - 5, y - 5, 54, 78); g.fillStyle = '#2f3d52'; g.fillRect(x, y, 44, 68);
      g.fillStyle = 'rgba(160,200,230,.35)'; g.fillRect(x + 3, y + 3, 16, 62); g.fillStyle = '#d9cbb2'; g.fillRect(x + 20, y, 4, 68); g.fillRect(x, y + 32, 44, 4);
    }
  }
  return c;
}
function shade(hex, l) { const n = parseInt(hex.slice(1), 16); const f = (v) => clamp(v + l, 0, 255) | 0; return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

/* ------------------------------------------------------------------ material helpers */
function addRim(mat, color = 0xfff1d6, strength = 0.3, power = 3.0) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: new THREE.Color(color) }; sh.uniforms.rimK = { value: new THREE.Vector2(strength, power) };
    sh.uniforms.flash = mat.userData.flash || { value: 0 };
    sh.fragmentShader = 'uniform vec3 rimColor; uniform vec2 rimK; uniform float flash;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), rimK.y);
       totalEmissiveRadiance += rimColor * rimF * rimK.x + vec3(flash);`);
  };
  mat.customProgramCacheKey = () => 'rim' + color + strength + power;
  return mat;
}
const vinyl = (color, o = {}) => addRim(new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.55, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff).multiplyScalar(0.25), ...o }), 0xfff1d6, 0.3);

/* ------------------------------------------------------------------ lights & sky */
const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x7d6a55, 0.62); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe9cc, 3.4);
sun.position.set(-7, 14, 9); sun.target.position.set(0, 0, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
scene.add(sun, sun.target);
const back = new THREE.DirectionalLight(0xbfd9ff, 0.9); back.position.set(6, 6, -12); scene.add(back);

{
  const [c, g] = cnv(16, 256); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#6fa9de'); gr.addColorStop(0.55, '#a9d0ef'); gr.addColorStop(0.85, '#f1e2c8'); gr.addColorStop(1, '#f3dcc0');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256); const t = tex(c); t.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = t;
  scene.fog = new THREE.Fog(0xe9dcc6, 34, 95);
}

/* ------------------------------------------------------------------ world dressing */
const world = new THREE.Group(); scene.add(world);
const AW = CFG.arena.w, AD = CFG.arena.d;
{
  const f = floorTexture();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(f.W, f.D), new THREE.MeshStandardMaterial({ map: f.t, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; world.add(floor);
  const [c2, g2] = cnv(256, 256); g2.fillStyle = '#9f998d'; g2.fillRect(0, 0, 256, 256); speckle(g2, 256, 256, 500, ['#7d776c', '#bdb6a9'], 1, 4);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshStandardMaterial({ map: tex(c2, true, [24, 18]), roughness: 0.95 }));
  roof.rotation.x = -Math.PI / 2; roof.position.y = -0.01; roof.receiveShadow = true; world.add(roof);
}
/* curbs: concrete blocks around the court */
{
  const [c, g] = cnv(256, 128); g.fillStyle = '#c9c3b6'; g.fillRect(0, 0, 256, 128); speckle(g, 256, 128, 900, ['#8f897e', '#e2dccf', '#a49e92'], 1, 3);
  const cm = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.9, color: 0xc9c3b8 });
  const block = (x, z, w, d, h) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.06), cm); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; world.add(m); };
  const T_ = 0.7, hb = 0.55, hf = 0.42;
  for (let x = -AW / 2 - T_ / 2; x < AW / 2 + T_ / 2 - 0.1; x += 2.4) { const w = Math.min(2.36, AW / 2 + T_ - x - T_ / 2); block(x + w / 2, -AD / 2 - T_ / 2, w, T_, hb); block(x + w / 2, AD / 2 + T_ / 2, w, T_, hf); }
  for (let z = -AD / 2; z < AD / 2 - 0.1; z += 2.5) { const d = Math.min(2.46, AD / 2 - z); block(-AW / 2 - T_ / 2, z + d / 2, T_, d, hb); block(AW / 2 + T_ / 2, z + d / 2, T_, d, hb); }
  // hazard stripes on side curbs (painted strip)
  const [hc, hg] = cnv(256, 32); hg.fillStyle = '#f0c12e'; hg.fillRect(0, 0, 256, 32); hg.fillStyle = '#26221d'; for (let i = -2; i < 12; i++) { hg.beginPath(); hg.moveTo(i * 28, 32); hg.lineTo(i * 28 + 14, 32); hg.lineTo(i * 28 + 30, 0); hg.lineTo(i * 28 + 16, 0); hg.fill(); }
  const hm = new THREE.MeshStandardMaterial({ map: tex(hc, true, [3, 1]), roughness: 0.7 });
  for (const s of [-1, 1]) { const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.14), hm); strip.rotation.x = -Math.PI / 2; strip.rotation.z = Math.PI / 2; strip.position.set(s * (AW / 2 + 0.35), hb + 0.006, 0); world.add(strip); }
}
/* back wall with graffiti, quarter pipe, fences, buildings */
const graffitiReady = (async () => {
  try { await Promise.race([document.fonts.load('800 120px "Baloo 2"', 'BẬT NẢY'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}
})();
{
  const wallT = tex(brickTexture(512, 512, '#a2543d'), true, [3, 1.4]);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 0.6), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.92 }));
  wall.position.set(0, 2.1, -AD / 2 - 4.2); wall.castShadow = wall.receiveShadow = true; world.add(wall);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.22, 0.8), new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 0.9 })); cap.position.set(0, 4.3, wall.position.z); world.add(cap);
  // graffiti
  const gm = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  const gplane = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.6), gm); gplane.position.set(0, 2.45, wall.position.z + 0.31); world.add(gplane);
  graffitiReady.then(() => {
    const [c, g] = cnv(1400, 440); g.translate(700, 230); g.rotate(-0.04);
    g.font = '800 250px "Baloo 2", "Be Vietnam Pro", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    // splashes
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#2ec5c4', '#ffc53a', '#ff6b9a', '#8f5bff'][i % 4]; g.globalAlpha = 0.85; g.beginPath(); g.arc(rand(-640, 640), rand(-170, 170), rand(6, 26), 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.lineJoin = 'round';
    g.lineWidth = 46; g.strokeStyle = '#1d1430'; g.strokeText('BẬT NẢY', 0, 18);
    g.lineWidth = 22; g.strokeStyle = '#fff6e6'; g.strokeText('BẬT NẢY', 0, 18);
    const gr = g.createLinearGradient(-520, 0, 520, 0); gr.addColorStop(0, '#ffc53a'); gr.addColorStop(0.35, '#ff8a2a'); gr.addColorStop(0.65, '#ff6b9a'); gr.addColorStop(1, '#2ec5c4');
    g.fillStyle = gr; g.fillText('BẬT NẢY', 0, 18);
    // drips
    g.fillStyle = '#ff6b9a'; for (let i = 0; i < 9; i++) { const x = rand(-460, 460), l = rand(30, 110); g.fillRect(x, 95, 9, l); g.beginPath(); g.arc(x + 4.5, 95 + l, 7, 0, TAU); g.fill(); }
    gm.map = tex(c); gm.needsUpdate = true;
  });
  // chain-link fence
  const [fc, fg] = cnv(128, 128); fg.strokeStyle = '#8b9097'; fg.lineWidth = 5; fg.beginPath(); fg.moveTo(0, 64); fg.lineTo(64, 0); fg.lineTo(128, 64); fg.lineTo(64, 128); fg.closePath(); fg.stroke();
  const fm = new THREE.MeshStandardMaterial({ map: tex(fc, true, [1, 1]), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.5 });
  const post = new THREE.MeshStandardMaterial({ color: 0x8f959c, metalness: 0.6, roughness: 0.4 });
  const fence = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), m = fm.clone(); m.map = fm.map.clone(); m.map.repeat.set(len / 0.5, 3.2); m.map.needsUpdate = true;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), m); p.position.set((x1 + x2) / 2, 0.8 + 0.1, (z1 + z2) / 2); p.rotation.y = -Math.atan2(z2 - z1, x2 - x1); p.layers.set(1); world.add(p);
    for (let i = 0; i <= Math.ceil(len / 2.5); i++) { const t = i / Math.ceil(len / 2.5); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8), post); c.position.set(lerp(x1, x2, t), 0.9, lerp(z1, z2, t)); c.castShadow = true; world.add(c); }
  };
  fence(-7, -AD / 2 - 4.2, -12.5, -AD / 2 - 4.2); fence(7, -AD / 2 - 4.2, 12.5, -AD / 2 - 4.2);
  fence(-12.5, -AD / 2 - 4.2, -12.5, AD / 2 + 2); fence(12.5, -AD / 2 - 4.2, 12.5, AD / 2 + 2);
  // buildings
  const brickA = brickTexture(512, 512, '#a5533f', true), brickB = brickTexture(512, 512, '#c7a27c', true), brickC = brickTexture(512, 512, '#8c4535', true);
  const bmats = [brickA, brickB, brickC].map((c) => (w, h) => new THREE.MeshStandardMaterial({ map: tex(c, true, [w / 6, h / 6]), roughness: 0.95 }));
  const bld = (x, z, w, d, h, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bmats[k](w, h)); m.position.set(x, h / 2 - 3, z); world.add(m);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4), new THREE.MeshStandardMaterial({ color: 0xcdbfa8, roughness: 0.9 })); top.position.set(x, h - 3 + 0.17, z); world.add(top);
    return h - 3;
  };
  bld(-17, -20, 9, 6, 15, 0); bld(-7.5, -23, 8, 6, 19, 1); bld(1.5, -22, 9, 6, 13, 2); bld(11, -21, 8, 7, 17, 0); bld(20, -18, 8, 6, 12, 1);
  bld(-24, -8, 7, 10, 10, 2); bld(24, -6, 7, 10, 11, 0); bld(-23, 4, 6, 8, 8, 1); bld(23, 6, 6, 8, 9, 2);
  // water tower
  const wt = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.85 }); const metal = new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.7, metalness: 0.3 });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 3, 20), wood); tank.position.y = 4.2; wt.add(tank);
  const roofc = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.3, 20), metal); roofc.position.y = 6.35; wt.add(roofc);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.6; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 6), metal); leg.position.set(Math.cos(a) * 1.2, 1.4, Math.sin(a) * 1.2); wt.add(leg); }
  wt.position.set(9.5, 0, -AD / 2 - 6.5); wt.traverse((o) => { o.castShadow = true; }); world.add(wt);
  // traffic cones
  const coneM = new THREE.MeshStandardMaterial({ color: 0xff6a1f, roughness: 0.6 }); const whiteM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  for (const [x, z] of [[-10.2, -6.4], [10.4, -6.8], [-10.6, 3.5]]) {
    const c = new THREE.Group(); const k = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 16), coneM); k.position.y = 0.5; c.add(k);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.7), coneM); b.position.y = 0.03; c.add(b);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.235, 0.14, 16), whiteM); r.position.y = 0.55; c.add(r);
    c.position.set(x, 0, z); c.traverse((o) => { o.castShadow = true; }); world.add(c);
  }
}

/* tires (bumpers) */
const tires = [];
{
  const [c, g] = cnv(256, 64); g.fillStyle = '#e9b524'; g.fillRect(0, 0, 256, 64); g.fillStyle = 'rgba(120,80,0,.35)'; for (let x = 0; x < 256; x += 16) { g.fillRect(x, 0, 6, 64); }
  const tm = new THREE.MeshStandardMaterial({ map: tex(c, true, [6, 1]), roughness: 0.75, color: 0xfff2c8 });
  const inner = new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 0.9 });
  const hx = AW / 2 - 0.85, hz = AD / 2 - 0.85;
  for (const [x, z] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
    const grp = new THREE.Group(); const wob = new THREE.Group(); grp.add(wob);
    for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.24, 14, 28), tm); t.rotation.x = Math.PI / 2; t.position.y = 0.24 + i * 0.44; t.rotation.z = i * 0.4; t.castShadow = t.receiveShadow = true; wob.add(t); }
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), inner); hole.position.y = 0.66; wob.add(hole);
    grp.position.set(x, 0, z); world.add(grp);
    tires.push({ x, z, r: 0.72, view: wob, s: 1, sv: 0 });
  }
}

/* ------------------------------------------------------------------ jelly deformation rig (shared by heroes and enemies) */
class Jelly {
  constructor(parent) {
    this.pA = new THREE.Group(); this.uA = new THREE.Group(); this.pB = new THREE.Group(); this.uB = new THREE.Group(); this.vert = new THREE.Group(); this.yaw = new THREE.Group(); this.tilt = new THREE.Group();
    parent.add(this.pA); this.pA.add(this.uA); this.uA.add(this.pB); this.pB.add(this.uB); this.uB.add(this.vert); this.vert.add(this.yaw); this.yaw.add(this.tilt);
    this.st = { a: 1, v: 0, ang: 0 }; this.im = { a: 1, v: 0, ang: 0 }; this.vq = { a: 1, v: 0 };
    this.stTarget = 1; this.vqTarget = 1;
  }
  impact(nx, nz, amount) { this.im.ang = Math.atan2(-nz, nx); this.im.v -= amount; }
  pulse(amount) { this.vq.v += amount; }
  spring(s, target, k, c, dt) { s.v += ((target - s.a) * k - s.v * c) * dt; s.a += s.v * dt; s.a = clamp(s.a, 0.45, 1.8); }
  update(dt, axisAng) {
    if (dt <= 0) return;
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let i = 0; i < n; i++) { this.spring(this.st, this.stTarget, 260, 15, h); this.spring(this.im, 1, 330, 11, h); this.spring(this.vq, this.vqTarget, 300, 12, h); }
    if (axisAng !== undefined) this.st.ang = axisAng;
    const set = (p, u, s) => { p.rotation.y = s.ang; u.rotation.y = -s.ang; const k = 1 / Math.sqrt(s.a); p.scale.set(s.a, k, k); };
    set(this.pA, this.uA, this.st); set(this.pB, this.uB, this.im);
    const k = 1 / Math.sqrt(this.vq.a); this.vert.scale.set(k, this.vq.a, k);
  }
}

/* ------------------------------------------------------------------ Capy model (procedural) */
const FACE = { w: 0.98, h: 0.66, cy: 0.56, cellW: 600, cellH: Math.round(600 * 0.64 / 0.98), cols: 3, rows: 2 };
const EXPR = { idle: 0, blink: 1, aim: 2, fly: 3, hit: 4, happy: 5 };
function drawCapyFaces() {
  const [c, g] = cnv(FACE.cellW * FACE.cols, FACE.cellH * FACE.rows);
  const s = FACE.cellW / FACE.w;
  const cells = ['idle', 'blink', 'aim', 'fly', 'hit', 'happy'];
  cells.forEach((name, i) => {
    const ox = (i % 3) * FACE.cellW, oy = Math.floor(i / 3) * FACE.cellH;
    g.save(); g.beginPath(); g.rect(ox + 2, oy + 2, FACE.cellW - 4, FACE.cellH - 4); g.clip();
    const P = (x, y) => [ox + (x / FACE.w + 0.5) * FACE.cellW, oy + (0.5 - (y - FACE.cy) / FACE.h) * FACE.cellH];
    const dark = '#1d130e', brown = '#4b2f22';
    const blush = (a = 0.42) => { for (const sx of [-1, 1]) { const [x, y] = P(sx * 0.345, 0.55); g.fillStyle = `rgba(255,120,120,${a})`; g.beginPath(); g.ellipse(x, y, 0.062 * s, 0.034 * s, 0, 0, TAU); g.fill(); } };
    const nose = () => {
      const [x, y] = P(0, 0.578); g.fillStyle = brown; g.beginPath(); g.roundRect(x - 0.075 * s, y - 0.028 * s, 0.15 * s, 0.056 * s, 0.026 * s); g.fill();
      g.fillStyle = '#1e120c'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(x + sx * 0.04 * s, y + 0.004 * s, 0.018 * s, 0.01 * s, sx * 0.4, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - 0.03 * s, y - 0.017 * s, 0.025 * s, 0.006 * s, 0, 0, TAU); g.fill();
    };
    const stroke = (w) => { g.strokeStyle = dark; g.lineWidth = w * s; g.lineCap = 'round'; g.lineJoin = 'round'; };
    const eyes = (ry = 1, look = [0, 0]) => {
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * 0.255, 0.675); g.fillStyle = dark; g.beginPath(); g.ellipse(x + look[0] * s, y + look[1] * s, 0.044 * s, 0.048 * s * ry, 0, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + look[0] * s + 0.014 * s, y + look[1] * s - 0.017 * s * ry, 0.014 * s, 0, TAU); g.fill();
        g.beginPath(); g.arc(x + look[0] * s - 0.015 * s, y + look[1] * s + 0.017 * s * ry, 0.008 * s, 0, TAU); g.fill();
      }
    };
    const mouthW = () => { stroke(0.014); const [x, y] = P(0, 0.51); g.beginPath(); g.moveTo(x, y - 0.012 * s); g.lineTo(x, y + 0.012 * s); g.moveTo(x - 0.05 * s, y + 0.004 * s); g.quadraticCurveTo(x - 0.025 * s, y + 0.032 * s, x, y + 0.012 * s); g.quadraticCurveTo(x + 0.025 * s, y + 0.032 * s, x + 0.05 * s, y + 0.004 * s); g.stroke(); };
    if (name === 'idle') { blush(); eyes(); nose(); mouthW(); }
    if (name === 'blink') { blush(); stroke(0.016); for (const sx of [-1, 1]) { const [x, y] = P(sx * 0.255, 0.668); g.beginPath(); g.arc(x, y - 0.02 * s, 0.045 * s, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); } nose(); mouthW(); }
    if (name === 'aim') {
      blush(0.55);
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * 0.25, 0.66); g.save(); g.beginPath(); g.moveTo(x - 0.09 * s, y - (sx < 0 ? 0.045 : 0.005) * s); g.lineTo(x + 0.09 * s, y - (sx < 0 ? 0.005 : 0.045) * s); g.lineTo(x + 0.09 * s, y + 0.08 * s); g.lineTo(x - 0.09 * s, y + 0.08 * s); g.closePath(); g.clip();
        g.fillStyle = dark; g.beginPath(); g.ellipse(x, y, 0.046 * s, 0.045 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 0.015 * s, y + 0.005 * s, 0.013 * s, 0, TAU); g.fill(); g.restore();
        stroke(0.026); const [bx, by] = P(sx * 0.25, 0.735); g.beginPath(); g.moveTo(bx - sx * 0.075 * s, by - 0.02 * s); g.lineTo(bx + sx * 0.06 * s, by + 0.022 * s); g.stroke();
      }
      nose();
      const [x, y] = P(0, 0.5); g.fillStyle = '#fff'; stroke(0.012); g.beginPath(); g.roundRect(x - 0.065 * s, y - 0.02 * s, 0.13 * s, 0.042 * s, 0.014 * s); g.fill(); g.stroke();
      g.beginPath(); for (let k = -1; k <= 1; k++) { g.moveTo(x + k * 0.03 * s, y - 0.02 * s); g.lineTo(x + k * 0.03 * s, y + 0.022 * s); } g.moveTo(x - 0.065 * s, y); g.lineTo(x + 0.065 * s, y); g.lineWidth = 0.007 * s; g.stroke();
    }
    if (name === 'fly') {
      blush(0.35); eyes(0.72, [0, 0.004]);
      stroke(0.02); for (const sx of [-1, 1]) { const [bx, by] = P(sx * 0.255, 0.74); g.beginPath(); g.moveTo(bx - sx * 0.06 * s, by - 0.006 * s); g.lineTo(bx + sx * 0.05 * s, by + 0.012 * s); g.stroke(); }
      nose(); stroke(0.014); const [x, y] = P(0, 0.507); g.beginPath(); g.moveTo(x - 0.035 * s, y); g.lineTo(x + 0.035 * s, y + 0.004 * s); g.stroke();
    }
    if (name === 'hit') {
      blush(0.6); stroke(0.013);
      for (const sx of [-1, 1]) { const [x, y] = P(sx * 0.255, 0.675); g.beginPath(); for (let t = 0; t < 2.6 * TAU; t += 0.15) { const r = 0.004 * s + t * 0.0042 * s; g.lineTo(x + Math.cos(t * sx) * r, y + Math.sin(t * sx) * r); } g.stroke(); }
      nose();
      const [x, y] = P(0, 0.49); g.fillStyle = '#5a2620'; g.beginPath(); g.moveTo(x - 0.06 * s, y); for (let k = 0; k <= 6; k++) g.lineTo(x - 0.06 * s + k * 0.02 * s, y - (k % 2 ? 0.014 : 0) * s); g.quadraticCurveTo(x, y + 0.075 * s, x - 0.06 * s, y); g.fill();
      g.fillStyle = '#ff8a95'; g.beginPath(); g.ellipse(x, y + 0.03 * s, 0.026 * s, 0.014 * s, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(140,200,255,.85)'; const [sx2, sy2] = P(0.39, 0.74); g.beginPath(); g.moveTo(sx2, sy2 - 0.04 * s); g.quadraticCurveTo(sx2 + 0.03 * s, sy2, sx2, sy2 + 0.015 * s); g.quadraticCurveTo(sx2 - 0.03 * s, sy2, sx2, sy2 - 0.04 * s); g.fill();
    }
    if (name === 'happy') {
      blush(0.6); stroke(0.02); for (const sx of [-1, 1]) { const [x, y] = P(sx * 0.255, 0.66); g.beginPath(); g.arc(x, y + 0.02 * s, 0.045 * s, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
      nose(); const [x, y] = P(0, 0.5); g.fillStyle = '#5a2620'; g.beginPath(); g.moveTo(x - 0.055 * s, y - 0.012 * s); g.lineTo(x + 0.055 * s, y - 0.012 * s); g.quadraticCurveTo(x, y + 0.07 * s, x - 0.055 * s, y - 0.012 * s); g.fill();
      g.fillStyle = '#ff8a95'; g.beginPath(); g.ellipse(x, y + 0.02 * s, 0.024 * s, 0.012 * s, 0, 0, TAU); g.fill();
    }
    g.restore();
  });
  return c;
}
const capyFaceCanvas = drawCapyFaces();

function capyBodyGeometry() {
  const g = new THREE.SphereGeometry(1, 72, 52);
  const p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.09 * -y; x *= k; z *= k * 1.05;
    if (y < -0.55) y = -0.55 + (y + 0.55) * 0.35;
    z += 0.05 * Math.max(0, y) * Math.max(0, z); // slight forehead lean
    x *= 0.6; y = y * 0.62 + 0.44; z *= 0.57;
    p.setXYZ(i, x, y, z);
    const shadeK = 0.93 + 0.07 * clamp(1 - (y - 0.1) / 1.0, 0, 1) + 0.05 * clamp(z / 0.6, 0, 1);
    col.push(shadeK, shadeK, shadeK);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
function muzzleGeometry() {
  const g = new THREE.SphereGeometry(1, 48, 32); g.scale(0.29, 0.16, 0.2); g.translate(0, 0.47, 0.455);
  const col = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
function beanieGeometry() {
  const pts = [[0.405, 0.8], [0.455, 0.805], [0.49, 0.84], [0.5, 0.9], [0.494, 0.96], [0.47, 0.995], [0.44, 1.005], [0.452, 1.03], [0.44, 1.1], [0.405, 1.16], [0.335, 1.22], [0.24, 1.26], [0.12, 1.28], [0.0, 1.285]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 96); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const r = Math.hypot(x, z);
    let k = 1;
    if (y < 1.0) k += 0.03 * Math.pow(Math.abs(Math.sin(a * 16)), 0.6);
    else k += 0.012 * Math.sin(a * 26) * clamp((1.25 - y) / 0.25, 0, 1);
    p.setX(i, r ? x * k : 0); p.setZ(i, r ? z * k : 0);
  }
  g.computeVertexNormals(); return g;
}
const CAPY_GEO = { body: mergeGeometries([capyBodyGeometry(), muzzleGeometry()], true), beanie: beanieGeometry(), nub: new THREE.SphereGeometry(1, 20, 14) };

function makeCapy(hatColor) {
  const root = new THREE.Group(); const rig = new Jelly(root);
  const bodyMat = vinyl(0xd09a62, { vertexColors: true, roughness: 0.6 }); bodyMat.userData.flash = { value: 0 };
  const muzMat = vinyl(0xa9764a, { roughness: 0.62 });
  const body = new THREE.Mesh(CAPY_GEO.body, [bodyMat, muzMat]); body.castShadow = true; rig.tilt.add(body);
  // face decal
  body.updateMatrixWorld(true);
  const dg = new DecalGeometry(body, new THREE.Vector3(0, FACE.cy, 1.0), new THREE.Euler(0, 0, 0), new THREE.Vector3(FACE.w, FACE.h, 1.2));
  const faceTex = tex(capyFaceCanvas); faceTex.repeat.set(1 / FACE.cols, 1 / FACE.rows);
  const faceMat = new THREE.MeshPhysicalMaterial({ map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.35, clearcoat: 0.6 });
  const face = new THREE.Mesh(dg, faceMat); rig.tilt.add(face);
  // ears, arms, feet
  const darkMat = vinyl(0x8f5f3b, { roughness: 0.7 }); const armMat = vinyl(0xc48f58, { roughness: 0.6 });
  const nub = (x, y, z, sx, sy, sz, m = darkMat, rx = 0, rz = 0) => { const n = new THREE.Mesh(CAPY_GEO.nub, m); n.position.set(x, y, z); n.scale.set(sx, sy, sz); n.rotation.set(rx, 0, rz); n.castShadow = true; rig.tilt.add(n); return n; };
  for (const s of [-1, 1]) {
    nub(s * 0.405, 0.8, 0.02, 0.06, 0.085, 0.055, darkMat, 0, s * 0.5);
    nub(s * 0.33, 0.27, 0.41, 0.085, 0.11, 0.08, armMat, 0.3, -s * 0.3);
    nub(s * 0.2, 0.045, 0.37, 0.12, 0.06, 0.13); nub(s * 0.27, 0.05, -0.3, 0.13, 0.065, 0.14);
  }
  // beanie
  const hatMat = new THREE.MeshPhysicalMaterial({ color: hatColor, roughness: 0.92, sheen: 0.7, sheenRoughness: 0.6, sheenColor: new THREE.Color(hatColor).lerp(new THREE.Color(0xffffff), 0.25) });
  addRim(hatMat, 0xfff1d6, 0.35);
  const hat = new THREE.Mesh(CAPY_GEO.beanie, hatMat); hat.castShadow = true;
  const hatG = new THREE.Group(); hatG.add(hat); hatG.rotation.set(-0.1, 0, 0.07); hatG.position.set(0.0, 0.0, -0.02); rig.tilt.add(hatG);
  const knob = new THREE.Mesh(CAPY_GEO.nub, hatMat); knob.scale.set(0.07, 0.055, 0.07); knob.position.set(0, 1.29, 0); hat.add(knob);
  // ground contact shadow
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), new THREE.MeshBasicMaterial({ map: T.shadow, transparent: true, depthWrite: false, opacity: 0.6 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; blob.layers.set(1); root.add(blob);
  root.scale.setScalar(1.0);
  return { root, rig, faceTex, bodyMat, blob, setExpr(i) { faceTex.offset.set((i % 3) / 3, 1 - (Math.floor(i / 3) + 1) / 2); } };
}

/* ------------------------------------------------------------------ enemy: Bình Sơn (spray-can jelly) */
function drawCanFaces() {
  const W = 512, Hh = 350; const [c, g] = cnv(W * 2, Hh);
  for (let i = 0; i < 2; i++) {
    const ox = i * W; g.save(); g.translate(ox + W / 2, Hh / 2);
    const eye = (x, y, r, pr, px, py) => { g.fillStyle = '#fff'; g.strokeStyle = '#1d1430'; g.lineWidth = 10; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#1d1430'; g.beginPath(); g.arc(x + px, y + py, pr, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px + pr * 0.35, y + py - pr * 0.35, pr * 0.3, 0, TAU); g.fill(); };
    if (i === 0) {
      eye(-92, -40, 56, 26, 10, 8); eye(92, -40, 56, 26, -10, 8);
      g.strokeStyle = '#1d1430'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(-160, -120); g.lineTo(-40, -82); g.moveTo(160, -120); g.lineTo(40, -82); g.stroke();
      g.fillStyle = '#3a1630'; g.beginPath(); g.moveTo(-80, 70); g.quadraticCurveTo(0, 30, 80, 70); g.quadraticCurveTo(0, 150, -80, 70); g.fill();
      g.fillStyle = '#fff'; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 26 - 12, 58 + Math.abs(k) * 4); g.lineTo(k * 26 + 12, 58 + Math.abs(k) * 4); g.lineTo(k * 26, 82); g.fill(); }
    } else {
      eye(-92, -46, 64, 14, 0, 0); eye(92, -46, 64, 14, 0, 0);
      g.strokeStyle = '#1d1430'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(-150, -140); g.lineTo(-50, -150); g.moveTo(150, -140); g.lineTo(50, -150); g.stroke();
      g.fillStyle = '#3a1630'; g.beginPath(); g.ellipse(0, 78, 42, 52, 0, 0, TAU); g.fill();
    }
    g.restore();
  }
  return c;
}
const canFaceCanvas = drawCanFaces();
const CAN_GEO = { box: new RoundedBoxGeometry(0.96, 0.88, 0.96, 5, 0.22), cap: new THREE.CylinderGeometry(0.27, 0.29, 0.22, 28), top: new THREE.SphereGeometry(0.27, 28, 12, 0, TAU, 0, Math.PI / 2), nozzle: new THREE.CylinderGeometry(0.075, 0.085, 0.12, 16), puddle: new THREE.CylinderGeometry(0.6, 0.64, 0.05, 36), drip: new THREE.CapsuleGeometry(0.055, 0.14, 4, 10) };
const CAN_COLORS = [0x37cfc6, 0x9a5be0, 0xf4c431, 0x6fd04f];
function makeCan(color) {
  const root = new THREE.Group(); const rig = new Jelly(root);
  const m = addRim(new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3 }), 0xffffff, 0.45, 2.2); m.userData.flash = { value: 0 };
  const box = new THREE.Mesh(CAN_GEO.box, m); box.position.y = 0.47; box.castShadow = true; rig.tilt.add(box);
  const pud = new THREE.Mesh(CAN_GEO.puddle, m); pud.position.y = 0.025; pud.receiveShadow = true; rig.tilt.add(pud);
  for (const [x, z, l] of [[0.47, 0.2, 1], [-0.3, 0.47, 0.8], [0.15, 0.47, 1.2]]) { const d = new THREE.Mesh(CAN_GEO.drip, m); d.position.set(x, 0.3, z); d.scale.set(1, l, 1); rig.tilt.add(d); }
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9cdd3, metalness: 0.85, roughness: 0.32 });
  const cap = new THREE.Mesh(CAN_GEO.cap, metal); cap.position.y = 1.01; cap.castShadow = true; rig.tilt.add(cap);
  const top = new THREE.Mesh(CAN_GEO.top, metal); top.position.y = 1.11; top.scale.y = 0.55; rig.tilt.add(top);
  const noz = new THREE.Mesh(CAN_GEO.nozzle, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); noz.position.y = 1.28; rig.tilt.add(noz);
  const ft = tex(canFaceCanvas); ft.repeat.set(0.5, 1);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.45), new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0, 0.5, 0.482); rig.tilt.add(face);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: T.shadow, transparent: true, depthWrite: false, opacity: 0.5 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.011; blob.layers.set(1); root.add(blob);
  return { root, rig, mat: m, setExpr(i) { ft.offset.x = i * 0.5; } };
}

/* ------------------------------------------------------------------ FX: particles, rings, splats, trails */
class Particles {
  constructor(texture, n, blending) {
    this.n = n; this.list = [];
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending, toneMapped: false }), n);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.mesh.geometry.setAttribute('iAlpha', this.alpha);
    this.mesh.material.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float iAlpha; varying float vIA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vIA = iAlpha;'); sh.fragmentShader = 'varying float vIA;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a *= vIA;'); };
    this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.count = 0; scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.c = new THREE.Color();
  }
  emit(o) { if (this.list.length >= this.n) this.list.shift(); this.list.push({ g: 0, drag: 1.5, size1: 0, spin: 0, ...o, t: 0 }); }
  update(dt) {
    const q = camera.quaternion; let k = 0;
    for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; p.t += dt; if (p.t >= p.life) { this.list.splice(i, 1); continue; }
      p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy *= p.g ? 1 : d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; } }
    for (const p of this.list) {
      const u = p.t / p.life, sz = lerp(p.size, p.size1, u);
      this.m.compose(this.v.set(p.x, p.y, p.z), q, this.s.set(sz, sz, sz)); this.mesh.setMatrixAt(k, this.m);
      this.c.set(p.color); this.mesh.setColorAt(k, this.c); this.alpha.setX(k, p.fade === false ? (u > 0.75 ? (1 - u) * 4 : 1) : 1 - u * u); k++;
    }
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; this.alpha.needsUpdate = true;
  }
}
const fxAdd = new Particles(T.dot, 500, THREE.AdditiveBlending);
const fxNorm = new Particles(T.dot, 400, THREE.NormalBlending);
const fxStar = new Particles(T.star, 80, THREE.NormalBlending);

const rings = [];
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.layers.set(1); scene.add(m); rings.push({ m, t: 1, life: 1 }); }
function ring(x, z, color, size = 2.2, life = 0.35) { const r = rings.find((r) => r.t >= r.life) || rings[0]; r.t = 0; r.life = life; r.size = size; r.m.material.color.set(color); r.m.position.set(x, 0.05, z); r.m.visible = true; }
const splats = [];
for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: T.splat, transparent: true, depthWrite: false, roughness: 0.25, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -Math.PI / 2; m.visible = false; m.layers.set(1); scene.add(m); splats.push({ m, t: 99 }); }
function splat(x, z, color, size = 1.8) { const s = splats.reduce((a, b) => (b.t > a.t ? b : a)); s.t = 0; s.m.material.color.set(color); s.m.material.opacity = 0.92; s.m.position.set(x, 0.015, z); s.m.rotation.z = rand(0, TAU); s.m.scale.setScalar(size); s.m.visible = true; }

class Trail {
  constructor(color) {
    this.N = 28; this.pts = []; this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.N * 2 * 3); this.a = new Float32Array(this.N * 2);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.a, 1));
    const idx = []; for (let i = 0; i < this.N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { color: { value: new THREE.Color(color) } },
      vertexShader: 'attribute float alpha; varying float vA; void main(){ vA=alpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 color; varying float vA; void main(){ gl_FragColor=vec4(color*vA*1.6, vA); }' }));
    this.mesh.frustumCulled = false; this.mesh.layers.set(1); scene.add(this.mesh);
  }
  update(x, z, speed, dt) {
    if (speed > 4.5) this.pts.unshift({ x, z, life: 1 }); else if (this.pts.length) this.pts.unshift({ ...this.pts[0], life: 0 });
    if (this.pts.length > this.N) this.pts.length = this.N;
    for (const p of this.pts) p.life -= dt * 2.2;
    for (let i = 0; i < this.N; i++) {
      const p = this.pts[Math.min(i, this.pts.length - 1)] || { x, z, life: 0 }; const q = this.pts[Math.min(i + 1, this.pts.length - 1)] || p;
      let dx = p.x - q.x, dz = p.z - q.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const w = 0.42 * (1 - i / this.N), y = 0.45;
      this.pos.set([p.x - dz * w, y, p.z + dx * w, p.x + dz * w, y, p.z - dx * w], i * 6);
      const al = clamp(p.life, 0, 1) * (1 - i / this.N) * 0.85; this.a[i * 2] = this.a[i * 2 + 1] = i < this.pts.length ? al : 0;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.alpha.needsUpdate = true;
  }
}

/* floating text & chain burst (DOM) */
const fxLayer = $('#fx'); const tmpV = new THREE.Vector3();
function toScreen(x, y, z) { tmpV.set(x, y, z).project(camera); return [(tmpV.x * 0.5 + 0.5) * view.w, (-tmpV.y * 0.5 + 0.5) * view.h]; }
function floatText(x, y, z, text, cls = 'ft--dmg') {
  const [sx, sy] = toScreen(x, y, z); const el = document.createElement('div'); el.className = 'ft ' + cls; el.textContent = text;
  el.style.left = sx + 'px'; el.style.top = sy + 'px'; fxLayer.appendChild(el); setTimeout(() => el.remove(), 850);
  while (fxLayer.childElementCount > 14) fxLayer.firstChild.remove();
}
const chainEl = $('#chain'), chainTxt = $('#chain-txt'), chainSub = $('#chain-sub'); let chainHideT = 0;
function showChain(n) {
  chainTxt.textContent = `Chuỗi x${n}!`; chainSub.textContent = n >= 4 ? 'Tăng tốc cực đại!' : '';
  chainEl.className = 'chain'; void chainEl.offsetWidth; chainEl.className = 'chain show' + (n >= 4 ? ' l4' : n >= 3 ? ' l3' : ''); chainHideT = 1.4;
}

/* ------------------------------------------------------------------ audio (procedural, 0 MB) */
const Sfx = (() => {
  let ctx = null, master, lp, noise, on = Boot.store.get('bn.sound', true), aimOsc = null, aimGain = null, aimF = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; master = ctx.createGain(); master.gain.value = on ? 0.75 : 0;
    master.connect(lp); lp.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const ok = () => ctx && ctx.state === 'running';
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function osc(type, f0, f1, dur, vol, a = 0.004, delay = 0) {
    if (!ok()) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.9); env(g, t, a, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function nz(type, f0, f1, q, dur, vol, a = 0.004) {
    if (!ok()) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, a, vol, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  return {
    init, get on() { return on; },
    toggle() { on = !on; Boot.store.set('bn.sound', on); if (master) master.gain.setTargetAtTime(on ? 0.75 : 0, ctx.currentTime, 0.02); return on; },
    suspend() { if (ctx) ctx.suspend(); }, resume() { if (ctx && on) ctx.resume(); },
    slow(k) { const z = k < 0.6; if (this._z === z) return; this._z = z; if (lp) lp.frequency.setTargetAtTime(k < 0.6 ? 1100 : 18000, ctx.currentTime, 0.06); },
    aimStart() { if (!ok() || aimOsc) return; aimOsc = ctx.createOscillator(); aimOsc.type = 'sawtooth'; aimF = ctx.createBiquadFilter(); aimF.type = 'lowpass'; aimF.frequency.value = 300; aimGain = ctx.createGain(); aimGain.gain.value = 0.0001;
      aimOsc.frequency.value = 55; aimOsc.connect(aimF); aimF.connect(aimGain); aimGain.connect(master); aimOsc.start(); },
    aim(p) { if (!aimOsc) return; const t = ctx.currentTime; aimOsc.frequency.setTargetAtTime(55 + p * 85, t, 0.04); aimF.frequency.setTargetAtTime(260 + p * 900, t, 0.04); aimGain.gain.setTargetAtTime(0.012 + p * 0.05, t, 0.04); },
    aimEnd() { if (!aimOsc) return; const o = aimOsc, g = aimGain; g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02); o.stop(ctx.currentTime + 0.1); aimOsc = null; },
    launch(p) { nz('bandpass', 380, 2600, 1.2, 0.16, 0.5 * (0.4 + p)); osc('sine', 150, 55, 0.14, 0.35 * p); },
    wall(v) { const k = clamp(v / 18, 0.1, 1); osc('sine', 190, 62, 0.13, 0.55 * k); nz('lowpass', 900, 300, 0.7, 0.06, 0.18 * k); },
    tire(v) { const k = clamp(v / 18, 0.2, 1); osc('triangle', 120, 330, 0.2, 0.32 * k, 0.003); osc('sine', 240, 90, 0.16, 0.2 * k, 0.003, 0.02); },
    bump(n) { const f = CFG.notes[clamp(n - 2, 0, CFG.notes.length - 1)]; osc('sine', f, f, 0.55, 0.32, 0.003); osc('sine', f * 2.005, f * 2.005, 0.3, 0.11, 0.003); osc('triangle', f / 2, f / 2, 0.22, 0.14, 0.003); },
    hit(v) { const k = clamp(v / 16, 0.25, 1); nz('bandpass', 1400, 500, 1.5, 0.09, 0.42 * k); osc('square', 230, 110, 0.09, 0.08 * k); osc('sine', 160, 70, 0.12, 0.35 * k); },
    pop() { osc('sine', 520, 1500, 0.08, 0.28); nz('lowpass', 2400, 400, 0.8, 0.25, 0.3); },
    bonk() { osc('sine', 980, 760, 0.08, 0.16); osc('sine', 1460, 1200, 0.07, 0.09, 0.003, 0.03); },
    tick() { osc('sine', 1320, 1320, 0.06, 0.08); },
  };
})();

/* ------------------------------------------------------------------ simulation state */
let bodies = [], shots = new Set(), shotSeq = 0;
const state = { charges: CFG.charges.max, regen: 0, timeScale: 1, hitStop: 0, shake: 0, aimReal: 0, best: 1, kills: 0, shotsFired: 0, selected: null, started: false, portrait: false };
const pairCd = new Map();
const trailColors = [0xffa93a, 0x3fd6d2, 0xff7aa8];
const HERO_SPAWN = [[-4.4, 1.2], [-2.1, -1.4], [-0.9, 2.1]];
const ENEMY_SPAWN = [[2.6, -1.8], [4.1, 0.8], [2.0, 2.0], [4.8, -2.4]];
const HAT_COLORS = [0xf2b630, 0x2fb7b0, 0xe8584f];
const heroViews = HAT_COLORS.map((c, i) => { const v = makeCapy(c); scene.add(v.root); v.trail = new Trail(trailColors[i]); return v; });
const canViews = ENEMY_SPAWN.map((_, i) => { const v = makeCan(CAN_COLORS[i % CAN_COLORS.length]); scene.add(v.root); return v; });

function resetWorld() {
  bodies = []; shots.clear(); pairCd.clear();
  HERO_SPAWN.forEach(([x, z], i) => bodies.push({ id: 'h' + i, kind: 'hero', i, x, z, vx: 0, vz: 0, r: CFG.heroR, m: 1, shot: null, alive: true, view: heroViews[i], face: rand(-0.3, 0.3), expr: 0, exprT: 0, blinkT: rand(1, 4) }));
  ENEMY_SPAWN.forEach(([x, z], i) => bodies.push({ id: 'e' + i, kind: 'enemy', i, x, z, vx: 0, vz: 0, r: CFG.enemyR, m: 1.25, alive: true, hp: CFG.enemyHP, knock: 0, view: canViews[i], face: -Math.PI / 2, deadT: 0, spawnT: 0, hurtT: 0, color: CAN_COLORS[i % CAN_COLORS.length] }));
  for (const v of canViews) { v.root.visible = true; v.root.scale.setScalar(1); }
  state.charges = CFG.charges.max; state.regen = 0; state.selected = bodies[0];
}

/* ------------------------------------------------------------------ physics step */
function stepWorld(h) {
  for (const s of shots) { s.t += h; if (!s.over && (s.t > CFG.shotMax || s.bounces > CFG.shotMaxBounces)) s.over = true; }
  for (const b of bodies) {
    if (!b.alive) continue;
    if (b.kind === 'enemy') enemyAI(b, h);
    if (b.kind === 'hero' && b.shot && b.shot.launcher === b) capyPull(b, h);
    const sp = Math.hypot(b.vx, b.vz);
    const walking = b.kind === 'enemy' && b.knock <= 0;
    if (sp > 0 && !walking) {
      const dr = b.kind === 'hero' ? CFG.drag : CFG.enemyDrag; const mul = b.shot && b.shot.over ? 3 : 1;
      let ns = sp - (dr.a + dr.b * sp) * mul * h;
      if (ns < CFG.vStop) { b.vx = 0; b.vz = 0; } else { ns = Math.min(ns, CFG.maxSpeed); b.vx *= ns / sp; b.vz *= ns / sp; }
    }
    b.x += b.vx * h; b.z += b.vz * h;
    const hx = AW / 2 - b.r, hz = AD / 2 - b.r, e = b.kind === 'hero' ? CFG.wallE : 0.5;
    if (b.x < -hx) { b.x = -hx; if (b.vx < 0) { const v = -b.vx; b.vx = v * e; onWall(b, 1, 0, v); } }
    if (b.x > hx) { b.x = hx; if (b.vx > 0) { const v = b.vx; b.vx = -v * e; onWall(b, -1, 0, v); } }
    if (b.z < -hz) { b.z = -hz; if (b.vz < 0) { const v = -b.vz; b.vz = v * e; onWall(b, 0, 1, v); } }
    if (b.z > hz) { b.z = hz; if (b.vz > 0) { const v = b.vz; b.vz = -v * e; onWall(b, 0, -1, v); } }
    for (const t of tires) {
      const dx = b.x - t.x, dz = b.z - t.z, d = Math.hypot(dx, dz), min = b.r + t.r;
      if (d < min && d > 1e-6) { const nx = dx / d, nz = dz / d; b.x = t.x + nx * min; b.z = t.z + nz * min; const vn = b.vx * nx + b.vz * nz;
        if (vn < 0) { b.vx -= 2 * vn * nx; b.vz -= 2 * vn * nz; const boost = b.kind === 'hero' ? CFG.tireBoost : 0.8; b.vx *= boost; b.vz *= boost;
          const s2 = Math.hypot(b.vx, b.vz); if (s2 > CFG.maxSpeed) { b.vx *= CFG.maxSpeed / s2; b.vz *= CFG.maxSpeed / s2; } onTire(b, t, -vn, nx, nz); } }
    }
  }
  for (let i = 0; i < bodies.length; i++) { const a = bodies[i]; if (!a.alive) continue;
    for (let j = i + 1; j < bodies.length; j++) { const c = bodies[j]; if (!c.alive) continue;
      let dx = c.x - a.x, dz = c.z - a.z; const min = a.r + c.r, d2 = dx * dx + dz * dz; if (d2 >= min * min) continue;
      let d = Math.sqrt(d2); if (d < 1e-5) { dx = 1; dz = 0; d = 1; } const nx = dx / d, nz = dz / d, ia = 1 / a.m, ic = 1 / c.m, pen = min - Math.min(d, min);
      a.x -= nx * pen * ia / (ia + ic); a.z -= nz * pen * ia / (ia + ic); c.x += nx * pen * ic / (ia + ic); c.z += nz * pen * ic / (ia + ic);
      const rv = (c.vx - a.vx) * nx + (c.vz - a.vz) * nz; if (rv >= 0) continue;
      const preA = Math.hypot(a.vx, a.vz), preC = Math.hypot(c.vx, c.vz);
      const e = a.kind === 'hero' && c.kind === 'hero' ? CFG.heroE : a.kind !== c.kind ? CFG.heroEnemyE : 0.4;
      const J = -(1 + e) * rv / (ia + ic); a.vx -= J * ia * nx; a.vz -= J * ia * nz; c.vx += J * ic * nx; c.vz += J * ic * nz;
      onPair(a, c, -rv, nx, nz, preA, preC);
      if (state.hitStop > 0) return;
    } }
  // shot lifecycle
  for (const s of [...shots]) {
    let moving = false; for (const b of s.members) if (b.alive && (b.vx || b.vz)) { moving = true; break; }
    if (!moving) { shots.delete(s); for (const b of s.members) if (b.shot === s) b.shot = null; }
  }
}
function newShot(launcher) { const s = { id: ++shotSeq, chain: 1, t: 0, bounces: 0, over: false, members: new Set([launcher]), launcher, kills: 0, refunded: false }; shots.add(s); return s; }
function nearestHero(e) { let best = null, bd = 1e9; for (const b of bodies) if (b.kind === 'hero') { const d = (b.x - e.x) ** 2 + (b.z - e.z) ** 2; if (d < bd) { bd = d; best = b; } } return best; }
function enemyAI(e, h) {
  e.knock = Math.max(0, e.knock - h); if (e.knock > 0) return;
  const t = nearestHero(e); if (!t) return; let dx = t.x - e.x, dz = t.z - e.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const want = d > 1.75 ? 0.7 : 0; const k = Math.min(1, h * 4); e.vx += (dx * want - e.vx) * k; e.vz += (dz * want - e.vz) * k;
  e.faceTarget = Math.atan2(dx, dz);
}
function capyPull(b, h) {
  const sp = Math.hypot(b.vx, b.vz); if (sp < 5) return;
  for (const e of bodies) { if (e.kind !== 'enemy' || !e.alive) continue; const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz); if (d > 2.4 || d < 0.01) continue;
    e.knock = Math.max(e.knock, 0.12); e.vx += dx / d * 9 * h; e.vz += dz / d * 9 * h; }
}

/* ------------------------------------------------------------------ gameplay events → juice */
function hitStop(s) { state.hitStop = Math.max(state.hitStop, s); }
function shake(px) { state.shake = Math.max(state.shake, px); }
function vibrate(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
function setExpr(b, name, t) { b.expr = EXPR[name]; b.exprT = t; }
function onWall(b, nx, nz, v) {
  if (b.shot) b.shot.bounces++;
  if (v < 1.5) return;
  b.view.rig.impact(nx, nz, clamp(v / 9, 0.1, 1.6) * (b.kind === 'hero' ? 5 : 3));
  const cx = b.x - nx * b.r, cz = b.z - nz * b.r;
  for (let i = 0; i < Math.min(8, v | 0); i++) fxNorm.emit({ x: cx, y: 0.2, z: cz, vx: nx * rand(1, 3) + rand(-1.5, 1.5), vy: rand(0.8, 2.4), vz: nz * rand(1, 3) + rand(-1.5, 1.5), life: rand(0.35, 0.6), size: rand(0.25, 0.45), size1: 0.7, color: 0xd8d0c0, g: 3 });
  if (b.kind === 'hero') { Sfx.wall(v); if (v > 7) { shake(CFG.shake.wall); fxAdd.emit({ x: cx, y: 0.45, z: cz, vx: 0, vy: 0, vz: 0, life: 0.12, size: 1.1, size1: 1.6, color: 0xfff0c0 }); } if (v > 13) { setExpr(b, 'hit', 0.35); Sfx.bonk(); } }
}
function onTire(b, t, v, nx, nz) {
  if (b.shot) b.shot.bounces++;
  t.sv -= clamp(v / 10, 0.2, 1.2) * 6; Sfx.tire(v); if (b.kind === 'hero') { b.view.rig.impact(nx, nz, clamp(v / 9, 0.2, 1.4) * 4); shake(1.5); }
  for (let i = 0; i < 6; i++) fxAdd.emit({ x: t.x + nx * t.r, y: 0.5, z: t.z + nz * t.r, vx: nx * rand(2, 5) + rand(-2, 2), vy: rand(0.5, 3), vz: nz * rand(2, 5) + rand(-2, 2), life: rand(0.2, 0.35), size: 0.18, size1: 0.02, color: 0xffd060, drag: 3 });
}
function onPair(a, c, imp, nx, nz, preA, preC) {
  if (a.kind === 'hero' && c.kind === 'hero') return heroBump(a, c, imp, nx, nz, preA, preC);
  if (a.kind === 'enemy' && c.kind === 'enemy') { if (imp > 2) { a.knock = Math.max(a.knock, 0.3); c.knock = Math.max(c.knock, 0.3); a.view.rig.impact(nx, nz, 2); c.view.rig.impact(-nx, -nz, 2); } return; }
  const h = a.kind === 'hero' ? a : c, e = a.kind === 'hero' ? c : a, s = a.kind === 'hero' ? 1 : -1;
  heroHitEnemy(h, e, imp, nx * s, nz * s);
}
function heroBump(a, c, imp, nx, nz, preA, preC) {
  a.view.rig.impact(nx, nz, clamp(imp / 9, 0.2, 1.5) * 5); c.view.rig.impact(-nx, -nz, clamp(imp / 9, 0.2, 1.5) * 5);
  const key = a.id < c.id ? a.id + c.id : c.id + a.id; const now = performance.now();
  const src = preA >= preC ? a : c, hit = src === a ? c : a; const shot = src.shot || hit.shot;
  if (imp < 2.2 || !shot || (pairCd.get(key) || 0) > now) { if (imp > 1) Sfx.wall(imp * 0.6); return; }
  pairCd.set(key, now + 280);
  shot.chain++; shot.members.add(a); shot.members.add(c); a.shot = shot; c.shot = shot;
  const n = shot.chain; state.best = Math.max(state.best, n); updateStats();
  const mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2;
  // Capy bump trigger: shockwave that shoves nearby enemies
  ring(mx, mz, n >= 3 ? 0xffb43a : 0x7ff3ea, 2.6, 0.38);
  for (const e of bodies) { if (e.kind !== 'enemy' || !e.alive) continue; const dx = e.x - mx, dz = e.z - mz, d = Math.hypot(dx, dz); if (d < 2.6 && d > 0.01) { const f = (1 - d / 2.6) * 9; e.vx += dx / d * f; e.vz += dz / d * f; e.knock = 0.5; e.view.rig.impact(-dx / d, -dz / d, 2); } }
  for (let i = 0; i < 18; i++) { const an = rand(0, TAU), sp = rand(3, 8); fxAdd.emit({ x: mx, y: 0.6, z: mz, vx: Math.cos(an) * sp, vy: rand(1, 4), vz: Math.sin(an) * sp, life: rand(0.25, 0.45), size: rand(0.12, 0.22), size1: 0.02, color: n >= 3 ? 0xffb43a : 0x9ff7ef, drag: 4 }); }
  fxAdd.emit({ x: mx, y: 0.6, z: mz, vx: 0, vy: 0, vz: 0, life: 0.14, size: 2.2, size1: 3, color: 0xffffff });
  Sfx.bump(n); setExpr(hit, 'hit', 0.22); setExpr(src, 'happy', 0.4);
  if (n >= 3) { hitStop(CFG.hitstop.big); shake(CFG.shake.big); vibrate(30); } else { hitStop(CFG.hitstop.ally); shake(CFG.shake.ally); vibrate(14); }
  showChain(n);
  if (n === 3 && !shot.refunded) { shot.refunded = true; state.charges = Math.min(CFG.charges.max, state.charges + 1); floatText(mx, 2.2, mz, 'Hồi lượt!', 'ft--info'); updatePips(); }
}
function heroHitEnemy(h, e, imp, nx, nz) {
  h.view.rig.impact(nx, nz, clamp(imp / 9, 0.2, 1.4) * 4); e.view.rig.impact(-nx, -nz, clamp(imp / 8, 0.3, 1.6) * 5);
  e.knock = Math.max(e.knock, 0.6); e.hurtT = 0.35;
  if (!h.shot || imp < 1.6) return;
  const n = h.shot.chain, dmg = Math.round(imp * CFG.dmgPerSpeed * (1 + CFG.chainBonus(n)));
  e.hp -= dmg; e.view.mat.userData.flash.value = 0.9;
  const big = n >= 3;
  floatText(e.x, 1.5, e.z, String(dmg), big ? 'ft--big' : 'ft--dmg');
  Sfx.hit(imp); hitStop(CFG.hitstop.enemy); shake(CFG.shake.enemy);
  const ex = (h.x + e.x) / 2, ez = (h.z + e.z) / 2;
  for (let i = 0; i < 10; i++) { const an = rand(0, TAU), sp = rand(2, 6); fxNorm.emit({ x: ex, y: 0.55, z: ez, vx: Math.cos(an) * sp + nx * 3, vy: rand(1.5, 4.5), vz: Math.sin(an) * sp + nz * 3, life: rand(0.35, 0.6), size: rand(0.14, 0.26), size1: 0.05, color: e.color, g: 12, fade: false }); }
  for (let i = 0; i < 8; i++) { const an = rand(0, TAU), sp = rand(4, 9); fxAdd.emit({ x: ex, y: 0.6, z: ez, vx: Math.cos(an) * sp, vy: rand(0, 3), vz: Math.sin(an) * sp, life: rand(0.12, 0.25), size: 0.16, size1: 0.02, color: 0xfff0b0, drag: 5 }); }
  if (e.hp <= 0) killEnemy(e, h, big);
}
function killEnemy(e, h, big) {
  e.alive = false; e.deadT = 0; state.kills++; if (h.shot) h.shot.kills++; updateStats();
  splat(e.x, e.z, e.color, rand(1.6, 2.2)); Sfx.pop(); setExpr(h, 'happy', 0.6);
  if (big) { hitStop(CFG.hitstop.big); shake(CFG.shake.big); }
  for (let i = 0; i < 26; i++) { const an = rand(0, TAU), sp = rand(2, 7); fxNorm.emit({ x: e.x, y: 0.5, z: e.z, vx: Math.cos(an) * sp, vy: rand(2, 6), vz: Math.sin(an) * sp, life: rand(0.5, 0.8), size: rand(0.16, 0.32), size1: 0.05, color: e.color, g: 14, fade: false }); }
  for (let i = 0; i < 6; i++) fxStar.emit({ x: e.x, y: 0.9, z: e.z, vx: rand(-3, 3), vy: rand(2, 5), vz: rand(-3, 3), life: 0.6, size: 0.32, size1: 0.1, color: 0xffe066, g: 8 });
}
function respawn(e) {
  for (let tries = 0; tries < 30; tries++) {
    const x = rand(-AW / 2 + 1.5, AW / 2 - 1.5), z = rand(-AD / 2 + 1.5, AD / 2 - 1.5);
    if (bodies.every((b) => !b.alive || Math.hypot(b.x - x, b.z - z) > (b.kind === 'hero' ? 3 : 1.4)) && tires.every((t) => Math.hypot(t.x - x, t.z - z) > 1.6)) {
      Object.assign(e, { x, z, vx: 0, vz: 0, alive: true, hp: CFG.enemyHP, knock: 0, spawnT: 0.0001 }); ring(x, z, 0xffffff, 1.6, 0.3);
      for (let i = 0; i < 10; i++) fxNorm.emit({ x, y: 0.3, z, vx: rand(-2, 2), vy: rand(0.5, 2), vz: rand(-2, 2), life: 0.5, size: 0.4, size1: 0.8, color: 0xe8e0d0, g: 1 });
      return;
    }
  }
}

/* ------------------------------------------------------------------ input: drag anywhere, pick nearest capy */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
function ground(ev) { const r = canvas.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(groundPlane, hitP) ? { x: hitP.x, z: hitP.z } : null; }
let aim = null;
canvas.addEventListener('pointerdown', Boot.guard((ev) => {
  if (!state.started || state.portrait || aim) return;
  const p = ground(ev); if (!p) return;
  const r = canvas.getBoundingClientRect(); let pick = null, pd = 1e9;
  for (const b of bodies) if (b.kind === 'hero') { const [sx, sy] = toScreen(b.x, 0.5, b.z); const d = Math.hypot(sx - (ev.clientX - r.left), sy - (ev.clientY - r.top)); if (d < pd) { pd = d; pick = b; } }
  if (pick && pd < Math.max(64, 100 * uiScale)) state.selected = pick;
  canvas.setPointerCapture(ev.pointerId);
  aim = { b: state.selected, id: ev.pointerId, sx: p.x, sz: p.z, cx: p.x, cz: p.z, power: 0, dx: 0, dz: 0 };
  state.aimReal = 0; Sfx.aimStart();
}, 'pointerdown'));
canvas.addEventListener('pointermove', Boot.guard((ev) => {
  if (!aim || ev.pointerId !== aim.id) return; const p = ground(ev); if (!p) return; aim.cx = p.x; aim.cz = p.z;
}, 'pointermove'));
const endAim = Boot.guard((ev) => {
  if (!aim || ev.pointerId !== aim.id) return; const a = aim; aim = null; Sfx.aimEnd();
  if (ev.type === 'pointercancel' || a.power <= 0) return;
  if (state.charges < 1) { const el = $('#charges'); el.classList.remove('empty'); void el.offsetWidth; el.classList.add('empty'); Sfx.tick(); return; }
  launch(a.b, a.dx, a.dz, a.power);
}, 'pointerup');
canvas.addEventListener('pointerup', endAim); canvas.addEventListener('pointercancel', endAim);
function updateAim() {
  if (!aim) return; let dx = aim.sx - aim.cx, dz = aim.sz - aim.cz; const len = Math.hypot(dx, dz);
  if (len < CFG.pullMin) { aim.power = 0; return; } dx /= len; dz /= len; aim.dx = dx; aim.dz = dz; aim.power = clamp((len - CFG.pullMin) / (CFG.pullMax - CFG.pullMin), 0.08, 1); Sfx.aim(aim.power);
}
function launch(b, dx, dz, power) {
  const sp = lerp(5, CFG.launchMax, power); b.vx = dx * sp; b.vz = dz * sp; b.face = Math.atan2(dx, dz);
  b.shot = newShot(b); state.charges -= 1; state.shotsFired++; updatePips();
  Sfx.launch(power); b.view.rig.pulse(-3 * power); b.view.rig.impact(-dx, -dz, -2.5 * power); setExpr(b, 'fly', 0.3);
  for (let i = 0; i < 12; i++) fxNorm.emit({ x: b.x - dx * 0.5, y: 0.15, z: b.z - dz * 0.5, vx: -dx * rand(1, 4) + rand(-1.5, 1.5), vy: rand(0.3, 1.5), vz: -dz * rand(1, 4) + rand(-1.5, 1.5), life: rand(0.4, 0.7), size: rand(0.3, 0.5), size1: 0.9, color: 0xe2dbcc, g: 1.5 });
  if (state.shotsFired === 1) setHint('Bắn trúng đồng đội để nối chuỗi.');
  if (state.shotsFired === 4) setHint('');
}

/* aim visuals: trajectory dots, slingshot band, power arc, selection ring */
const DOTS = 30;
const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 14), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, depthWrite: false, toneMapped: false }), DOTS);
dots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DOTS * 3), 3); dots.frustumCulled = false; dots.layers.set(1); dots.count = 0; scene.add(dots);
const endMark = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 40), new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, depthWrite: false, toneMapped: false })); endMark.rotation.x = -Math.PI / 2; endMark.layers.set(1); endMark.visible = false; scene.add(endMark);
const band = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x40e6dc, toneMapped: false, transparent: true, opacity: 0.9 })); band.layers.set(1); band.visible = false; scene.add(band);
const handle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), new THREE.MeshBasicMaterial({ color: 0x9ffff6, toneMapped: false })); handle.layers.set(1); handle.visible = false; scene.add(handle);
const powerArc = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.9, 48, 1, 0, TAU), new THREE.MeshBasicMaterial({ color: 0x40e6dc, transparent: true, depthWrite: false, toneMapped: false })); powerArc.rotation.x = -Math.PI / 2; powerArc.layers.set(1); powerArc.visible = false; scene.add(powerArc);
const selRing = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.84, 48), new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })); selRing.rotation.x = -Math.PI / 2; selRing.layers.set(1); scene.add(selRing);
const dM = new THREE.Matrix4(), dQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), dV = new THREE.Vector3(), dS = new THREE.Vector3(), dC = new THREE.Color();
function predict(b, dx, dz, L) {
  const pts = []; let x = b.x, z = b.z, s = 0, step = 0.06, hit = null, bounces = 0; const hx = AW / 2 - b.r, hz = AD / 2 - b.r;
  while (s < L && pts.length < 400) {
    x += dx * step; z += dz * step; s += step;
    if (x < -hx || x > hx) { x = clamp(x, -hx, hx); dx = -dx; bounces++; }
    if (z < -hz || z > hz) { z = clamp(z, -hz, hz); dz = -dz; bounces++; }
    for (const t of tires) { const ddx = x - t.x, ddz = z - t.z, d = Math.hypot(ddx, ddz); if (d < b.r + t.r) { const nx = ddx / d, nz = ddz / d; const vn = dx * nx + dz * nz; if (vn < 0) { dx -= 2 * vn * nx; dz -= 2 * vn * nz; bounces++; } x = t.x + nx * (b.r + t.r); z = t.z + nz * (b.r + t.r); } }
    for (const o of bodies) { if (o === b || !o.alive) continue; if (Math.hypot(o.x - x, o.z - z) < b.r + o.r) { hit = o; break; } }
    pts.push([x, z]); if (hit || bounces > 1) break;
  }
  return { pts, hit };
}
function drawAim(t) {
  const show = aim && aim.power > 0;
  band.visible = handle.visible = powerArc.visible = !!show; endMark.visible = false; dots.count = 0;
  if (!show) return;
  const b = aim.b, L = 2.5 + aim.power * 9; const { pts, hit } = predict(b, aim.dx, aim.dz, L);
  let k = 0, acc = 0, prev = [b.x, b.z];
  for (const p of pts) { acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; if (acc >= 0.42 && k < DOTS) { acc = 0; const u = k / DOTS; dM.compose(dV.set(p[0], 0.035, p[1]), dQ, dS.setScalar(1.15 - u * 0.6)); dots.setMatrixAt(k, dM); dots.setColorAt(k, dC.set(0xfff3c4).multiplyScalar(1 - u * 0.55)); k++; } }
  dots.count = k; dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
  if (hit) { endMark.visible = true; endMark.position.set(hit.x, 0.04, hit.z); endMark.material.color.set(hit.kind === 'hero' ? 0x7ff3ea : 0xff7a6a); endMark.scale.setScalar(1 + 0.08 * Math.sin(t * 12)); }
  const pull = 0.6 + aim.power * 1.6; const hx = b.x - aim.dx * pull, hz = b.z - aim.dz * pull; handle.position.set(hx, 0.55, hz);
  const mx = (b.x + hx) / 2, mz = (b.z + hz) / 2; band.position.set(mx, 0.55, mz); band.scale.set(1 - aim.power * 0.45, pull, 1 - aim.power * 0.45);
  band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-aim.dx, 0, -aim.dz));
  powerArc.position.set(b.x, 0.03, b.z); powerArc.geometry.dispose(); powerArc.geometry = new THREE.RingGeometry(0.8, 0.94, 48, 1, Math.PI / 2, aim.power * TAU);
  powerArc.material.color.setHSL(lerp(0.49, 0.06, aim.power), 0.95, 0.6);
}

/* ------------------------------------------------------------------ Pixel HD pipeline */
let style = Boot.store.get('bn.style', 'vinyl'); let pxLines = Boot.store.get('bn.px', 270);
const rtColor = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
const rtNormal = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4) });
const normalMat = new THREE.MeshNormalMaterial();
const post = new THREE.ShaderMaterial({
  uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture }, res: { value: new THREE.Vector2(4, 4) }, cameraNear: { value: camera.near }, cameraFar: { value: camera.far }, levels: { value: 30 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `#include <packing>
    uniform sampler2D tColor, tNormal, tDepth; uniform vec2 res; uniform float cameraNear, cameraFar, levels; varying vec2 vUv;
    float ld(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cameraNear, cameraFar); }
    vec3 nm(vec2 uv){ return texture2D(tNormal, uv).xyz * 2. - 1.; }
    void main(){
      vec2 px = 1. / res; vec2 uv = (floor(vUv * res) + .5) * px;
      vec3 c = texture2D(tColor, uv).rgb; float d = ld(uv); vec3 n = nm(uv);
      float de = 0., ne = 0.;
      vec2 o[4]; o[0]=vec2(px.x,0.); o[1]=vec2(-px.x,0.); o[2]=vec2(0.,px.y); o[3]=vec2(0.,-px.y);
      for (int i = 0; i < 4; i++) {
        float dn = ld(uv + o[i]);
        de += step(d * 0.035 + 0.05, dn - d);
        vec3 nn = nm(uv + o[i]);
        ne += step(0.32, 1. - dot(n, nn)) * step(-0.02 * d, dn - d);
      }
      if (d < cameraFar * 0.98) { if (de > 0.) c *= 0.42; else if (ne > 0.) c *= 1.22; }
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb = floor(gl_FragColor.rgb * levels + .5) / levels;
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene(); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); postQuad.frustumCulled = false; postScene.add(postQuad);
function sizePixelTargets() {
  const bw = renderer.domElement.width, bh = renderer.domElement.height; const k = Math.max(1, Math.round(bh / pxLines));
  const w = Math.ceil(bw / k), h = Math.ceil(bh / k); rtColor.setSize(w, h); rtNormal.setSize(w, h); post.uniforms.res.value.set(w, h);
}
function renderFrame() {
  sun.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
  if (style !== 'pixel') { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  renderer.setRenderTarget(rtColor); renderer.render(scene, camera);
  renderer.shadowMap.needsUpdate = false;
  const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null; scene.overrideMaterial = normalMat; camera.layers.set(0);
  renderer.setRenderTarget(rtNormal); renderer.setClearColor(0x8080ff, 1); renderer.clear(); renderer.render(scene, camera);
  scene.background = bg; scene.fog = fog; scene.overrideMaterial = null; camera.layers.enable(1); renderer.setClearColor(0x000000, 1);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

/* ------------------------------------------------------------------ layout & camera fit */
const view = { w: 1, h: 1, dpr: 1 }; let uiScale = 1, pixelRatio = Math.min(window.devicePixelRatio || 1, 2), worldPerPx = 0.02;
const camTarget = new THREE.Vector3(0, 0, 0.35), camDir = new THREE.Vector3(), camBase = new THREE.Vector3();
function resize() {
  const app = $('#app'); const w = app.clientWidth, h = app.clientHeight; view.w = w; view.h = h;
  uiScale = clamp(Math.min(w / 1280, h / 720), 0.62, 1.25); document.documentElement.style.setProperty('--ui', uiScale.toFixed(3));
  renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h, false); camera.aspect = w / h;
  const portrait = h > w && Boot.env.touch; if (portrait !== state.portrait) { state.portrait = portrait; if (portrait) cancelAim(); }
  // fit court between HUD bars: size by span, then slide the view so the court sits centred in the free area
  const top = $('#topbar').getBoundingClientRect(); const topLimit = 1 - 2 * Math.min(0.3, (top.bottom * 0.72 + 4) / h), botLimit = -0.985;
  const pitch = THREE.MathUtils.degToRad(47); camDir.set(0, Math.sin(pitch), Math.cos(pitch)); camera.clearViewOffset();
  const pts = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) pts.push(new THREE.Vector3(sx * (AW / 2 + 0.1), 0, sz * (AD / 2 + 0.05)));
  const proj = () => { let x = 0, y0 = 9, y1 = -9; for (const p of pts) { const q = p.clone().project(camera); x = Math.max(x, Math.abs(q.x)); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } return { x, y0, y1 }; };
  let lo = 6, hi = 90; for (let i = 0; i < 26; i++) { const d = (lo + hi) / 2; camera.position.copy(camTarget).addScaledVector(camDir, d); camera.lookAt(camTarget); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const r = proj(); if (r.x <= 0.985 && r.y1 - r.y0 <= topLimit - botLimit) hi = d; else lo = d; }
  camera.position.copy(camTarget).addScaledVector(camDir, hi); camera.lookAt(camTarget); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  { const r = proj(); const dy = (topLimit + botLimit) / 2 - (r.y0 + r.y1) / 2; camera.setViewOffset(w, h, 0, dy * h / 2, w, h); }
  camBase.copy(camera.position);
  worldPerPx = 2 * hi * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / h;
  sizePixelTargets();
}
function cancelAim() { if (aim) { aim = null; Sfx.aimEnd(); } }
new ResizeObserver(() => resize()).observe($('#app'));
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

/* ------------------------------------------------------------------ HUD wiring */
const pips = [...document.querySelectorAll('.pip')];
function updatePips() { pips.forEach((p, i) => { const f = state.charges >= i + 1 ? 1 : state.charges + state.regen > i ? state.regen : 0; p.style.setProperty('--p', f.toFixed(3)); p.classList.toggle('full', state.charges >= i + 1); }); }
function updateStats() { $('#stats').textContent = `Chuỗi dài nhất x${state.best} · Đã hạ ${state.kills}`; }
const hintEl = $('#hint'); function setHint(s) { if (!s) { hintEl.classList.add('hide'); return; } hintEl.classList.remove('hide'); hintEl.textContent = s; }
function applyStyle(s) {
  style = s; Boot.store.set('bn.style', s);
  document.querySelectorAll('[data-style]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === s)));
  $('#density').hidden = s !== 'pixel'; renderer.setPixelRatio(pixelRatio); resize();
}
function applyDensity(n) { pxLines = n; Boot.store.set('bn.px', n); document.querySelectorAll('[data-px]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.px === n))); sizePixelTargets(); }
document.querySelectorAll('[data-style]').forEach((b) => b.addEventListener('click', Boot.guard(() => applyStyle(b.dataset.style))));
document.querySelectorAll('[data-px]').forEach((b) => b.addEventListener('click', Boot.guard(() => applyDensity(+b.dataset.px))));
$('#btn-reset').addEventListener('click', Boot.guard(() => { resetWorld(); state.best = 1; state.kills = 0; updateStats(); updatePips(); for (const s of splats) { s.t = 99; s.m.visible = false; } }));
const sndBtn = $('#btn-sound'); sndBtn.setAttribute('aria-pressed', String(Sfx.on));
sndBtn.addEventListener('click', Boot.guard(() => { Sfx.init(); sndBtn.setAttribute('aria-pressed', String(Sfx.toggle())); }));
const fsBtn = $('#btn-fs'); const fsOK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
if (!fsOK) fsBtn.hidden = true;
async function goFullscreen() {
  const el = document.documentElement;
  try { if (!document.fullscreenElement && !document.webkitFullscreenElement) { if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' }); else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen(); } } catch (e) {}
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
}
fsBtn.addEventListener('click', Boot.guard(() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else goFullscreen(); }));
$('#btn-start').addEventListener('click', Boot.guard(() => {
  Sfx.init(); if (Boot.env.touch && fsOK) goFullscreen();
  $('#start').hidden = true; state.started = true;
}));
window.addEventListener('keydown', Boot.guard((e) => {
  if (e.key === '1') applyStyle('vinyl'); if (e.key === '2') applyStyle('pixel');
  if (e.key === 'r' || e.key === 'R') $('#btn-reset').click(); if (e.key === 'm' || e.key === 'M') sndBtn.click();
}));
Boot.onPause(() => { Sfx.suspend(); cancelAim(); }); Boot.onResume(() => Sfx.resume());

/* ------------------------------------------------------------------ frame */
let frameAvg = 16, slowFor = 0, elapsed = 0;
function updateHeroView(b, dt, simDt, t) {
  const v = b.view, sp = Math.hypot(b.vx, b.vz); v.root.position.set(b.x, 0, b.z);
  const aiming = aim && aim.b === b && aim.power > 0;
  let target = b.face;
  if (aiming) target = Math.atan2(aim.dx, aim.dz);
  else if (sp > 1.2) target = Math.atan2(b.vx, b.vz);
  else target = angLerp(b.face, 0.25 * Math.sin(t * 0.4 + b.i * 2), 0.02);
  b.face = angLerp(b.face, target, Math.min(1, (aiming ? 18 : 9) * dt)); v.rig.yaw.rotation.y = b.face;
  v.rig.tilt.rotation.x = lerp(v.rig.tilt.rotation.x, aiming ? -0.18 * aim.power : clamp(sp / 22, 0, 1) * 0.3, Math.min(1, dt * 10));
  if (aiming) { v.rig.stTarget = 1 + 0.3 * aim.power; v.rig.vqTarget = 1 - 0.1 * aim.power; v.rig.update(dt, Math.atan2(-aim.dz, aim.dx)); if (aim.power > 0.85) v.root.position.x += Math.sin(t * 70) * 0.012; }
  else { v.rig.stTarget = 1 + clamp(sp / CFG.launchMax, 0, 1) * 0.3; v.rig.vqTarget = 1 + (sp < 0.1 ? 0.012 * Math.sin(t * 2.2 + b.i) : 0); v.rig.update(simDt, sp > 0.5 ? Math.atan2(-b.vz, b.vx) : undefined); }
  // expression
  b.exprT -= dt; b.blinkT -= dt; let e;
  if (b.exprT > 0) e = b.expr; else if (aiming) e = EXPR.aim; else if (sp > 4) e = EXPR.fly; else if (b.blinkT < 0) { e = EXPR.blink; if (b.blinkT < -0.12) b.blinkT = rand(2, 5); } else e = EXPR.idle;
  v.setExpr(e);
  v.blob.scale.setScalar(1 + (v.rig.vq.a - 1) * 0.6); v.trail.update(b.x, b.z, sp, simDt);
}
function updateEnemyView(e, dt, simDt, t) {
  const v = e.view;
  if (!e.alive) { e.deadT += simDt; const s = Math.max(0, 1 - e.deadT / 0.12); v.root.scale.setScalar(s); v.root.visible = s > 0.01; if (e.deadT > 2.2) respawn(e); return; }
  v.root.visible = true; v.root.position.set(e.x, 0, e.z);
  if (e.spawnT > 0) { e.spawnT += dt; const u = clamp(e.spawnT / 0.35, 0, 1); v.root.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.25 * (1 - u) - (1 - u) * (1 - u) * 0.9 + 0.0); if (u >= 1) { e.spawnT = 0; v.root.scale.setScalar(1); } } else v.root.scale.setScalar(1);
  if (e.faceTarget !== undefined && e.knock <= 0) e.face = angLerp(e.face, e.faceTarget, Math.min(1, dt * 4)); v.rig.yaw.rotation.y = e.face;
  const sp = Math.hypot(e.vx, e.vz); const walking = e.knock <= 0 && sp > 0.2;
  v.rig.vqTarget = walking ? 1 + 0.07 * Math.sin(t * 11 + e.i) : 1; v.rig.stTarget = 1 + clamp(sp / 14, 0, 0.3); v.rig.update(simDt, sp > 0.5 ? Math.atan2(-e.vz, e.vx) : undefined);
  e.hurtT -= dt; v.setExpr(e.hurtT > 0 ? 1 : 0); v.mat.userData.flash.value *= Math.exp(-dt * 14);
}
document.fonts && document.fonts.ready.then(() => resize());
resetWorld(); applyStyle(style); applyDensity(pxLines); updatePips(); updateStats();

Boot.loop((dt) => {
  elapsed += dt;
  if (state.portrait) { renderFrame(); return; }
  // time: slow-mo while aiming (max 2s real), hit-stop freezes the sim
  updateAim();
  if (aim && aim.power > 0) state.aimReal += dt;
  const target = aim && aim.power > 0 && state.aimReal < CFG.slowmo.maxReal ? CFG.slowmo.scale : 1;
  state.timeScale += (target - state.timeScale) * Math.min(1, dt * 14);
  $('#slowmo').classList.toggle('on', state.timeScale < 0.6); Sfx.slow(state.timeScale);
  let simDt = 0;
  if (state.hitStop > 0) state.hitStop -= dt;
  else {
    simDt = dt * state.timeScale; state.acc = (state.acc || 0) + simDt;
    while (state.acc >= H) { stepWorld(H); state.acc -= H; if (state.hitStop > 0) { state.acc = 0; break; } }
  }
  // charges regen (game time)
  if (state.charges < CFG.charges.max) { state.regen += simDt / CFG.charges.regen; if (state.regen >= 1) { state.regen = 0; state.charges++; } }
  updatePips();
  // views
  for (const b of bodies) (b.kind === 'hero' ? updateHeroView : updateEnemyView)(b, dt, simDt, elapsed);
  for (const t of tires) { t.sv += ((1 - t.s) * 280 - t.sv * 10) * Math.min(dt, 1 / 30); t.s += t.sv * Math.min(dt, 1 / 30); t.view.scale.set(2 - t.s, t.s, 2 - t.s); }
  fxAdd.update(simDt); fxNorm.update(simDt); fxStar.update(simDt);
  for (const r of rings) { if (r.t >= r.life) { r.m.visible = false; continue; } r.t += simDt; const u = r.t / r.life; r.m.scale.setScalar(0.2 + u * r.size); r.m.material.opacity = (1 - u) * 0.9; }
  for (const s of splats) { if (!s.m.visible) continue; s.t += simDt; if (s.t > 7) { s.m.material.opacity -= dt; if (s.m.material.opacity <= 0) s.m.visible = false; } }
  const sel = state.selected; selRing.visible = !!sel && !(aim && aim.power > 0) && Math.hypot(sel.vx, sel.vz) < 0.5 && state.started;
  if (sel) { selRing.position.set(sel.x, 0.03, sel.z); selRing.scale.setScalar(1 + 0.05 * Math.sin(elapsed * 4)); }
  drawAim(elapsed);
  if (chainHideT > 0) { chainHideT -= dt; if (chainHideT <= 0) chainEl.classList.add('fade'); }
  // camera shake
  state.shake *= Math.exp(-dt * 16); camera.position.copy(camBase);
  if (state.shake > 0.2) { const s = state.shake * worldPerPx; camera.position.x += rand(-s, s); camera.position.y += rand(-s, s) * 0.6; }
  renderFrame();
  // adaptive resolution for the smooth style
  frameAvg = frameAvg * 0.95 + dt * 1000 * 0.05;
  if (style === 'vinyl' && frameAvg > 21 && pixelRatio > 1) { slowFor += dt; if (slowFor > 2) { slowFor = 0; pixelRatio = Math.max(1, pixelRatio - 0.25); resize(); } } else slowFor = 0;
});
window.__bn = { post, renderer, closeup: (i, d = 3.2, yaw = 0) => { const b = bodies[i]; camBase.set(b.x + Math.sin(yaw) * d, 1.4, b.z + Math.cos(yaw) * d); camera.position.copy(camBase); camera.lookAt(b.x, 0.62, b.z); }, refit: () => resize(), state, CFG, bodies: () => bodies, launch: (i, dx, dz, p) => launch(bodies[i], dx, dz, p), applyStyle };
