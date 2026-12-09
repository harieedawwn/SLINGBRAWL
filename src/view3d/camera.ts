import * as THREE from 'three';

export interface FitPoint { x: number; y: number; z: number }
export interface FitResult { dist: number; worldPerPx: number }

const PITCH = THREE.MathUtils.degToRad(47);
const target = new THREE.Vector3(0, 0, 0.2);
const dir = new THREE.Vector3(0, Math.sin(PITCH), Math.cos(PITCH));
const tmp = new THREE.Vector3();

function place(cam: THREE.PerspectiveCamera, d: number): void {
  cam.position.copy(target).addScaledVector(dir, d);
  cam.lookAt(target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

function bounds(cam: THREE.PerspectiveCamera, pts: readonly FitPoint[]): { x: number; y0: number; y1: number } {
  let x = 0; let y0 = 9; let y1 = -9;
  for (const p of pts) {
    tmp.set(p.x, p.y, p.z).project(cam);
    x = Math.max(x, Math.abs(tmp.x)); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
  }
  return { x, y0, y1 };
}

function search(cam: THREE.PerspectiveCamera, pts: readonly FitPoint[], span: number, xMax: number): number {
  let lo = 4; let hi = 120;
  for (let i = 0; i < 28; i++) {
    const d = (lo + hi) / 2; place(cam, d);
    const r = bounds(cam, pts);
    if (r.x <= xMax && r.y1 - r.y0 <= span) hi = d; else lo = d;
  }
  return hi;
}

/**
 * Fit the court (+ bumpers) inside the free band between the HUD bars (pixels from the top), then
 * shift the view so it is centred in that band. `extra` points (e.g. the graffiti wall) are added when they cost ≤ 12% zoom.
 */
export function fitCamera(cam: THREE.PerspectiveCamera, w: number, h: number, freeTop: number, freeBottom: number,
  court: readonly FitPoint[], extra: readonly FitPoint[]): FitResult {
  cam.aspect = w / h;
  cam.clearViewOffset();
  const margin = 6;
  const topN = 1 - (2 * (freeTop + margin)) / h;
  const botN = 1 - (2 * (freeBottom - margin)) / h;
  const span = Math.max(0.2, topN - botN);
  const xMax = 1 - (2 * margin) / w;
  let pts = court;
  let d = search(cam, court, span, xMax);
  if (extra.length) {
    const withExtra = [...court, ...extra];
    const d2 = search(cam, withExtra, span, xMax);
    if (d2 <= d * 1.12) { d = d2; pts = withExtra; }
  }
  place(cam, d);
  const r = bounds(cam, pts);
  const dy = (topN + botN) / 2 - (r.y0 + r.y1) / 2;
  cam.setViewOffset(w, h, 0, (dy * h) / 2, w, h);
  cam.updateProjectionMatrix();
  return { dist: d, worldPerPx: (2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / h };
}
