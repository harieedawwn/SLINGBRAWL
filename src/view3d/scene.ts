import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { cnv, setAnisotropy, tex } from './util';

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
}

/** Renderer, camera, lights, sky and fog per DESIGN.md (Soft-Matte Vinyl, no post stack). */
export function createStage(canvas: HTMLCanvasElement, sky: [string, string]): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 160);
  camera.layers.enable(1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x7d6a55, 0.62));
  const sun = new THREE.DirectionalLight(0xffe9cc, 3.4);
  sun.position.set(-7, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
  scene.add(sun, sun.target);
  const back = new THREE.DirectionalLight(0xbfd9ff, 0.9);
  back.position.set(6, 6, -12);
  scene.add(back);

  scene.background = skyTexture(sky);
  scene.fog = new THREE.Fog(0xe9dcc6, 34, 95);
  return { renderer, scene, camera, sun };
}

/** Vertical sky gradient (biome palette top and horizon), used as scene background and for reflections. */
export function skyTexture(sky: [string, string]): THREE.Texture {
  const [c, g] = cnv(16, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, sky[0]); gr.addColorStop(0.55, '#a9d0ef'); gr.addColorStop(0.85, '#f1e2c8'); gr.addColorStop(1, sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const bg = tex(c); bg.mapping = THREE.EquirectangularReflectionMapping;
  return bg;
}

/** Graphics level -> pixel ratio cap, shadow size, soft shadows (platform.md). */
export const GFX = [
  { dpr: 1, shadow: 1024, soft: false },
  { dpr: 1.5, shadow: 2048, soft: false },
  { dpr: 2, shadow: 2048, soft: true },
] as const;
