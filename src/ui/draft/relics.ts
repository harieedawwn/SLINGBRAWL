import { fillTemplate, type GameData } from '../../data';
import { t } from '../i18n';
import { stackedParams } from '../../core/relics/types';
import type { RelicView } from '../store';

/** Card text for a relic held `stacks` times: name and rarity from data, description filled from its stacked params. */
export function relicView(data: GameData, id: string, stacks = 1): RelicView {
  const d = data.relics.find((r) => r.id === id);
  if (!d) return { id, name: id, desc: '', rarity: 'common', rarityName: '', stacks };
  return {
    id, name: d.name, desc: fillTemplate(d.desc, stackedParams(d, Math.max(1, stacks))), rarity: d.rarity, rarityName: data.rarities[d.rarity],
    stacks, ...(d.synergy ? { synergy: d.synergy } : {}), ...(d.evolution ? { evo: true, rarityName: t('draft.evo') } : {}),
  };
}
