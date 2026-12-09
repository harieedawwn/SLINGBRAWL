import * as THREE from 'three';
import type { Actor } from '../../view3d/actors/actor';
import { EXPR } from '../../view3d/actors/actor';

const cache = new Map<string, string>();

/**
 * Render a hero once into a square image (data URL) for HUD portraits and menus.
 * Frames the head and shoulders from the actor's bounds, so tall ears, horns and gills all fit.
 * Results are cached per key: nothing is re-rendered per frame.
 */
export function renderPortrait(renderer: THREE.WebGLRenderer, env: THREE.Texture | null, key: string, build: () => Actor, size = 128): string {
  const hit = cache.get(`${key}@${size}`);
  if (hit) return hit;
  const actor = build();
  actor.setExpr(EXPR.happy);
  actor.blob.visible = false;
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x7d6a55, 1.0));
  const sun = new THREE.DirectionalLight(0xffe9cc, 2.6); sun.position.set(-2, 3, 4); scene.add(sun);
  actor.root.rotation.y = 0.35;
  scene.add(actor.root);
  actor.rig.update(0.016);
  actor.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(actor.root);
  const top = box.max.y; const half = Math.max(0.5, (box.max.x - box.min.x) * 0.5);
  const cy = Math.max(0.55, top - 0.5); const span = Math.max(top - cy + 0.08, half * 0.82);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
  const dist = span / Math.tan(THREE.MathUtils.degToRad(14));
  cam.position.set(0, cy + 0.25, dist); cam.lookAt(0, cy - 0.02, 0);
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const prev = renderer.getRenderTarget();
  const prevClear = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
  renderer.render(scene, cam);
  const px = new Uint8Array(size * size * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
  renderer.setRenderTarget(prev); renderer.setClearAlpha(prevClear);
  rt.dispose();
  actor.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) { m.geometry.dispose(); for (const mat of [m.material].flat()) { (mat as THREE.MeshStandardMaterial).map?.dispose(); mat.dispose(); } }
  });
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const g = c.getContext('2d')!;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
  g.putImageData(img, 0, 0);
  const url = c.toDataURL();
  cache.set(`${key}@${size}`, url);
  return url;
}
