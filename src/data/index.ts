import balanceRaw from './balance.json';
import heroesRaw from './heroes.json';
import enemiesRaw from './enemies.json';
import bossesRaw from './bosses.json';
import biomesRaw from './biomes.json';
import achievementsRaw from './achievements.json';
import cosmeticsRaw from './cosmetics.json';
import relicsRaw from './relics.json';
import localeRaw from '../locales/vi.json';
import { crossCheck, DataError, validateFile, type GameData } from './schema';

export * from './schema';

export interface RawData {
  balance: unknown; heroes: unknown; enemies: unknown; bosses: unknown;
  biomes: unknown; relics: unknown; achievements: unknown; cosmetics: unknown; locale: unknown;
}

/** Validate raw JSON values and build typed game data. Throws DataError naming file / id / field. */
export function loadData(raw: RawData): GameData {
  const relics = validateFile('relics', raw.relics);
  const data: GameData = {
    balance: validateFile('balance', raw.balance),
    heroes: validateFile('heroes', raw.heroes).heroes,
    enemies: validateFile('enemies', raw.enemies).enemies,
    bosses: validateFile('bosses', raw.bosses).bosses,
    biomes: validateFile('biomes', raw.biomes).biomes,
    relics: relics.relics,
    achievements: validateFile('achievements', raw.achievements).achievements,
    cosmetics: validateFile('cosmetics', raw.cosmetics).cosmetics,
    rarities: relics.rarities,
    locale: validateFile('locale', raw.locale),
  };
  const errs = crossCheck(data);
  if (errs.length) throw new DataError(errs.join('\n'));
  return data;
}

export const RAW_DATA: RawData = {
  balance: balanceRaw, heroes: heroesRaw, enemies: enemiesRaw, bosses: bossesRaw,
  biomes: biomesRaw, relics: relicsRaw, achievements: achievementsRaw, cosmetics: cosmeticsRaw, locale: localeRaw,
};

let cached: GameData | undefined;
/** Validated data from the JSON files in src/data. Cached after the first call. */
export function getData(): GameData {
  return (cached ??= loadData(RAW_DATA));
}

const PLACEHOLDER = /\{([a-zA-Z0-9_]+)\}/g;

/** Names of the `{param}` placeholders used in a template. */
export function templateParams(template: string): string[] {
  return [...template.matchAll(PLACEHOLDER)].map((m) => m[1] as string);
}

/** Fill `{param}` placeholders from params. Unknown placeholders are left as they are. */
export function fillTemplate(template: string, params: Record<string, string | number | boolean> = {}): string {
  return template.replace(PLACEHOLDER, (whole, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : whole);
}
