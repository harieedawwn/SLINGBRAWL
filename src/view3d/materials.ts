import * as THREE from 'three';

export interface FlashUniform { value: number }

/** Fresnel rim light (+ optional white flash) injected into a standard/physical material. */
export function addRim<M extends THREE.MeshStandardMaterial>(mat: M, color = 0xfff1d6, strength = 0.3, power = 3.0, flash?: FlashUniform): M {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: new THREE.Color(color) };
    sh.uniforms.rimK = { value: new THREE.Vector2(strength, power) };
    sh.uniforms.flash = flash ?? { value: 0 };
    sh.fragmentShader = 'uniform vec3 rimColor; uniform vec2 rimK; uniform float flash;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), rimK.y);
       totalEmissiveRadiance += rimColor * rimF * rimK.x + vec3(flash);`);
  };
  mat.customProgramCacheKey = () => `rim${color}_${strength}_${power}`;
  return mat;
}

/** Soft-matte vinyl: the hero body look (DESIGN.md). */
export function vinyl(color: THREE.ColorRepresentation, o: THREE.MeshPhysicalMaterialParameters = {}, flash?: FlashUniform): THREE.MeshPhysicalMaterial {
  return addRim(new THREE.MeshPhysicalMaterial({
    color, roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.55, sheen: 0.4, sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffffff).multiplyScalar(0.25), ...o,
  }), 0xfff1d6, 0.3, 3.0, flash);
}

/** Fabric accessory (beanie, scarf). */
export function fabric(color: THREE.ColorRepresentation): THREE.MeshPhysicalMaterial {
  const c = new THREE.Color(color);
  return addRim(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.92, sheen: 0.7, sheenRoughness: 0.6, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.25) }), 0xfff1d6, 0.35);
}

/** Glossy jelly for enemies. */
export function jelly(color: THREE.ColorRepresentation, flash?: FlashUniform): THREE.MeshPhysicalMaterial {
  return addRim(new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3 }), 0xffffff, 0.45, 2.2, flash);
}
