import * as THREE from 'three';

/**
 * Procedural surface textures (DECISIONS 8: no image files). Each surface is a small tileable
 * CanvasTexture set drawn once on first use, cached and shared by every material that wears it.
 * Maps are near-white so they only modulate the vertex colours the recipes paint.
 */
export type Surface = 'fur' | 'knit' | 'metal' | 'ceramic' | 'tread' | 'concrete';

interface Maps { map?: THREE.Texture; bump?: THREE.Texture; rough?: THREE.Texture }
interface Spec {
  size: number; repeat: [number, number];
  /** Material numbers (PBR) applied by dress(). */
  roughness: number; metalness: number; bumpScale: number;
  draw: (d: Painter) => { map?: boolean; bump?: boolean; rough?: boolean };
}

/** Tileable drawing helpers: every stamp is repeated across the wrap edges. */
interface Painter {
  g: CanvasRenderingContext2D; n: number; rnd: () => number;
  fill: (v: number) => void;
  wrap: (x: number, y: number, r: number, f: (x: number, y: number) => void) => void;
  grey: (v: number, a?: number) => string;
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const SPECS: Record<Surface, Spec> = {
  // Satin fur-grain: 500 short soft strokes, ±6 % around white, mostly pointing down.
  fur: {
    size: 256, repeat: [5, 3], roughness: 0.62, metalness: 0.04, bumpScale: 0.6,
    draw: ({ g, n, rnd, fill, wrap, grey }) => {
      fill(236);
      g.lineCap = 'round';
      for (let i = 0; i < 520; i++) {
        const x = rnd() * n; const y = rnd() * n; const a = Math.PI / 2 + (rnd() - 0.5) * 0.9; const l = 4 + rnd() * 7;
        const v = 236 + (rnd() - 0.5) * 30;
        g.strokeStyle = grey(v, 0.55); g.lineWidth = 1 + rnd() * 1.4;
        wrap(x, y, l, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); });
      }
      return { map: true, bump: true };
    },
  },
  // Knit wool: vertical ribs of V stitches.
  knit: {
    size: 128, repeat: [6, 3], roughness: 0.92, metalness: 0, bumpScale: 1.6,
    draw: ({ g, n, fill, grey }) => {
      fill(205);
      const cols = 8; const rows = 10; const w = n / cols; const h = n / rows;
      for (let c = 0; c < cols; c++) {
        const x = c * w;
        for (let r = 0; r < rows; r++) {
          const y = r * h;
          for (const s of [-1, 1]) {
            const gr = g.createLinearGradient(x + w / 2, y, x + w / 2 + s * w / 2, y + h);
            gr.addColorStop(0, grey(250)); gr.addColorStop(1, grey(215));
            g.fillStyle = gr; g.beginPath();
            g.ellipse(x + w / 2 + s * w * 0.22, y + h * 0.55, w * 0.24, h * 0.62, -s * 0.5, 0, Math.PI * 2); g.fill();
          }
        }
        g.fillStyle = grey(150, 0.8); g.fillRect(x - 0.6, 0, 1.2, n); // rib valley
      }
      return { map: true, bump: true };
    },
  },
  // Brushed metal: thin horizontal scratches in the roughness map (green channel).
  metal: {
    size: 256, repeat: [2, 2], roughness: 1, metalness: 0.65, bumpScale: 0.15,
    draw: ({ g, n, rnd, fill, grey }) => {
      fill(92); // ~0.36 roughness
      for (let i = 0; i < 420; i++) {
        const y = rnd() * n; const x = rnd() * n; const l = 20 + rnd() * 120; const v = 92 + (rnd() - 0.5) * 70;
        g.fillStyle = grey(v, 0.5); g.fillRect(x, y, l, rnd() < 0.8 ? 1 : 2); g.fillRect(x - n, y, l, 1);
      }
      return { rough: true, bump: true };
    },
  },
  // Glazed ceramic / damp skin: a faint mottle only; the gloss comes from low roughness.
  ceramic: {
    size: 128, repeat: [3, 2], roughness: 0.28, metalness: 0.05, bumpScale: 0,
    draw: ({ g, n, rnd, fill, wrap, grey }) => {
      fill(246);
      for (let i = 0; i < 60; i++) {
        const x = rnd() * n; const y = rnd() * n; const r = 6 + rnd() * 14;
        g.fillStyle = grey(232 + rnd() * 20, 0.25);
        wrap(x, y, r, (px, py) => { g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill(); });
      }
      return { map: true };
    },
  },
  // Tyre tread: diagonal grooves.
  tread: {
    size: 128, repeat: [8, 1], roughness: 0.85, metalness: 0, bumpScale: 2,
    draw: ({ g, n, fill, grey }) => {
      fill(200);
      g.strokeStyle = grey(60); g.lineWidth = 7;
      for (let k = -2; k <= 4; k++) { g.beginPath(); g.moveTo(k * n / 3, 0); g.lineTo(k * n / 3 + n / 3, n); g.stroke(); }
      return { map: true, bump: true };
    },
  },
  // Rooftop concrete: sand speckles and faint hairline cracks.
  concrete: {
    size: 256, repeat: [4, 4], roughness: 0.9, metalness: 0, bumpScale: 0.8,
    draw: ({ g, n, rnd, fill, grey }) => {
      fill(228);
      for (let i = 0; i < 2600; i++) { g.fillStyle = grey(180 + rnd() * 75, 0.7); g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
      g.strokeStyle = grey(170, 0.5); g.lineWidth = 1;
      for (let c = 0; c < 3; c++) {
        let x = rnd() * n; let y = rnd() * n; g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 8; s++) { x += (rnd() - 0.3) * 22; y += (rnd() - 0.5) * 22; g.lineTo(x, y); }
        g.stroke();
      }
      return { map: true, bump: true };
    },
  },
};

const cache = new Map<Surface, Maps>();

function build(s: Surface): Maps {
  const sp = SPECS[s]; const n = sp.size;
  const c = document.createElement('canvas'); c.width = n; c.height = n;
  const g = c.getContext('2d')!;
  const rnd = lcg(0x5b1 + s.length * 977 + s.charCodeAt(0));
  const grey = (v: number, a = 1): string => { const k = Math.round(Math.max(0, Math.min(255, v))); return `rgba(${k},${k},${k},${a})`; };
  const p: Painter = {
    g, n, rnd, grey,
    fill: (v) => { g.fillStyle = grey(v); g.fillRect(0, 0, n, n); },
    wrap: (x, y, r, f) => {
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) if (x + dx > -r * 2 && x + dx < n + r * 2 && y + dy > -r * 2 && y + dy < n + r * 2) f(x + dx, y + dy);
    },
  };
  const use = sp.draw(p);
  const mk = (srgb: boolean): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sp.repeat[0], sp.repeat[1]);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 2;
    return t;
  };
  // map and bump share the canvas; the map is a colour texture, bump/roughness are data
  return { map: use.map ? mk(true) : undefined, bump: use.bump ? mk(false) : undefined, rough: use.rough ? mk(false) : undefined };
}

/** Cached texture set of a surface (drawn on first use). */
export function surfaceMaps(s: Surface): Maps {
  let m = cache.get(s);
  if (!m) { m = build(s); cache.set(s, m); }
  return m;
}

/** Materials wearing a bump map (weak, so dead actors are not kept), so the Thấp preset can strip it. */
let bumped: WeakRef<THREE.MeshStandardMaterial>[] = [];
let bumpOn = true;

/** Put a surface on a material: maps + the surface's roughness/metalness. Returns the material. */
export function dress<M extends THREE.MeshStandardMaterial>(mat: M, s: Surface, o: { roughness?: number; metalness?: number } = {}): M {
  if (typeof document === 'undefined') return mat; // unit tests: geometry only
  const sp = SPECS[s]; const m = surfaceMaps(s);
  if (m.map) mat.map = m.map;
  if (m.rough) mat.roughnessMap = m.rough;
  mat.roughness = o.roughness ?? sp.roughness; mat.metalness = o.metalness ?? sp.metalness;
  if (m.bump && sp.bumpScale > 0) {
    mat.bumpScale = sp.bumpScale; mat.userData.surface = s; bumped.push(new WeakRef(mat));
    mat.bumpMap = bumpOn ? m.bump : null;
  }
  mat.needsUpdate = true;
  return mat;
}

/** Graphics preset hook: Thấp (0) drops bump maps on every dressed material. */
export function setSurfaceQuality(level: number): void {
  const on = level > 0;
  if (on === bumpOn) return;
  bumpOn = on;
  bumped = bumped.filter((r) => {
    const mat = r.deref();
    if (!mat) return false;
    mat.bumpMap = on ? surfaceMaps(mat.userData.surface as Surface).bump ?? null : null;
    mat.needsUpdate = true;
    return true;
  });
}
