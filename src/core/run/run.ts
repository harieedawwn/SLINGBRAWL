import type { RelicDef } from '../../data/schema';
import { RelicEngine } from '../relics/engine';
import type { Game } from '../sim/game';
import { drawOffers, rerollCost } from './draft';
import { endlessHpMul } from './endless';
import { tierMods, type TierMods } from './tiers';
import { WaveDirector } from './director';
import { clearSave, SAVE_VERSION, writeSave, type RunSave, type RunStats, type SaveStore } from './save';

export type RunKind = 'normal' | 'chaos' | 'endless';
export type RunPhase = 'fight' | 'clear' | 'draft' | 'rest' | 'won' | 'lost';

const CLEAR_PAUSE = 1.3;

/**
 * One run through a biome: waves from biomes.json, draft after each enemy wave, boss wave, rest stop.
 * Pure core: the UI reads the fields and calls pick / reroll / skip / rest*; `version` bumps on every change.
 * Every run walks `balance.run.biomes` in order (the court is swapped after each Rest Stop, team HP, relics, coins
 * and boosts stay). Endless laps back to the first biome after the last one; Hỗn Loạn is a normal walk with the chaos rules.
 */
export class Run {
  phase: RunPhase = 'fight';
  waveIdx = 0;
  biomeIdx = 0;
  coins = 0;
  offers: string[] = [];
  rerolls = 0;
  /** Free rerolls left in this draft. */
  freeRerolls = 0;
  /** The draft on screen is the free biome-start gift (next step starts the wave, does not advance it). */
  private gift = false;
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
  /** Par bonus of the wave just cleared (null = no shots to spare). */
  parBonus: { spare: number; coins: number; boss: boolean } | null = null;
  /** Bumps when anything the UI shows changes. */
  version = 0;
  storage: SaveStore | undefined;
  readonly engine: RelicEngine;
  readonly director: WaveDirector;
  private clearT = 0;
  private needStart = true;
  private afterClear: 'draft' | 'rest' = 'draft';
  /** Biome this run starts in (the first one of the walk). */
  private entry: string;

  constructor(private readonly g: Game, startBiome: string) {
    this.entry = startBiome;
    this.biomeIdx = Math.max(0, g.bal.run.biomes.indexOf(startBiome));
    this.engine = new RelicEngine(g);
    this.engine.cap = g.bal.run.stackCap.normal;
    this.director = new WaveDirector(g);
    const ev = g.events;
    ev.on('kill', (e) => {
      const [a, b] = g.bal.run.coinsPerKill;
      const elite = e.elite ? g.bal.chaos.eliteCoinMul : 1;
      this.coins += Math.round(g.rng.range(a, b) * g.mods.coinMul * elite);
      if (e.elite && g.bal.chaos.eliteShots > 0) g.grantShot(e.x, e.z, g.bal.chaos.eliteShots);
      this.stats.kills++; this.bump();
    });
    ev.on('chain', (e) => { if (e.chain > this.stats.bestChain) { this.stats.bestChain = e.chain; this.bump(); } });
    g.hitMods.push((e) => {
      const pct = this.boost[e.heroId];
      return pct ? { mul: 1 + pct / 100 } : undefined;
    });
  }

  /** Court the run is on now. */
  get biomeId(): string { return this.g.biomeId; }
  private get biome() { return this.g.data.biomes.find((b) => b.id === this.biomeId)!; }
  /** Hỗn Loạn rules on (4 cards, 99 stacks, crowds, elites, cheaper shop). */
  get chaos(): boolean { return this.kind === 'chaos'; }
  private get shopPctMul(): number { return this.chaos ? 1 + this.g.bal.chaos.shopPct / 100 : 1; }
  private biomeLen(i: number): number { const id = this.g.bal.run.biomes[i]; return this.g.data.biomes.find((b) => b.id === id)?.waves.length ?? 0; }
  /** Waves in the current biome. */
  get biomeWaves(): number { return this.biome.waves.length; }
  /** Waves in one pass of this run (every biome). */
  get waveTotal(): number {
    return this.g.bal.run.biomes.reduce((n, _id, i) => n + this.biomeLen(i), 0);
  }
  /** Waves cleared so far in this pass (0-based position of the current wave). */
  get wavesDone(): number {
    let n = this.waveIdx;
    for (let i = 0; i < this.biomeIdx; i++) n += this.biomeLen(i);
    return n;
  }
  /** 1-based wave number across the whole run, laps included (what the snapshot shows). */
  get waveNo(): number { return (this.loop * this.g.bal.run.biomes.length + this.biomeIdx) * this.g.bal.run.wavesPerBiome + this.waveIdx + 1; }
  get mods(): TierMods { return tierMods(this.g.bal, this.tier); }
  get isBossWave(): boolean { return typeof this.biome.waves[this.waveIdx]?.boss === 'string'; }
  get rerollPrice(): number { return this.freeRerolls > 0 ? 0 : rerollCost(this.g.bal, this.rerolls, this.g.mods.rerollMul * this.shopPctMul); }
  get restPrice(): number { return Math.max(1, Math.round(this.g.bal.run.restStop.rareRelicCost * this.g.mods.shopMul * this.shopPctMul)); }
  /** Cards per draft of this mode. */
  get cards(): number { return this.g.bal.run.draft[this.chaos ? 'chaos' : 'normal'].cards; }
  get over(): boolean { return this.phase === 'won' || this.phase === 'lost'; }
  get relics(): readonly string[] { return this.engine.owned; }

  /** Pick the mode for the next run (call before `restart()` / `Game.reset()`). */
  setMode(kind: RunKind, tier = 0, entry?: string): void {
    this.kind = kind; this.tier = kind === 'normal' ? tier : 0;
    this.engine.cap = this.g.bal.run.stackCap[this.chaos ? 'chaos' : 'normal'];
    if (entry && this.g.data.biomes.some((b) => b.id === entry)) this.entry = entry;
  }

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

  /** Shots for the wave now: slot table of the mode (Chaos plugs in with P18), boss row picked by biome. */
  shotBudget(mode: 'normal' | 'chaos' = 'normal'): number {
    const t = this.g.bal.shots.budget[mode];
    if (this.isBossWave) return t.boss[Math.min(this.biomeIdx, t.boss.length - 1)] as number;
    return t.waves[Math.min(this.waveIdx, t.waves.length - 1)] as number;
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
    g.setBudget(this.shotBudget(this.chaos ? 'chaos' : 'normal') + g.mods.extraShots);
    this.phase = 'fight';
    if (tm.floorHazards && typeof base.boss !== 'string') this.dropHazards();
    this.director.start(spec, hpMul, this.chaos ? (g.bal.chaos.enemyMul[Math.min(this.biomeIdx, g.bal.chaos.enemyMul.length - 1)] as number) : 0);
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
    const spare = Math.max(0, g.charges);
    if (spare > 0) {
      const par = g.bal.shots.par;
      const coins = Math.round(spare * (this.isBossWave ? par.bossCoins : par.coins) * g.mods.coinMul);
      this.coins += coins;
      this.parBonus = { spare, coins, boss: this.isBossWave };
      g.events.emit('par', this.parBonus);
    } else this.parBonus = null;
    g.events.emit('waveEnd', { biome: this.biomeId, wave: this.waveNo });
    this.afterClear = this.isBossWave ? 'rest' : 'draft';
    this.phase = 'clear'; this.clearT = CLEAR_PAUSE;
    this.bump();
  }

  private enterDraft(): void {
    this.offers = this.withEvolution(drawOffers(this.relicDefs(), this.weights(), this.engine.maxed(), this.cards, this.g.rng));
    this.rerolls = this.mods.rerollsPerWave; this.drafts++;
    this.freeRerolls = this.g.bal.run.draft[this.chaos ? 'chaos' : 'normal'].freeRerolls + this.g.mods.freeRerolls;
    if (this.offers.length === 0) { this.nextWave(); return; }
    this.phase = 'draft';
    this.persist('draft'); this.bump();
  }

  /** Hỗn Loạn: an evolution whose pair is held takes the first card with high odds (seeded). */
  private withEvolution(offers: string[]): string[] {
    if (!this.chaos || offers.length === 0) return offers;
    const e = this.engine;
    const ready = this.relicDefs().filter((d) => d.evolution && !e.has(d.id) && d.evolution.needs.every((n) => e.stacksOf(n.id) >= n.n));
    if (ready.length === 0 || this.g.rng.next() * 100 >= this.g.bal.chaos.evolutionOfferPct) return offers;
    const evo = this.g.rng.pick(ready).id;
    return [evo, ...offers.filter((id) => id !== evo)].slice(0, this.cards);
  }

  private enterRest(): void {
    this.restOffer = drawOffers(this.relicDefs(), { common: 0, rare: 1, epic: 0 }, this.engine.maxed(), 1, this.g.rng, 'rare')[0] ?? '';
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
    this.leaveDraft();
    return true;
  }

  skip(): boolean {
    if (this.phase !== 'draft') return false;
    this.coins += this.g.bal.run.skipCoins;
    this.leaveDraft();
    return true;
  }

  private leaveDraft(): void {
    if (this.gift) { this.gift = false; this.startWave(); } else this.nextWave();
  }

  reroll(): boolean {
    if (this.phase !== 'draft') return false;
    const free = this.freeRerolls > 0;
    const cost = this.rerollPrice;
    if (this.coins < cost) return false;
    const full = this.engine.maxed(); const n = this.cards;
    const w = this.gift ? { ...this.weights(), epic: 0 } : this.weights();
    let next = drawOffers(this.relicDefs(), w, [...full, ...this.offers], n, this.g.rng);
    if (next.length < n) next = drawOffers(this.relicDefs(), w, full, n, this.g.rng);
    if (next.length === 0) return false;
    if (!this.gift) next = this.withEvolution(next);
    if (free) this.freeRerolls--; else { this.coins -= cost; this.rerolls++; }
    this.offers = next;
    if (!this.gift) this.persist('draft');
    this.bump();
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
    const list = this.g.bal.run.biomes;
    if (this.biomeIdx + 1 < list.length) { this.enterBiome(this.biomeIdx + 1); return; }
    // After the last biome: Endless laps back to the first one with tougher enemies, anything else is won.
    if (this.kind === 'endless') { this.loop++; this.enterBiome(0); return; }
    this.finish('won');
  }

  /** Move the run to biome `idx` of the walk: new court, same team, relics, coins and boosts. */
  private enterBiome(idx: number): void {
    this.biomeIdx = idx; this.waveIdx = 0;
    this.g.loadBiome(this.g.bal.run.biomes[idx] as string);
    if (this.g.mods.giftPicks > 0) {
      const offers = drawOffers(this.relicDefs(), { ...this.weights(), epic: 0 }, this.engine.maxed(), this.cards, this.g.rng);
      if (offers.length > 0) {
        this.offers = offers; this.gift = true; this.phase = 'draft'; this.bump();
        this.freeRerolls = this.g.bal.run.draft[this.chaos ? 'chaos' : 'normal'].freeRerolls + this.g.mods.freeRerolls;
        return;
      }
    }
    this.startWave();
  }

  // ---------- save / restart ----------

  private persist(phase: 'fight' | 'draft' | 'rest'): void {
    if (!this.storage || this.kind !== 'normal') return;
    const g = this.g;
    const s: RunSave = {
      version: SAVE_VERSION, seed: g.seed, squad: [...g.squadIds], biome: this.biomeId, waveIdx: this.waveIdx, phase,
      coins: this.coins, relics: [...this.engine.owned], stacks: Object.fromEntries(this.engine.owned.map((id) => [id, this.engine.stacksOf(id)])), boost: { ...this.boost }, hp: g.team.hp,
      offers: [...this.offers], rerolls: this.rerolls, restOffer: this.restOffer, drafts: this.drafts, stats: { ...this.stats }, tier: this.tier,
      biomeIdx: this.biomeIdx,
    };
    writeSave(this.storage, s);
  }

  /** Put a saved run back. Call right after the game is built with the saved squad and seed. */
  restore(s: RunSave): void {
    const g = this.g;
    this.engine.clear();
    this.kind = 'normal'; this.tier = typeof s.tier === 'number' ? s.tier : 0;
    this.engine.cap = g.bal.run.stackCap.normal;
    for (const id of s.relics) for (let i = s.stacks?.[id] ?? 1; i > 0; i--) this.engine.add(id);
    // Saves from before the biome walk have no biomeIdx: it is where their biome sits in the list.
    const list = g.bal.run.biomes;
    const at = typeof s.biomeIdx === 'number' ? s.biomeIdx : list.indexOf(s.biome);
    this.biomeIdx = Math.max(0, Math.min(at, list.length - 1)); this.loop = 0;
    this.entry = list[0] ?? this.entry;
    if (g.biomeId !== s.biome) g.loadBiome(s.biome);
    this.waveIdx = Math.max(0, Math.min(s.waveIdx, this.biomeWaves - 1));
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
    this.phase = 'fight'; this.waveIdx = 0; this.coins = 0; this.offers = []; this.rerolls = 0; this.freeRerolls = 0; this.gift = false;
    this.restOffer = ''; this.drafts = 0; this.loop = 0; this.boost = {}; this.stats = { kills: 0, bestChain: 1, time: 0 };
    this.director.active = false; this.needStart = true; this.clearT = 0;
    this.biomeIdx = Math.max(0, this.g.bal.run.biomes.indexOf(this.entry));
    if (this.g.biomeId !== this.entry) this.g.loadBiome(this.entry);
    if (this.storage) clearSave(this.storage);
    this.bump();
  }
}
