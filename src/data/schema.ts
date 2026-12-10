import { z } from 'zod';

const num = z.number().finite();
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'phải là màu #rrggbb');
const params = z.record(z.string(), z.union([z.number(), z.string(), z.boolean()]));
const range = z.tuple([num, num]);
const shotTable = z.object({ waves: z.array(z.number().int().positive()).min(1), boss: z.array(z.number().int().positive()).min(1) });

// ---------- balance ----------
export const BalanceSchema = z.object({
  version: z.literal(2),
  physics: z.object({
    substepHz: num.positive(),
    drag: z.object({ a: num, b: num }),
    enemyDrag: z.object({ a: num, b: num }),
    vStop: num,
    maxSpeed: num.positive(),
    restitution: z.object({
      wall: num, heroHero: num, heroEnemy: num, enemyEnemy: num, enemyWall: num,
    }),
    carryMin: num.min(0).max(1),
    heroRadius: num.positive(),
    heroMass: num.positive(),
  }),
  aim: z.object({
    pickRadiusPx: num, pickRadiusMinPx: num,
    pullMin: num, pullMax: num, launchMin: num, launchMax: num,
    previewBase: num, previewPerPower: num, previewBounces: num,
  }),
  time: z.object({
    slowmoScale: num.positive().max(1), slowmoMaxReal: num, slowmoLerp: num,
    hitStop: z.object({ enemy: num, ally: num, big: num, interrupt: num, teamHit: num }),
  }),
  shake: z.object({ enemy: num, ally: num, big: num, wallSlam: num, teamHit: num }),
  shots: z.object({
    sandbox: z.number().int().positive(),
    budget: z.object({ normal: shotTable, chaos: shotTable }),
    refund: z.object({ chainAt: z.number().int().positive(), killsAt: z.number().int().positive(), perShotCap: z.number().int().positive() }),
    par: z.object({ coins: num, bossCoins: num, countUp: num.positive() }),
    overdraft: z.object({ pct: z.array(num.positive()).min(1) }),
  }),
  idle: z.object({ after: num.positive(), walkMul: num.positive(), rangeMul: num.positive() }),
  shot: z.object({ maxTime: num.positive(), maxBounces: z.number().int().positive(), overtimeDrag: num.positive() }),
  chain: z.object({
    minRelSpeed: num, pairCooldown: num, bonus: z.array(num).min(2), breakShieldAt: z.number().int().positive(),
  }),
  combat: z.object({
    dmgPerSpeed: num, minImpact: num, critMul: num,
    interrupt: z.object({ minImpact: num, stun: num }),
    recoverVulnPct: num, heroIframes: num, knockTime: num,
    wallSlam: z.object({ minSpeed: num, base: num, perSpeed: num }),
    domino: z.object({ minSpeed: num, base: num, perSpeed: num }),
  }),
  run: z.object({
    biomes: z.array(z.string()).min(1),
    wavesPerBiome: z.number().int().positive(),
    maxEnemiesOnCourt: z.number().int().positive(),
    hpScale: z.object({ perBiome: num, perWave: num }),
    coinsPerKill: range, coinsBoss: num,
    reroll: z.object({ base: num, step: num }),
    skipCoins: num,
    rarityWeights: z.record(z.string(), z.object({ common: num, rare: num, epic: num })),
    restStop: z.object({ healPct: num, rareRelicCost: num, heroDmgPct: num }),
    /** Max stacks of one relic per mode. */
    stackCap: z.object({ normal: z.number().int().positive(), chaos: z.number().int().positive() }),
    /** Draft size and free rerolls per mode. */
    draft: z.object({
      normal: z.object({ cards: z.number().int().positive(), freeRerolls: z.number().int().nonnegative() }),
      chaos: z.object({ cards: z.number().int().positive(), freeRerolls: z.number().int().nonnegative() }),
    }),
  }),
  chaos: z.object({
    /** Enemy count multiplier per biome (index = biome). */
    enemyMul: z.array(num).min(1), pulses: z.number().int().positive(), pulseAt: num,
    eliteChance: num, eliteSizePct: num, eliteHpPct: num, eliteCoinMul: num, eliteShots: z.number().int().nonnegative(),
    shopPct: num, evolutionOfferPct: num,
  }),
  meta: z.object({
    gacha: z.object({ single: num, five: num, duplicateRefund: num, weights: z.object({ common: num, rare: num, epic: num }) }),
    endlessHpPerLoop: num,
    tierXuPct: num,
    tiers: z.array(z.object({ tier: z.number().int() }).passthrough()),
  }),
});

// ---------- heroes ----------
const Skill = z.object({ effect: z.string().min(1), params, desc: z.string().min(1) });
const Model = z.object({
  recipe: z.string().min(1),
  body: hex.optional(),
  accent: hex.optional(),
  hat: z.object({ kind: z.string(), color: hex.optional() }).optional(),
  extra: z.array(z.object({ kind: z.string(), color: hex.optional() }).passthrough()).optional(),
}).passthrough();
export const HeroSchema = z.object({
  id: z.string().min(1), name: z.string().min(1), species: z.string(), role: z.string(),
  starter: z.boolean(),
  unlock: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('beat_boss'), boss: z.string() }),
    z.object({ kind: z.literal('reach_chain'), chain: z.number().int().positive() }),
  ]).optional(),
  stats: z.object({ hp: num.positive(), mass: num.positive(), bounce: num.positive(), speed: num.positive(), dmgMul: num.positive().optional() }),
  weak: z.string().min(1).optional(), weight: z.string().min(1).optional(),
  model: Model, launch: Skill, bump: Skill, blurb: z.string(),
});
export const HeroesFileSchema = z.object({ version: z.literal(2), heroes: z.array(HeroSchema).min(1) });

// ---------- enemies ----------
const Attack = z.object({
  kind: z.enum(['dash', 'spit', 'burst', 'fuse']),
  telegraph: num.positive(),
  recover: num.optional(),
  cooldown: range.optional(),
}).passthrough();
export const EnemySchema = z.object({
  id: z.string().min(1), name: z.string().min(1), from: z.string(),
  hp: num.positive(), radius: num.positive(), mass: num.positive(), walk: num.min(0), range: num.min(0),
  traits: z.record(z.string(), z.unknown()).optional(),
  /** Elites always show their mini HP bar. */
  elite: z.boolean().optional(),
  model: z.object({ recipe: z.string(), colors: z.array(hex).optional() }).passthrough(),
  attack: Attack,
});
export const EnemiesFileSchema = z.object({ version: z.literal(2), enemies: z.array(EnemySchema).min(1) });

// ---------- bosses ----------
const BossAttack = z.object({
  kind: z.enum(['spit_puddles', 'summon', 'roll', 'fire_lanes', 'spin_pull_blast', 'throw_ice_blocks', 'ice_armor']),
  telegraph: num.optional(),
  cooldown: num.optional(),
}).passthrough();
export const BossSchema = z.object({
  id: z.string().min(1), name: z.string().min(1), biome: z.string(), intro: z.string().optional(),
  hp: num.positive(), radius: num.positive(), mass: num.positive(), walk: num.min(0),
  model: z.object({ recipe: z.string() }).passthrough(),
  phases: z.array(z.object({ untilHpPct: num.min(0).max(100), attacks: z.array(BossAttack).min(1) })).min(1),
});
export const BossesFileSchema = z.object({ version: z.literal(2), bosses: z.array(BossSchema).min(1) });

// ---------- biomes ----------
const Bumper = z.object({
  kind: z.string(), x: num, z: num, r: num.positive(), boost: num.positive(),
});
const Zone = z.object({
  kind: z.string(), r: num.positive(),
  x: num.optional(), z: num.optional(), random: z.number().int().positive().optional(),
  speedMul: num.optional(), frictionMul: num.optional(),
}).passthrough();
export const BiomeSchema = z.object({
  id: z.string().min(1), name: z.string().min(1), boss: z.string(),
  arena: z.object({ w: num.positive(), d: num.positive() }),
  friction: num.positive(),
  bumpers: z.array(Bumper), zones: z.array(Zone),
  rules: z.record(z.string(), z.unknown()).optional(),
  waves: z.array(z.record(z.string(), z.string().or(num))).min(1),
  dressing: z.string(),
  palette: z.object({ floor: hex, lines: z.array(hex), sky: z.array(hex) }),
});
export const BiomesFileSchema = z.object({ version: z.literal(2), biomes: z.array(BiomeSchema).min(1) });

// ---------- achievements ----------
export const AchievementSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Template; `{n}` is filled from `n`. */
  desc: z.string().min(1),
  kind: z.enum(['kills_total', 'best_chain', 'boss', 'relics_seen', 'wall_slams', 'interrupts', 'runs', 'revives', 'chaos_runs', 'chaos_wins', 'elites', 'max_stack', 'evolutions']),
  n: z.number().int().min(1),
  /** Only for kind `boss`: the boss to beat. */
  boss: z.string().optional(),
});
export const AchievementsFileSchema = z.object({ version: z.literal(2), achievements: z.array(AchievementSchema).min(1) });

// ---------- relics ----------
export const RelicSchema = z.object({
  id: z.string().min(1), name: z.string().min(1),
  rarity: z.enum(['common', 'rare', 'epic']),
  hook: z.enum(['passive', 'onLaunch', 'onWallBounce', 'onTireBounce', 'onAllyBump', 'onEnemyHit', 'onEnemyKill',
    'onInterrupt', 'onWallSlam', 'onWaveStart', 'onWaveEnd', 'onTeamDown']),
  effect: z.string().min(1), params, desc: z.string().min(1),
  group: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  /** Param keys that grow linearly with the number of stacks (the rest stay as written). */
  scale: z.array(z.string()).default([]),
  /** Name of the relic it combines with ("Cộng hưởng: …"). */
  synergy: z.string().optional(),
  /** Synergy evolution: offered (Hỗn Loạn) once every listed relic is held with at least `n` stacks. */
  evolution: z.object({ needs: z.array(z.object({ id: z.string(), n: z.number().int().positive() })).min(2) }).optional(),
});
export const RelicsFileSchema = z.object({
  version: z.literal(2),
  rarities: z.object({ common: z.string(), rare: z.string(), epic: z.string() }),
  relics: z.array(RelicSchema).min(1),
});

// ---------- cosmetics ----------
export const CosmeticSchema = z.object({
  id: z.string().min(1), name: z.string().min(1), blurb: z.string().min(1),
  cat: z.enum(['hat', 'trail', 'impact']),
  rarity: z.enum(['common', 'rare', 'epic']),
  params,
});
export const CosmeticsFileSchema = z.object({ version: z.literal(1), cosmetics: z.array(CosmeticSchema).min(1) });
export type CosmeticDef = z.infer<typeof CosmeticSchema>;

// ---------- locale ----------
export type LocaleTree = { [k: string]: string | string[] | LocaleTree };
export const LocaleSchema: z.ZodType<LocaleTree> = z.lazy(() =>
  z.record(z.string(), z.union([z.string(), z.array(z.string()), LocaleSchema])));

// ---------- whole game data ----------
export const DATA_FILES = ['balance', 'heroes', 'enemies', 'bosses', 'biomes', 'relics', 'achievements', 'cosmetics', 'locale'] as const;
export type DataFile = (typeof DATA_FILES)[number];

export type Balance = z.infer<typeof BalanceSchema>;
export type HeroDef = z.infer<typeof HeroSchema>;
export type EnemyDef = z.infer<typeof EnemySchema>;
export type BossDef = z.infer<typeof BossSchema>;
export type BiomeDef = z.infer<typeof BiomeSchema>;
export type BumperDef = z.infer<typeof Bumper>;
export type ZoneDef = z.infer<typeof Zone>;
export type AchievementDef = z.infer<typeof AchievementSchema>;
export type RelicDef = z.infer<typeof RelicSchema>;
export type SkillDef = z.infer<typeof Skill>;

export interface GameData {
  balance: Balance;
  heroes: HeroDef[];
  enemies: EnemyDef[];
  bosses: BossDef[];
  biomes: BiomeDef[];
  relics: RelicDef[];
  achievements: AchievementDef[];
  cosmetics: CosmeticDef[];
  rarities: Record<'common' | 'rare' | 'epic', string>;
  locale: LocaleTree;
}

const FILE_SCHEMAS = {
  balance: BalanceSchema, heroes: HeroesFileSchema, enemies: EnemiesFileSchema,
  bosses: BossesFileSchema, biomes: BiomesFileSchema, relics: RelicsFileSchema, achievements: AchievementsFileSchema, cosmetics: CosmeticsFileSchema, locale: LocaleSchema,
} as const;

/** Thrown with the file, entry id and field name of the first problems found. */
export class DataError extends Error {}

function entryId(raw: unknown, path: PropertyKey[]): string {
  // path like ['heroes', 2, 'launch', 'params'] -> use the id of heroes[2] when it exists
  if (path.length >= 2 && typeof path[1] === 'number' && raw && typeof raw === 'object') {
    const list = (raw as Record<string, unknown>)[String(path[0])];
    const item = Array.isArray(list) ? list[path[1]] : undefined;
    if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
      return (item as { id: string }).id;
    }
    return `#${path[1]}`;
  }
  return '-';
}

export function validateFile<K extends DataFile>(file: K, raw: unknown): z.infer<(typeof FILE_SCHEMAS)[K]> {
  const res = FILE_SCHEMAS[file].safeParse(raw);
  if (res.success) return res.data as z.infer<(typeof FILE_SCHEMAS)[K]>;
  const lines = res.error.issues.slice(0, 8).map((i) => {
    const id = entryId(raw, i.path);
    const field = i.path.slice(2).join('.') || i.path.join('.') || '(gốc)';
    return `[${file}] mục "${id}" · trường "${field}": ${i.message}`;
  });
  throw new DataError(lines.join('\n'));
}

/** Cross-file checks that zod alone cannot express. Returns a list of problems (empty = ok). */
export function crossCheck(d: GameData): string[] {
  const errs: string[] = [];
  const dup = (file: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errs.push(`[${file}] id trùng: "${id}"`);
      seen.add(id);
    }
  };
  dup('heroes', d.heroes.map((h) => h.id));
  dup('enemies', d.enemies.map((e) => e.id));
  dup('bosses', d.bosses.map((b) => b.id));
  dup('biomes', d.biomes.map((b) => b.id));
  dup('relics', d.relics.map((r) => r.id));
  dup('achievements', d.achievements.map((a) => a.id));
  dup('cosmetics', d.cosmetics.map((c) => c.id));
  for (const a of d.achievements) {
    if (a.kind === 'boss' && !d.bosses.some((b) => b.id === a.boss)) errs.push(`[achievements] mục "${a.id}" · trường "boss": không có boss "${a.boss ?? ''}"`);
  }
  const enemyIds = new Set(d.enemies.map((e) => e.id));
  const bossIds = new Set(d.bosses.map((b) => b.id));
  const biomeIds = new Set(d.biomes.map((b) => b.id));
  for (const id of d.balance.run.biomes) {
    if (!biomeIds.has(id)) errs.push(`[balance] run.biomes: không có biome "${id}"`);
  }
  for (const b of d.biomes) {
    if (!bossIds.has(b.boss)) errs.push(`[biomes] mục "${b.id}" · trường "boss": không có boss "${b.boss}"`);
    b.waves.forEach((w, i) => {
      for (const [k, v] of Object.entries(w)) {
        if (k === 'boss') {
          if (!bossIds.has(String(v))) errs.push(`[biomes] mục "${b.id}" · wave ${i + 1}: không có boss "${v}"`);
        } else if (!enemyIds.has(k)) {
          errs.push(`[biomes] mục "${b.id}" · wave ${i + 1}: không có quái "${k}"`);
        }
      }
    });
  }
  for (const b of d.bosses) {
    if (!biomeIds.has(b.biome)) errs.push(`[bosses] mục "${b.id}" · trường "biome": không có biome "${b.biome}"`);
  }
  for (const e of d.enemies) {
    if (!biomeIds.has(e.from)) errs.push(`[enemies] mục "${e.id}" · trường "from": không có biome "${e.from}"`);
  }
  for (const h of d.heroes) {
    if (h.unlock?.kind === 'beat_boss' && !bossIds.has(h.unlock.boss)) {
      errs.push(`[heroes] mục "${h.id}" · trường "unlock.boss": không có boss "${h.unlock.boss}"`);
    }
  }
  return errs;
}
