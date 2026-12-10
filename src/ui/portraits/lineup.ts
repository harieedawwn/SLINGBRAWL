import * as THREE from 'three';
import type { GameData } from '../../data';
import { EXPR, type ExprName } from '../../view3d/actors/actor';
import { buildHero } from '../../view3d/actors/recipes';
import { dprCap } from '../../view3d/quality';
import { createStage } from '../../view3d/scene';

/**
 * Debug lineup (`?lineup`): every hero side by side under the game lights, like reference image 02.
 * `&expr=aim` pins an expression (default: cycles all), `&squash` pokes the Jelly rigs, `&back` turns them around.
 */
export function runLineup(canvas: HTMLCanvasElement, data: GameData): void {
  const q = new URLSearchParams(location.search);
  const stage = createStage(canvas, ['#7fb6e6', '#e9dcc6']);
  const { renderer, scene, camera, sun } = stage;
  renderer.shadowMap.autoUpdate = true;
  stage.applyQuality(2);
  renderer.setPixelRatio(Math.min(dprCap(2), devicePixelRatio));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0xc9bfae, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const heroes = data.heroes.map((d) => buildHero(d));
  const gap = 1.45; const x0 = -((heroes.length - 1) * gap) / 2;
  heroes.forEach((a, i) => { a.root.position.set(x0 + i * gap, 0, 0); a.root.rotation.y = q.has('back') ? Math.PI : 0; scene.add(a.root); });
  sun.target.position.set(0, 0, 0);
  const fit = (): void => {
    const w = innerWidth; const h = innerHeight;
    renderer.setSize(w, h, false); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    camera.aspect = w / h;
    const half = (heroes.length * gap) / 2 + 0.2;
    const dist = half / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect;
    camera.position.set(0, 0.6 + dist * 0.36, dist); camera.lookAt(0, 0.55, 0); camera.updateProjectionMatrix();
  };
  fit(); addEventListener('resize', fit);
  const pinned = q.get('expr') as ExprName | null;
  const names = Object.keys(EXPR) as ExprName[];
  const squash = q.has('squash');
  let t = 0; let last = performance.now(); let poke = 0;
  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const e = pinned && pinned in EXPR ? EXPR[pinned] : EXPR[names[Math.floor(t / 1.2) % names.length]!];
    poke -= dt;
    heroes.forEach((a, i) => {
      a.setExpr(e);
      a.rig.vqTarget = 1 + 0.03 * Math.sin(t * 3 + i);
      if (squash && poke <= 0) { if (i % 2) a.rig.impact(1, 0, 1.2); else a.rig.pulse(-2.5); }
      a.rig.stTarget = squash ? 1 + 0.25 * Math.max(0, Math.sin(t * 2 + i)) : 1;
      a.rig.update(dt, squash ? t + i : undefined);
    });
    if (poke <= 0) poke = 1.1;
    renderer.render(scene, camera);
    (window as unknown as { __lineup: unknown }).__lineup = { calls: renderer.info.render.calls, heroes: heroes.length };
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
