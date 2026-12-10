import type { RelicDef } from '../../data/schema';
import { RelicEngine } from '../relics/engine';
import type { Game } from '../sim/game';
import { drawOffers, rerollCost } from './draft';
import { endlessHpMul } from './endless';
import { tierMods, type TierMods } from './tiers';
import { WaveDirector } from './director';
import { clearSave, SAVE_VERSION, writeSave, type RunSave, type RunStats, type SaveStore } from './save';

export type RunKind = 'normal' | 'daily' | 'endless';
export type RunPhase = 'fight' | 'clear' | 'draft' | 'rest' | 'won' | 'lost';

const CLEAR_PAUSE = 1.3;

/**
 * One run through a biome: waves from biomes.json, draft after each enemy wave, boss wave, rest stop.
 * Pure core: the UI reads the fields and calls pick / reroll / skip / rest*; `version` bumps on every change.
 * P06 plays one biome; moving on to the next biome arrives with the other arenas (P08/P09).
 */
export class Run {
  phase: RunPhase = 'fight';
  waveIdx = 0;
  biomeIdx = 0;
  coins = 0;
  offers: string[] = [];
  rerolls = 0;
  /** The rare relic on sale at the rest stop ('' = none left). */
  restOffer = '';
  drafts = 0;
  boost: Record<string, number> = {};
  stats: RunStats = { kills: 0, bestChain: 1, time: 0 };
  /** Which mode this run plays; set before `restart()`. Only 'normal' runs are saved. */
  kind: RunKind = 'normal';
  tier = 0;
  /** Endless: laps completed. */
  loop = 0;
  /** Bumps when anything the UI shows changes. */
  version = 0;
  storage: SaveStore | undefined;
  readonly engine: RelicEngine;
  readonly director: WaveDirector;
  private clearT = 0;
  private needStart = true;
  private afterClear: 'draft' | 'rest' = 'draft';

  constructor(private readonly g: Game, readonly biomeId: string) {
    this.engine = new RelicEngine(g);
    this.director = new WaveDirector(g);
    const ev = g.events;
    ev.on('kill', () => {
      const [a, b] = g.bal.run.coinsPerKill;
      this.coins += Math.round(g.rng.range(a, b) * g.mods.coinMul);
      this.stats.kills++; this.bump();
    });
    ev.on('chain', (e) => { if (e.chain > this.stats.bestChain) { this.stats.bestChain = e.chain; this.bump(); } });
    g.hitMods.push((e) => {
      const pct = this.boost[e.heroId];
      return pct ? { mul: 1 + pct / 100 } : undefined;
    });
  }

  private get biome() { return this.g.data.biomes.find((b) => b.id === this.biomeId)!; }
  get waveTotal(): number { return this.biome.waves.length; }
  /** 1-based wave number across the run (what the HUD and snapshot show). */
  get waveNo(): number { return (this.biomeIdx + this.loop) * this.g.bal.run.wavesPerBiome + this.waveIdx + 1; }
  get mods(): TierMods { return tierMods(this.g.bal, this.tier); }
  get isBossWave(): boolean { return typeof this.biome.waves[this.waveIdx]?.boss === 'string'; }
  get rerollPrice(): number { return rerollCost(this.g.bal, this.rerolls, this.g.mods.rerollMul); }
  get restPrice(): number { return this.g.bal.run.restStop.rareRelicCost; }
  get over(): boolean { return this.phase === 'won' || this.phase === 'lost'; }
  get relics(): readonly string[] { return this.engine.owned; }

  /** Pick the mode for the next run (call before `restart()` / `Game.reset()`). */
  setMode(kind: RunKind, tier = 0): void { this.kind = kind; this.tier = kind === 'normal' ? tier : 0; }

  private bump(): void { this.version++; }
  private weights() { const w = this.g.bal.run.rarityWeights; return w[this.biomeId] ?? w[this.g.bal.run.biomes[0] as string] as { common: number; rare: number; epic: number }; }
  private relicDefs(): readonly RelicDef[] { return this.g.data.relics; }

  // ---------- flow ----------

  update(dt: number): void {
    const g = this.g;
    if (this.over) return;
    if (g.combat?.over) { this.finish('lost'); return; }
    if (this.phase === 'fight') {
      if (this.needStart) { this.needStart = false; this.startWave(); }
      this.stats.time += dt;
      this.director.update(dt);
      if (this.director.done) this.waveCleared();
    } else if (this.phase === 'clear') {
      this.clearT -= dt;
      if (this.clearT <= 0) { if (this.afterClear === 'rest') this.enterRest(); else this.enterDraft(); }
    }
  }

  private startWave(): void {
    const g = this.g;
    const base = this.biome.waves[this.waveIdx] ?? {};
    const rs = g.bal.run.hpScale;
    const tm = this.mods;
    const hpMul = (1 + rs.perBiome * this.biomeIdx) * (1 + rs.perWave * this.waveIdx) * (1 + tm.enemyHpPct / 100) * endlessHpMul(g.bal, this.loop);
    const spec = this.tierSpec(base, tm);
    const c = g.combat;
    if (c) { c.telegraphMul = Math.max(0.2, 1 + tm.telegraphPct / 100); c.walkMul = 1 + tm.enemyWalkPct / 100; c.dmgMul = 1 + tm.enemyDmgPct / 100; }
    g.charges = g.bal.charges.max; g.chargeProgress = 0;
    this.phase = 'fight';
    if (tm.floorHazards && typeof base.boss !== 'string') this.dropHazards();
    this.director.start(spec, hpMul);
    this.persist('fight');
    g.events.emit('waveStart', { biome: this.biomeId, wave: this.waveNo });
    this.bump();
  }

  /** Tier 9: a few spicy puddles on the court for the wave (seeded, so a replay matches). */
  private dropHazards(): void {
    const g = this.g;
    for (let i = 0; i < 2; i++) {
      const r = 1.1;
      g.addZone({ kind: 'hot_sauce', x: g.rng.range(-g.world.w / 2 + 3, g.world.w / 2 - r), z: g.rng.range(-g.world.d / 2 + r, g.world.d / 2 - r), r, speedMul: 1, frictionMul: 1, life: 40, dps: 4 });
    }
  }

  /** Extra enemies and boss escorts from the tier. */
  private tierSpec(base: Record<string, string | number>, tm: TierMods): Record<string, string | number> {
    const spec = { ...base };
    const ids = this.g.data.enemies.filter((e) => e.from === this.biomeId).map((e) => e.id);
    if (typeof spec.boss === 'string') {
      if (tm.bossSummons && ids[0]) spec[ids[0]] = 2;
    } else if (tm.extraEnemyPerWave > 0) {
      const top = Object.keys(spec).sort((a, b) => Number(spec[b]) - Number(spec[a]) || a.localeCompare(b))[0] ?? ids[0];
      if (top) spec[top] = Number(spec[top] ?? 0) + tm.extraEnemyPerWave;
    }
    return spec;
  }

  private waveCleared(): void {
    const g = this.g;
    this.director.active = false;
    if (this.isBossWave) this.coins += Math.round(g.bal.run.coinsBoss * g.mods.coinMul);
    g.events.emit('waveEnd', { biome: this.biomeId, wave: this.waveNo });
    this.afterClear = this.isBossWave ? 'rest' : 'draft';
    this.phase = 'clear'; this.clearT = CLEAR_PAUSE;
    this.bump();
  }

  private enterDraft(): void {
    this.offers = drawOffers(this.relicDefs(), this.weights(), this.engine.owned, 3, this.g.rng);
    this.rerolls = this.mods.rerollsPerWave; this.drafts++;
    if (this.offers.length === 0) { this.nextWave(); return; }
    this.phase = 'draft';
    this.persist('draft'); this.bump();
  }

  private enterRest(): void {
    this.restOffer = drawOffers(this.relicDefs(), { common: 0, rare: 1, epic: 0 }, this.engine.owned, 1, this.g.rng, 'rare')[0] ?? '';
    this.phase = 'rest';
    this.persist('rest'); this.bump();
  }

  private nextWave(): void { this.waveIdx++; this.startWave(); }

  private finish(p: 'won' | 'lost'): void {
    this.phase = p;
    if (this.storage) clearSave(this.storage);
    this.bump();
  }

  // ---------- draft ----------

  pick(id: string): boolean {
    if (this.phase !== 'draft' || !this.offers.includes(id)) return false;
    this.engine.add(id);
    this.nextWave();
    return true;
  }

  skip(): boolean {
    if (this.phase !== 'draft') return false;
    this.coins += this.g.bal.run.skipCoins;
    this.nextWave();
    return true;
  }

  reroll(): boolean {
    if (this.phase !== 'draft') return false;
    const cost = this.rerollPrice;
    if (this.coins < cost) return false;
    const owned = this.engine.owned;
    let next = drawOffers(this.relicDefs(), this.weights(), [...owned, ...this.offers], 3, this.g.rng);
    if (next.length < 3) next = drawOffers(this.relicDefs(), this.weights(), owned, 3, this.g.rng);
    if (next.length === 0) return false;
    this.coins -= cost; this.rerolls++; this.offers = next;
    this.persist('draft'); this.bump();
    return true;
  }

  // ---------- rest stop ----------

  restHeal(): boolean {
    if (this.phase !== 'rest') return false;
    const t = this.g.team;
    const pct = Math.max(0, this.g.bal.run.restStop.healPct + this.mods.waveHealPct);
    t.hp = Math.min(t.max, t.hp + Math.round((t.max * pct) / 100));
    this.finishRest();
    return true;
  }

  restBuy(): boolean {
    if (this.phase !== 'rest' || !this.restOffer || this.coins < this.restPrice) return false;
    this.coins -= this.restPrice;
    this.engine.add(this.restOffer);
    this.finishRest();
    return true;
  }

  restBoost(heroId: string): boolean {
    if (this.phase !== 'rest' || !this.g.heroBody(heroId)) return false;
    this.boost[heroId] = (this.boost[heroId] ?? 0) + this.g.bal.run.restStop.heroDmgPct;
    this.finishRest();
    return true;
  }

  private finishRest(): void {
    // One arena per run: a normal or daily run is won at the first Rest Stop; Endless laps the arena with tougher enemies.
    if (this.kind === 'endless') { this.loop++; this.waveIdx = 0; this.startWave(); return; }
    this.finish('won');
  }

  // ---------- save / restart ----------

  private persist(phase: 'fight' | 'draft' | 'rest'): void {
    if (!this.storage || this.kind !== 'normal') return;
    const g = this.g;
    const s: RunSave = {
      version: SAVE_VERSION, seed: g.seed, squad: [...g.squadIds], biome: this.biomeId, waveIdx: this.waveIdx, phase,
      coins: this.coins, relics: [...this.engine.owned], boost: { ...this.boost }, hp: g.team.hp,
      offers: [...this.offers], rerolls: this.rerolls, restOffer: this.restOffer, drafts: this.drafts, stats: { ...this.stats }, tier: this.tier,
    };
    writeSave(this.storage, s);
  }

  /** Put a saved run back. Call right after the game is built with the saved squad and seed. */
  restore(s: RunSave): void {
    const g = this.g;
    this.engine.clear();
    this.kind = 'normal'; this.tier = typeof s.tier === 'number' ? s.tier : 0;
    for (const id of s.relics) this.engine.add(id);
    this.waveIdx = Math.max(0, Math.min(s.waveIdx, this.waveTotal - 1));
    this.coins = s.coins; this.boost = { ...s.boost }; this.stats = { ...s.stats };
    this.drafts = s.drafts; this.rerolls = s.rerolls; this.offers = [...s.offers]; this.restOffer = s.restOffer;
    g.team.hp = Math.max(1, Math.min(g.team.max, s.hp));
    g.rng.state = (s.seed + this.waveIdx * 7919 + s.drafts * 131) >>> 0;
    if (s.phase === 'fight') { this.phase = 'fight'; this.needStart = true; }
    else if (s.phase === 'draft' && this.offers.length) { this.phase = 'draft'; this.needStart = false; }
    else if (s.phase === 'rest') { this.phase = 'rest'; this.needStart = false; }
    else { this.phase = 'fight'; this.needStart = true; }
    this.bump();
  }

  /** New run on the same court. */
  restart(): void {
    this.engine.clear();
    this.phase = 'fight'; this.waveIdx = 0; this.biomeIdx = 0; this.coins = 0; this.offers = []; this.rerolls = 0;
    this.restOffer = ''; this.drafts = 0; this.loop = 0; this.boost = {}; this.stats = { kills: 0, bestChain: 1, time: 0 };
    this.director.active = false; this.needStart = true; this.clearT = 0;
    if (this.storage) clearSave(this.storage);
    this.bump();
  }
}
