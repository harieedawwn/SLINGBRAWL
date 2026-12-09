import { fillTemplate, type GameData } from '../../data';
import type { RelicView } from '../store';

/** Card text for a relic: name and rarity from data, description template filled from its params. */
export function relicView(data: GameData, id: string): RelicView {
  const d = data.relics.find((r) => r.id === id);
  if (!d) return { id, name: id, desc: '', rarity: 'common', rarityName: '' };
  return { id, name: d.name, desc: fillTemplate(d.desc, d.params), rarity: d.rarity, rarityName: data.rarities[d.rarity] };
}
