import type { BiomeDef } from '../../data';
import { buildSanThuong } from './san_thuong';
import { buildHemChaoNong } from './hem_chao_nong';
import { buildQuangTruongBang } from './quang_truong_bang';
import './hem_chao_nong/props';
import './quang_truong_bang/props';
import type { ArenaView } from './types';

/** Arena registry by biome `dressing`. Biomes without their own dressing yet use the rooftop. */
const ARENAS: Record<string, (b: BiomeDef) => ArenaView> = { rooftop: buildSanThuong, food_alley: buildHemChaoNong, ice_plaza: buildQuangTruongBang };

export function buildArena(biome: BiomeDef): ArenaView {
  return (ARENAS[biome.dressing ?? 'rooftop'] ?? buildSanThuong)(biome);
}
export type { ArenaView, BumperView } from './types';
