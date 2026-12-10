import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import heroes from '../../src/data/heroes.json';
import '../../src/view3d/actors/accessories';
import { capy } from '../../src/view3d/actors/recipes/capy';
import { Kit } from '../../src/view3d/actors/recipes/kit';
import { ctxFor, placeParts, type Look, type Species } from '../../src/view3d/actors/recipes/mochi';
import { shiba } from '../../src/view3d/actors/recipes/shiba';
import { axolotl } from '../../src/view3d/actors/recipes/axolotl';
import { beetle } from '../../src/view3d/actors/recipes/beetle';
import { cat } from '../../src/view3d/actors/recipes/cat';
import { frog } from '../../src/view3d/actors/recipes/frog';
import { otter } from '../../src/view3d/actors/recipes/otter';
import { redPanda } from '../../src/view3d/actors/recipes/red_panda';

const SPECIES: Record<string, Species> = { capy, shiba, axolotl, beetle, cat, frog, otter, red_panda: redPanda };

/** Lay out a hero's parts on a kit (geometry only) and return its tagged boxes. */
function layout(sp: Species, recipe: string): Map<string, THREE.Box3[]> {
  const def = heroes.heroes.find((h) => h.model.recipe === recipe)!;
  const look = def.model as unknown as Look;
  const kit = new Kit();
  placeParts(sp, ctxFor(kit, look, sp.body), look);
  return kit.tags;
}

describe('P19 hat fit', () => {
  it('Shiba ears pass through the helmet ear holes', () => {
    const t = layout(shiba, 'shiba');
    const ears = t.get('ear')!; const holes = t.get('earHole')!; const shell = t.get('hat')![0]!;
    expect(ears).toHaveLength(2);
    expect(holes).toHaveLength(2);
    for (const h of holes) {
      const c = h.getCenter(new THREE.Vector3());
      const ear = ears.find((e) => e.containsPoint(c));
      expect(ear, 'hole centre lies inside an ear box').toBeDefined();
      // the ear starts inside the shell and its tip sticks out past the rim
      expect(ear!.min.y).toBeLessThan(c.y);
      expect(ear!.max.y).toBeGreaterThan(h.max.y - 0.01);
      expect(shell.clone().expandByScalar(0.03).containsPoint(c), 'hole sits on the helmet shell').toBe(true);
      // the rim hugs the ear: not much wider than the ear itself
      expect(h.max.x - h.min.x).toBeLessThan(ear!.max.x - ear!.min.x);
    }
  });

  it('Capy ears stay below the beanie and never intersect it', () => {
    const t = layout(capy, 'capy');
    const ears = t.get('ear')!; const hat = t.get('hat')!;
    expect(ears).toHaveLength(2);
    expect(hat.length).toBeGreaterThanOrEqual(2);
    const hatBox = hat.reduce((b, x) => b.union(x), new THREE.Box3());
    for (const e of ears) {
      expect(e.intersectsBox(hatBox), `ear ${e.min.y.toFixed(3)}..${e.max.y.toFixed(3)} vs hat from ${hatBox.min.y.toFixed(3)}`).toBe(false);
      expect(e.max.y).toBeLessThan(hatBox.min.y);
    }
  });

  it('every hero has a tail or back feature behind the body', () => {
    for (const h of heroes.heroes) {
      const sp = SPECIES[h.model.recipe];
      expect(sp, h.model.recipe).toBeDefined();
      const tails = layout(sp!, h.model.recipe).get('tail') ?? [];
      expect(tails.length, h.id).toBeGreaterThan(0);
      expect(Math.min(...tails.map((b) => b.min.z)), h.id).toBeLessThan(-0.4);
    }
  });
});
