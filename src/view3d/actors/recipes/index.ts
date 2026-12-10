import type { BossDef, EnemyDef, HeroDef } from '../../../data';
import type { Actor } from '../actor';
import { makeCapy } from './capy';
import { makeFirecracker } from '../enemy/firecracker';
import { makeGooBlob } from '../enemy/goo_blob';
import { makeTrashGolem } from '../enemy/trash_golem';
import { makeSprayJelly } from './spray_jelly';
import { makeAerosolKing } from './aerosol_king';
import { makeConcreteSnowman } from './concrete_snowman';
import { makeBun } from './bun';
import { makeGiantPan } from './giant_pan';
import { makeSauceBottle } from './sauce_bottle';
import '../accessories';
import { axolotl } from './axolotl';
import { beetle } from './beetle';
import { cat } from './cat';
import { frog } from './frog';
import { buildMochi, type Species } from './mochi';
import { otter } from './otter';
import { redPanda } from './red_panda';
import { shiba } from './shiba';

const CAPY_BODY = '#d09a62';
const CAPY_ACCENT = '#a9764a';
const HAT = '#f2b630';

/** Hero recipe registry: recipe id -> builder. */
const HERO_RECIPES: Record<string, (def: HeroDef) => Actor> = {
  capy: (d) => makeCapy({ body: d.model.body ?? CAPY_BODY, accent: d.model.accent ?? CAPY_ACCENT, hat: d.model.hat?.color ?? HAT }),
};
const SPECIES: Record<string, Species> = { shiba, axolotl, cat, frog, otter, beetle, red_panda: redPanda };
for (const [id, sp] of Object.entries(SPECIES)) {
  HERO_RECIPES[id] = (d) => buildMochi(sp, {
    body: d.model.body ?? CAPY_BODY, accent: d.model.accent ?? CAPY_ACCENT,
    hat: d.model.hat as { kind: string; color?: string } | undefined,
    extra: (d.model as { extra?: { kind: string; color?: string }[] }).extra,
  });
}

/** Enemy recipe registry. `variant` picks a colour from the data entry. */
const ENEMY_RECIPES: Record<string, (def: EnemyDef, variant: number) => Actor> = {
  spray_jelly: (d, v) => {
    const cols = d.model.colors ?? ['#37cfc6'];
    return makeSprayJelly(cols[v % cols.length] ?? '#37cfc6', d.radius);
  },
  goo_blob: (d) => makeGooBlob(d.model.colors?.[0] ?? '#4b2f6b', d.radius),
  trash_golem: (d) => makeTrashGolem(d.model.colors?.[0] ?? '#9aa1a8', d.radius),
  firecracker: (d) => makeFirecracker(d.model.colors?.[0] ?? '#d8312e', d.radius),
  aerosol_king: (d) => makeAerosolKing(d.model.colors?.[0] ?? '#b4693f', d.radius),
  sauce_bottle: (d) => makeSauceBottle(d.model.colors?.[0] ?? '#e2412b', d.radius),
  bun: (d) => makeBun(d.model.colors?.[0] ?? '#f3ece0', d.radius),
  concrete_snowman: (d) => makeConcreteSnowman(d.model.colors?.[0] ?? '#dfe8ee', d.radius),
  giant_pan: (d) => makeGiantPan(d.model.colors?.[0] ?? '#3a3532', d.radius),
};

/** Build a hero. Unknown recipes fall back to a Capy body that keeps the hero's hat colour. */
export function buildHero(def: HeroDef): Actor {
  const make = HERO_RECIPES[def.model.recipe];
  if (make) return make(def);
  return makeCapy({ body: CAPY_BODY, accent: CAPY_ACCENT, hat: def.model.hat?.color ?? HAT });
}

export function buildEnemy(def: EnemyDef | BossDef, variant: number): Actor {
  const make = ENEMY_RECIPES[def.model.recipe] ?? ENEMY_RECIPES.spray_jelly!;
  return make(def as EnemyDef, variant);
}
