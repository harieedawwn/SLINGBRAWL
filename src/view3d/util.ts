import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const angLerp = (a: number, b: number, t: number): number => {
  const d = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return a + d * t;
};
/** View-only randomness (looks, particles). The sim never uses this. */
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);

let aniso = 4;
export function setAnisotropy(n: number): void { aniso = n; }

export function cnv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('canvas 2d');
  return [c, g];
}

export function tex(c: HTMLCanvasElement, srgb = true, rep?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}

export function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, colors: string[], rmin: number, rmax: number): void {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(Math.random() * colors.length) | 0] ?? '#000';
    g.globalAlpha = rand(0.04, 0.16);
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rand(rmin, rmax), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

export function shade(hex: string, l: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number): number => clamp(v + l, 0, 255) | 0;
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function softDot(size = 128): THREE.CanvasTexture {
  const [c, g] = cnv(size, size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return tex(c, false);
}
function starTex(): THREE.CanvasTexture {
  const [c, g] = cnv(128, 128); g.translate(64, 64); g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 58; const a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.fill();
  return tex(c, false);
}
function splatTex(): THREE.CanvasTexture {
  const [c, g] = cnv(256, 256); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.translate(128, 128);
  g.beginPath();
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; const r = 62 + Math.sin(i * 2.7) * 12 + rand(-8, 8); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.fill();
  for (let i = 0; i < 14; i++) {
    const a = rand(0, TAU); const d = rand(70, 118); const r = rand(5, 14);
    g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, TAU); g.fill();
    g.lineWidth = r * 0.9; g.beginPath(); g.moveTo(Math.cos(a) * 55, Math.sin(a) * 55); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.stroke();
  }
  return tex(c, false);
}
function shadowTex(): THREE.CanvasTexture {
  const [c, g] = cnv(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.5, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c, false);
}

export interface SharedTextures { dot: THREE.Texture; star: THREE.Texture; splat: THREE.Texture; shadow: THREE.Texture }
let shared: SharedTextures | undefined;
export function sharedTextures(): SharedTextures {
  return (shared ??= { dot: softDot(), star: starTex(), splat: splatTex(), shadow: shadowTex() });
}

/** A flat blob shadow under an actor (ground contact on top of the real shadow). */
export function blobShadow(w: number, d: number, opacity: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: sharedTextures().shadow, transparent: true, depthWrite: false, opacity }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.layers.set(1);
  return m;
}
