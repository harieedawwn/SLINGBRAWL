import type { EnemyDef, HeroDef } from '../../../data';
import type { Actor } from '../actor';
import { makeCapy } from './capy';
import { makeFirecracker } from '../enemy/firecracker';
import { makeGooBlob } from '../enemy/goo_blob';
import { makeTrashGolem } from '../enemy/trash_golem';
import { makeSprayJelly } from './spray_jelly';

const CAPY_BODY = '#d09a62';
const CAPY_ACCENT = '#a9764a';
const HAT = '#f2b630';

/** Hero recipe registry: recipe id -> builder. */
const HERO_RECIPES: Record<string, (def: HeroDef) => Actor> = {
  capy: (d) => makeCapy({ body: d.model.body ?? CAPY_BODY, accent: d.model.accent ?? CAPY_ACCENT, hat: d.model.hat?.color ?? HAT }),
};

/** Enemy recipe registry. `variant` picks a colour from the data entry. */
const ENEMY_RECIPES: Record<string, (def: EnemyDef, variant: number) => Actor> = {
  spray_jelly: (d, v) => {
    const cols = d.model.colors ?? ['#37cfc6'];
    return makeSprayJelly(cols[v % cols.length] ?? '#37cfc6', d.radius);
  },
  goo_blob: (d) => makeGooBlob(d.model.colors?.[0] ?? '#4b2f6b', d.radius),
  trash_golem: (d) => makeTrashGolem(d.model.colors?.[0] ?? '#9aa1a8', d.radius),
  firecracker: (d) => makeFirecracker(d.model.colors?.[0] ?? '#d8312e', d.radius),
};

/**
 * Build a hero. Recipes not built yet (P04) fall back to a Capy body that keeps the hero's hat colour,
 * so the sandbox shows "3 Capys with 3 hat colours".
 */
export function buildHero(def: HeroDef): Actor {
  const make = HERO_RECIPES[def.model.recipe];
  if (make) return make(def);
  return makeCapy({ body: CAPY_BODY, accent: CAPY_ACCENT, hat: def.model.hat?.color ?? HAT });
}

export function buildEnemy(def: EnemyDef, variant: number): Actor {
  const make = ENEMY_RECIPES[def.model.recipe] ?? ENEMY_RECIPES.spray_jelly!;
  return make(def, variant);
}
