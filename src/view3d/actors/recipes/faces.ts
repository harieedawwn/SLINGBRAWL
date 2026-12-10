import { TAU, cnv } from '../../util';

/**
 * Species face atlas: 4×2 cells (idle, blink, aim, fly, hit, happy, victory, overdraft), drawn once
 * per species on a canvas and projected as a decal. A state change only moves the texture offset:
 * no redraw, no upload, no extra draw call. Coordinates are model units
 * (x across, y up) so a spec reads like the model.
 */
export interface FaceSpec {
  /** Decal centre height, width and height on the body. */
  cy: number; w: number; h: number;
  eyeX: number; eyeY: number; eyeR: number;
  /** bead = glossy dark eye; iris = coloured iris + pupil (dark bodies). */
  eye: 'bead' | 'iris';
  iris?: string; slit?: boolean;
  /** Stroke colour for closed eyes / brows (light on dark fur). */
  lid: string;
  nose: 'dog' | 'cat' | 'capy' | 'none';
  noseY: number;
  mouth: 'w' | 'smile' | 'wide';
  mouthY: number; mouthW?: number;
  blushX: number; blushY: number;
  whiskers?: string;
  /** Extra marks drawn under the eyes in every cell (eyebrow dots, tear stripes). */
  marks?: (d: Draw) => void;
}

export interface Draw {
  g: CanvasRenderingContext2D;
  /** Model units -> canvas pixels. */
  P: (x: number, y: number) => [number, number];
  s: number;
}

const CELLS = ['idle', 'blink', 'aim', 'fly', 'hit', 'happy', 'victory', 'overdraft'] as const;
export const CELL_W = 512;
export const FACE_COLS = 4;
export const FACE_ROWS = 2;
const INK = '#1d130e';
const MOUTH = '#5a2620';
const TONGUE = '#ff8a95';

export function drawFaces(f: FaceSpec): HTMLCanvasElement {
  const cellH = Math.round((CELL_W * f.h) / f.w);
  const [c, g] = cnv(CELL_W * FACE_COLS, cellH * FACE_ROWS);
  const s = CELL_W / f.w;
  CELLS.forEach((name, i) => {
    const ox = (i % FACE_COLS) * CELL_W; const oy = Math.floor(i / FACE_COLS) * cellH;
    g.save(); g.beginPath(); g.rect(ox + 2, oy + 2, CELL_W - 4, cellH - 4); g.clip();
    const P = (x: number, y: number): [number, number] => [ox + (x / f.w + 0.5) * CELL_W, oy + (0.5 - (y - f.cy) / f.h) * cellH];
    const d: Draw = { g, P, s };
    const stroke = (w: number, color = INK): void => { g.strokeStyle = color; g.lineWidth = w * s; g.lineCap = 'round'; g.lineJoin = 'round'; };
    const r = f.eyeR;

    const blush = (a = 0.42): void => {
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * f.blushX, f.blushY);
        g.fillStyle = `rgba(255,120,120,${a})`; g.beginPath(); g.ellipse(x, y, 0.062 * s, 0.034 * s, 0, 0, TAU); g.fill();
      }
    };
    const whiskers = (): void => {
      if (!f.whiskers) return;
      stroke(0.007, f.whiskers);
      for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) {
        const [x, y] = P(sx * (f.blushX + 0.03), f.noseY - 0.02 + k * 0.022);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + sx * 0.12 * s, y + k * 0.018 * s - 0.004 * s); g.stroke();
      }
    };
    const nose = (): void => {
      const [x, y] = P(0, f.noseY);
      if (f.nose === 'dog') {
        g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(x, y, 0.05 * s, 0.032 * s, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x - 0.015 * s, y - 0.014 * s, 0.018 * s, 0.007 * s, 0, 0, TAU); g.fill();
      } else if (f.nose === 'capy') {
        g.fillStyle = '#4b2f22'; g.beginPath(); g.roundRect(x - 0.075 * s, y - 0.028 * s, 0.15 * s, 0.056 * s, 0.026 * s); g.fill();
        g.fillStyle = '#1e120c';
        for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(x + sx * 0.04 * s, y + 0.004 * s, 0.018 * s, 0.01 * s, sx * 0.4, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - 0.03 * s, y - 0.017 * s, 0.025 * s, 0.006 * s, 0, 0, TAU); g.fill();
      } else if (f.nose === 'cat') {
        g.fillStyle = '#f08aa0'; g.beginPath(); g.moveTo(x - 0.03 * s, y - 0.014 * s); g.lineTo(x + 0.03 * s, y - 0.014 * s); g.lineTo(x, y + 0.018 * s); g.closePath(); g.fill();
      }
    };
    const eyes = (ry = 1, look: [number, number] = [0, 0]): void => {
      for (const sx of [-1, 1]) {
        const [x0, y0] = P(sx * f.eyeX, f.eyeY);
        const ex = x0 + look[0] * s; const ey = y0 + look[1] * s;
        if (f.eye === 'iris') {
          g.fillStyle = '#fffbe8'; g.beginPath(); g.ellipse(ex, ey, r * 1.12 * s, r * 1.12 * s * ry, 0, 0, TAU); g.fill();
          g.fillStyle = f.iris ?? '#d8c43a'; g.beginPath(); g.ellipse(ex, ey, r * s, r * s * ry, 0, 0, TAU); g.fill();
          g.fillStyle = INK; g.beginPath();
          g.ellipse(ex, ey, (f.slit ? 0.35 : 0.6) * r * s, 0.82 * r * s * ry, 0, 0, TAU); g.fill();
        } else {
          g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, r * s, r * 1.09 * s * ry, 0, 0, TAU); g.fill();
        }
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 0.32 * r * s, ey - 0.38 * r * s * ry, 0.32 * r * s, 0, TAU); g.fill();
        g.beginPath(); g.arc(ex - 0.34 * r * s, ey + 0.38 * r * s * ry, 0.18 * r * s, 0, TAU); g.fill();
      }
    };
    const mouthIdle = (): void => {
      const [x, y] = P(0, f.mouthY); const w = f.mouthW ?? 0.05;
      stroke(0.014);
      g.beginPath();
      if (f.mouth === 'w') {
        if (f.nose !== 'none') { g.moveTo(x, y - 0.014 * s); g.lineTo(x, y + 0.01 * s); }
        g.moveTo(x - w * s, y + 0.004 * s);
        g.quadraticCurveTo(x - w * 0.5 * s, y + 0.032 * s, x, y + 0.01 * s); g.quadraticCurveTo(x + w * 0.5 * s, y + 0.032 * s, x + w * s, y + 0.004 * s);
      } else {
        const dip = f.mouth === 'wide' ? 0.05 : 0.03;
        g.moveTo(x - w * s, y); g.quadraticCurveTo(x, y + dip * s, x + w * s, y);
      }
      g.stroke();
    };
    const openMouth = (wide: number, deep: number, teethTop = false): void => {
      const [x, y] = P(0, f.mouthY); const w = (f.mouthW ?? 0.05) * wide;
      g.fillStyle = MOUTH; g.beginPath(); g.moveTo(x - w * s, y - 0.01 * s); g.lineTo(x + w * s, y - 0.01 * s);
      g.quadraticCurveTo(x, y + deep * s, x - w * s, y - 0.01 * s); g.fill();
      g.fillStyle = TONGUE; g.beginPath(); g.ellipse(x, y + deep * 0.35 * s, w * 0.45 * s, deep * 0.18 * s, 0, 0, TAU); g.fill();
      if (teethTop) { g.fillStyle = '#fff'; g.fillRect(x - w * 0.5 * s, y - 0.01 * s, w * s, 0.012 * s); }
    };
    const closedArcs = (up: boolean, w = 0.02): void => {
      stroke(w, f.lid);
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * f.eyeX, f.eyeY);
        g.beginPath();
        if (up) g.arc(x, y + r * 0.45 * s, r * s, 1.15 * Math.PI, 1.85 * Math.PI);
        else g.arc(x, y - r * 0.45 * s, r * s, 0.2 * Math.PI, 0.8 * Math.PI);
        g.stroke();
      }
    };
    const brows = (angle: number, w = 0.024): void => {
      stroke(w, f.lid);
      for (const sx of [-1, 1]) {
        const [bx, by] = P(sx * f.eyeX, f.eyeY + r * 1.7);
        g.beginPath(); g.moveTo(bx - sx * r * 1.6 * s, by - angle * s); g.lineTo(bx + sx * r * 1.3 * s, by + angle * s); g.stroke();
      }
    };

    f.marks?.(d);
    if (name === 'idle') { blush(); eyes(); nose(); mouthIdle(); whiskers(); }
    if (name === 'blink') { blush(); closedArcs(false, 0.016); nose(); mouthIdle(); whiskers(); }
    if (name === 'aim') {
      // ^▽^ : thick happy-arc eyes, rosy cheeks, big open triangle laugh with top teeth and tongue
      blush(0.72);
      for (const sx of [-1, 1]) {
        const [bx, by] = P(sx * (f.blushX + 0.02), f.blushY + 0.005); stroke(0.008, 'rgba(255,255,255,.75)');
        for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(bx + (k * 0.022 - 0.008) * s, by + 0.012 * s); g.lineTo(bx + (k * 0.022 + 0.004) * s, by - 0.012 * s); g.stroke(); }
      }
      closedArcs(true, 0.026); nose(); whiskers();
      const [x, y] = P(0, f.mouthY + 0.004); const w = Math.max(0.065, (f.mouthW ?? 0.05) * 1.35); const deep = 0.1;
      g.fillStyle = MOUTH; stroke(0.012);
      g.beginPath(); g.moveTo(x - w * s, y - 0.012 * s); g.lineTo(x + w * s, y - 0.012 * s);
      g.quadraticCurveTo(x + w * 0.55 * s, y + deep * s, x, y + deep * s); g.quadraticCurveTo(x - w * 0.55 * s, y + deep * s, x - w * s, y - 0.012 * s);
      g.closePath(); g.fill(); g.stroke();
      g.save(); g.clip();
      g.fillStyle = '#fff'; g.fillRect(x - w * s, y - 0.014 * s, 2 * w * s, 0.022 * s);
      g.fillStyle = TONGUE; g.beginPath(); g.ellipse(x, y + deep * 0.92 * s, w * 0.55 * s, deep * 0.42 * s, 0, 0, TAU); g.fill();
      g.restore();
    }
    if (name === 'fly') {
      blush(0.35); eyes(0.72, [0, 0.004]); brows(0.01, 0.02); nose(); whiskers();
      stroke(0.014); const [x, y] = P(0, f.mouthY); g.beginPath(); g.moveTo(x - 0.035 * s, y); g.lineTo(x + 0.035 * s, y + 0.004 * s); g.stroke();
    }
    if (name === 'hit') {
      blush(0.6); stroke(0.013, f.lid);
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * f.eyeX, f.eyeY); g.beginPath();
        for (let q = 0; q < 2.6 * TAU; q += 0.15) { const rr = 0.004 * s + q * r * 0.093 * s; g.lineTo(x + Math.cos(q * sx) * rr, y + Math.sin(q * sx) * rr); }
        g.stroke();
      }
      nose(); whiskers(); openMouth(1.1, 0.075);
      g.fillStyle = 'rgba(140,200,255,.9)'; const [sx2, sy2] = P(f.eyeX + r * 2.6, f.eyeY + r * 1.3); g.beginPath(); g.moveTo(sx2, sy2 - 0.04 * s);
      g.quadraticCurveTo(sx2 + 0.03 * s, sy2, sx2, sy2 + 0.015 * s); g.quadraticCurveTo(sx2 - 0.03 * s, sy2, sx2, sy2 - 0.04 * s); g.fill();
    }
    if (name === 'happy') { blush(0.6); closedArcs(true); nose(); whiskers(); openMouth(1.1, 0.07); }
    if (name === 'victory') {
      // sparkle-star eyes, big open laugh
      blush(0.62);
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * f.eyeX, f.eyeY); const R = r * 2.1 * s; const q = R * 0.36;
        g.fillStyle = f.eye === 'iris' ? (f.iris ?? '#d8c43a') : INK; g.strokeStyle = f.lid; g.lineWidth = 0.008 * s; g.lineJoin = 'round';
        g.beginPath();
        for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 - Math.PI / 2; const rr = k % 2 ? q : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        g.closePath(); g.fill(); if (f.eye === 'iris') g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + R * 0.18, y - R * 0.18, R * 0.14, 0, TAU); g.fill();
      }
      nose(); whiskers(); openMouth(1.35, 0.095, true);
    }
    if (name === 'overdraft') {
      // grim grin: narrowed eyes under angry brows, clenched teeth, a sweat drop
      blush(0.3);
      for (const sx of [-1, 1]) {
        const [x, y] = P(sx * f.eyeX, f.eyeY);
        g.save(); g.beginPath(); g.rect(x - 2 * r * s, y - 0.15 * r * s, 4 * r * s, 2 * r * s); g.clip();
        eyesOne(sx); g.restore();
        stroke(0.02, f.lid); g.beginPath(); g.moveTo(x - 1.3 * r * s, y - 0.15 * r * s); g.lineTo(x + 1.3 * r * s, y - 0.15 * r * s); g.stroke();
      }
      brows(-0.028, 0.03); nose(); whiskers();
      const [x, y] = P(0, f.mouthY - 0.005); const w = Math.max(0.07, (f.mouthW ?? 0.05) * 1.5);
      g.fillStyle = '#fff'; stroke(0.013); g.beginPath();
      g.moveTo(x - w * s, y - 0.022 * s); g.quadraticCurveTo(x, y - 0.006 * s, x + w * s, y - 0.022 * s);
      g.quadraticCurveTo(x + w * 0.9 * s, y + 0.03 * s, x, y + 0.032 * s); g.quadraticCurveTo(x - w * 0.9 * s, y + 0.03 * s, x - w * s, y - 0.022 * s);
      g.closePath(); g.fill(); g.stroke();
      g.lineWidth = 0.007 * s; g.beginPath(); g.moveTo(x - w * 0.95 * s, y + 0.004 * s); g.lineTo(x + w * 0.95 * s, y + 0.004 * s);
      for (let k = -2; k <= 2; k++) { g.moveTo(x + k * w * 0.36 * s, y - 0.015 * s); g.lineTo(x + k * w * 0.36 * s, y + 0.028 * s); }
      g.stroke();
      g.fillStyle = 'rgba(140,200,255,.9)'; const [sx2, sy2] = P(-(f.eyeX + r * 2.4), f.eyeY + r * 1.6); g.beginPath(); g.moveTo(sx2, sy2 - 0.04 * s);
      g.quadraticCurveTo(sx2 + 0.03 * s, sy2, sx2, sy2 + 0.015 * s); g.quadraticCurveTo(sx2 - 0.03 * s, sy2, sx2, sy2 - 0.04 * s); g.fill();
    }
    g.restore();

    function eyesOne(sx: number): void {
      const [x, y] = P(sx * f.eyeX, f.eyeY);
      if (f.eye === 'iris') {
        g.fillStyle = f.iris ?? '#d8c43a'; g.beginPath(); g.ellipse(x, y, r * s, r * s, 0, 0, TAU); g.fill();
        g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, (f.slit ? 0.3 : 0.55) * r * s, 0.8 * r * s, 0, 0, TAU); g.fill();
      } else { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, r * s, r * s, 0, 0, TAU); g.fill(); }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 0.3 * r * s, y + 0.1 * r * s, 0.28 * r * s, 0, TAU); g.fill();
    }
  });
  return c;
}

/** Shared helpers for species marks. */
export function spot(d: Draw, x: number, y: number, rx: number, ry: number, color: string, rot = 0): void {
  const [px, py] = d.P(x, y); d.g.fillStyle = color; d.g.beginPath(); d.g.ellipse(px, py, rx * d.s, ry * d.s, rot, 0, TAU); d.g.fill();
}
