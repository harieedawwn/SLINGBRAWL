import type { Combat } from '../../combat/combat';
import { numOf, type EnemyAI } from '../../enemies/ai';
import type { Body } from '../types';

/** Quảng Trường Băng rule `frozenEnemiesSlide`: a frozen enemy that gets knocked slides like a billiard ball and hurts whatever it hits. */
export function frozenSlideBonus(c: Combat, a: Body, sa: EnemyAI, b: Body, sb: EnemyAI): void {
  const rules = c.g.data.biomes.find((q) => q.id === c.g.biomeId)?.rules;
  if (!rules?.frozenEnemiesSlide) return;
  const fa = c.g.skills.isFrozen(a.id); const fb = c.g.skills.isFrozen(b.id);
  if (!fa && !fb) return;
  const dmg = numOf(rules.frozenSlideDmg, 20);
  // the frozen one is the sliding bullet: the other one eats the bonus (two frozen balls hurt each other)
  if (fa || !fb) c.hurt(b, sb, dmg, sa.knockShot, sa.knockChain, 'domino', false, b.x, b.z);
  if (fb || !fa) c.hurt(a, sa, dmg, sb.knockShot, sb.knockChain, 'domino', false, a.x, a.z);
}
