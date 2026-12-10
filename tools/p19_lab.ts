// Model lab for tools/check_p19.mjs (served by the Vite dev server, never bundled).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as rec from '../src/view3d/actors/recipes/index';
import { EXPR } from '../src/view3d/actors/actor';
import heroesJson from '../src/data/heroes.json';
import enemiesJson from '../src/data/enemies.json';
import bossesJson from '../src/data/bosses.json';
import type { EnemyDef, HeroDef } from '../src/data';

export async function run(): Promise<{ calls: Record<string, number>; enemyCalls: Record<string, number>; png: string }> {

  const heroes = heroesJson.heroes as unknown as HeroDef[];
  const enemies = [...enemiesJson.enemies, ...bossesJson.bosses] as unknown as EnemyDef[];
  const T = 300; const cols = heroes.length;
  const cv = document.createElement('canvas'); cv.width = T * cols; cv.height = T * 4;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false; renderer.setScissorTest(true);
  renderer.setClearColor(0xe9dcc6, 1); renderer.clear();
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32; }
  scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x7d6a55, 0.62));
  const sun = new THREE.DirectionalLight(0xffe9cc, 3.4); sun.position.set(-7, 14, 9); scene.add(sun);
  const back = new THREE.DirectionalLight(0xbfd9ff, 0.9); back.position.set(6, 6, -12); scene.add(back);
  const calls: Record<string, number> = {};
  const shot = (_a: unknown, x: number, y: number, w: number, h: number, cam: THREE.Camera): number => {
    renderer.setViewport(x, cv.height - y - h, w, h); renderer.setScissor(x, cv.height - y - h, w, h);
    renderer.clear(); renderer.info.reset(); renderer.info.autoReset = false; renderer.render(scene, cam); return renderer.info.render.calls;
  };
  heroes.forEach((h, i) => {
    const a = rec.buildHero(h); a.rig.update(0.016); scene.add(a.root);
    a.setExpr(EXPR.idle);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
    cam.position.set(0, 1.0, 4.2); cam.lookAt(0, 0.62, 0);
    a.root.rotation.y = 0; calls[h.id] = shot(a, i * T, 0, T, T, cam);
    a.root.rotation.y = -0.75; shot(a, i * T, T, T, T, cam);
    a.root.rotation.y = 0.25; a.setExpr(EXPR.aim);
    const cc = new THREE.PerspectiveCamera(22, 1, 0.1, 30); cc.position.set(0.35, 0.95, 3.1); cc.lookAt(0, 0.68, 0);
    shot(a, i * T, 2 * T, T, T, cc);
    // row 4: one other state per hero, so all 8 cells get seen once
    const cells = ['idle', 'blink', 'fly', 'hit', 'happy', 'victory', 'overdraft', 'overdraft'] as const;
    a.setExpr(EXPR[cells[i % cells.length]!]); shot(a, i * T, 3 * T, T, T, cc);
    scene.remove(a.root);
  });
  const enemyCalls: Record<string, number> = {};
  for (const e of enemies) {
    const a = rec.buildEnemy(e, 0); a.rig.update(0.016); scene.add(a.root);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40); cam.position.set(0, 1.5, 6); cam.lookAt(0, 0.7, 0);
    enemyCalls[e.id] = shot(a, 0, 0, 2, 2, cam); scene.remove(a.root);
  }
  return { calls, enemyCalls, png: cv.toDataURL('image/png') };
}
