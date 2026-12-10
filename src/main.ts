import { h, render } from 'preact';
import './ui/styles.css';
import { createGame } from './core/sim';
import { dailyScore, dailySpec, dateKey, endlessScore, endlessUnlocked, Meta, Profile, readSave, tierSelectable, type RunMode, type SaveStore } from './core/run';
import { Rng } from './core/sim';
import { getData } from './data';
import { Sfx, bindAudio } from './audio';
import { Boot } from './platform/boot';
import { enterFullscreen, fullscreenSupported, isFullscreen, onFullscreenChange } from './platform/fullscreen';
import { needsRotate, onRotateChange } from './platform/orientation';
import { onInstallable, promptInstall, registerSW } from './platform/pwa';
import { onSettings, settings, updateSettings } from './platform/settings';
import { App } from './ui/app';
import type { MenuActions } from './ui/screens/menu';
import { FxLayer } from './ui/fx';
import { t, tList } from './ui/i18n';
import { mountDevSquad, readSquad } from './ui/devsquad';
import { relicView } from './ui/draft/relics';
import { EMPTY_DEX, EMPTY_PROFILE, EMPTY_RUN, Store, type BossView, type DexItem, type ProfileView, type RosterItem, type RunView, type Screen } from './ui/store';
import { fillTemplate } from './data';
import { Tutorial } from './ui/tutorial';
import type { HudRefs } from './ui/hud';
import { Input } from './view3d/input';
import { bindJuice } from './view3d/juice';
import { bindCombatFx } from './view3d/vfx/combat';
import { SkillFx } from './view3d/vfx/skills';
import { View } from './view3d/view';

/** QA-3: no WebGL (hardware acceleration off): explain and offer a reload instead of a blank screen. */
function showGpuFail(app: HTMLElement, err: unknown): void {
  console.warn('[gpu]', err);
  app.replaceChildren();
  const box = document.createElement('div'); box.className = 'gpu-fail'; box.setAttribute('role', 'alert');
  const title = document.createElement('h1'); title.textContent = t('gpu.title');
  const body = document.createElement('p'); body.textContent = t('gpu.body');
  const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = t('gpu.reload');
  btn.addEventListener('click', () => location.reload());
  box.append(title, body, btn); app.append(box);
}

Boot.guard(() => {
  if (new URLSearchParams(location.search).has('lineup')) {
    const c = document.getElementById('c') as HTMLCanvasElement;
    void import('./ui/portraits/lineup').then((m) => m.runLineup(c, getData()));
    return;
  }
  registerSW();
  const data = getData();
  const bal = data.balance;
  // ?biome=<id> starts the run in another biome (until the run walks through all of them)
  const asked = new URLSearchParams(location.search).get('biome');
  const biomeId = data.biomes.some((b) => b.id === asked) ? (asked as string) : bal.run.biomes[0] ?? 'san_thuong';
  const seed = (Date.now() >>> 0) ^ 0x5b1d;
  const ls: SaveStore = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage full or blocked: the run just won't resume */ } },
    remove: (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };
  const dailyBoot = new URLSearchParams(location.search).has('daily');
  if (dailyBoot) history.replaceState(null, '', location.pathname);
  const today = dateKey(new Date());
  const dspec = dailySpec(data, today);
  const found = dailyBoot ? null : readSave(ls);
  const save = found && data.biomes.some((b) => b.id === found.biome) && found.squad.every((id) => data.heroes.some((h) => h.id === id)) ? found : null;
  const game = dailyBoot
    ? createGame(data, dspec.seed, { biome: dspec.biome, combat: true, run: true, squad: dspec.squad })
    : createGame(data, save?.seed ?? seed, { biome: save?.biome ?? biomeId, combat: true, run: true, squad: save?.squad ?? readSquad(data) });
  const run = game.run!;
  const meta = new Meta(data, ls);
  const profile = new Profile(data, ls);
  meta.attach(game.events);
  run.storage = ls;
  if (save) run.restore(save);
  game.pause(true);

  const app = document.getElementById('app')!;
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  const vignette = document.getElementById('slowmo')!;
  Boot.watchCanvas(canvas);
  let view: View;
  try { view = new View(canvas, data, game.biomeId); } catch (err) { showGpuFail(app, err); return; }
  view.setGraphics(settings.gfx);
  if (new URLSearchParams(location.search).has('qa')) (window as unknown as { __graffitiBox: () => unknown }).__graffitiBox = () => view.graffitiRect();
  const fx = new FxLayer(app);
  const sfx = new Sfx(settings.sfx, settings.music);
  bindAudio(sfx, game.events, data);

  const hpMax = game.team.max;
  const portraits = new Map<string, string>();
  const portrait = (id: string): string => { let img = portraits.get(id); if (img === undefined) { img = view.portrait(id); portraits.set(id, img); } return img; };
  const chips = (): { id: string; name: string; img: string; busy: boolean }[] =>
    game.squadIds.map((id) => ({ id, name: data.heroes.find((d) => d.id === id)?.name ?? id, img: portrait(id), busy: false }));
  const store = new Store({
    screen: dailyBoot ? 'daily' : 'title', started: false, settingsOpen: false, paused: false, rotate: needsRotate(), fullscreen: isFullscreen(),
    roster: [], dex: EMPTY_DEX, trophies: [], dexTab: 'heroes',
    pick: [...game.squadIds], focus: game.squadIds[0] ?? '', boss: null, intro: null, installable: false,
    selected: game.selected, heroes: chips(),
    wave: 1, waveTotal: run.waveTotal, hp: hpMax, hpMax, best: 1, kills: 0, hint: '', result: '', hasSave: save !== null, run: EMPTY_RUN, profile: EMPTY_PROFILE,
    end: { kind: 'normal', tier: 0, xu: 0, score: 0, best: 0 },
  });
  const lockText = (id: string): string => {
    const u = data.heroes.find((x) => x.id === id)?.unlock;
    if (!u || meta.isUnlocked(id)) return '';
    return u.kind === 'beat_boss' ? t('unlock.beatBoss', { boss: data.bosses.find((b) => b.id === u.boss)?.name ?? u.boss }) : t('unlock.reachChain', { n: u.chain });
  };
  const syncMeta = (): void => {
    const hero = (x: (typeof data.heroes)[number]): DexItem => ({ id: x.id, name: x.name, desc: x.blurb, img: portrait(x.id), seen: meta.data.seen.heroes.includes(x.id) || meta.isUnlocked(x.id) });
    const foe = (x: { id: string; name: string }): DexItem => ({ id: x.id, name: x.name, desc: '', img: '', seen: meta.data.seen.enemies.includes(x.id) });
    store.set({
      roster: data.heroes.map((x): RosterItem => ({
        id: x.id, name: x.name, blurb: x.blurb, img: portrait(x.id), lock: lockText(x.id),
        hp: x.stats.hp, weight: x.weight ?? '', weak: x.weak ?? '',
        launch: fillTemplate(x.launch.desc, x.launch.params), bump: fillTemplate(x.bump.desc, x.bump.params),
      })),
      dex: {
        heroes: data.heroes.map(hero),
        enemies: [...data.enemies, ...data.bosses].map(foe),
        relics: data.relics.map((r): DexItem => ({ id: r.id, name: r.name, desc: fillTemplate(r.desc, r.params), img: '', seen: meta.data.seen.relics.includes(r.id), rarity: r.rarity })),
      },
      trophies: data.achievements.map((a) => {
        const [have, need] = meta.progress(a);
        return { id: a.id, name: a.name, desc: fillTemplate(a.desc, { n: a.n }), have, need, done: meta.data.achievements.includes(a.id) };
      }),
    });
  };
  syncMeta();
  // ---------- Máy quay đồ / Thử thách ngày / Cấp khó ----------
  let mode: { kind: RunMode; tier: number } = dailyBoot ? { kind: 'daily', tier: 0 } : { kind: 'normal', tier: 0 };
  let gachaMsg = '';
  let gachaCat: ProfileView['cat'] = 'hat';
  let tierPick = 0;
  let wornKey = '';
  const rarityName = (r: 'common' | 'rare' | 'epic'): string => t(`rarity.${r}`);
  const tierFx = bal.meta.tiers.map((x) => {
    const o = x as Record<string, unknown>;
    const lines = Object.keys(o).filter((k) => k !== 'tier').map((k) => t(`tiers.fx.${k}`, { n: typeof o[k] === 'number' ? Math.abs(o[k] as number) : 0 }));
    return { tier: x.tier, lines };
  });
  const syncProfile = (): void => {
    const d = profile.data;
    const top = tierSelectable(d.won, d.tierMax);
    tierPick = Math.min(tierPick, top);
    const view3: ProfileView = {
      xu: d.xu, cost1: bal.meta.gacha.single, cost5: bal.meta.gacha.five, cat: gachaCat, msg: gachaMsg,
      items: data.cosmetics.map((c) => ({
        id: c.id, name: c.name, blurb: c.blurb, cat: c.cat, rarity: c.rarity, rarityName: rarityName(c.rarity), color: String(c.params.color ?? '#888888'),
        owned: d.owned.includes(c.id), worn: d.equipped[c.cat] === c.id,
      })),
      dayLabel: `${String(today % 100).padStart(2, '0')}/${String(Math.floor(today / 100) % 100).padStart(2, '0')}/${Math.floor(today / 10000)}`,
      dailySquad: dspec.squad.map((id) => data.heroes.find((h) => h.id === id)?.name ?? id),
      dailyArena: data.biomes.find((b) => b.id === dspec.biome)?.name ?? dspec.biome,
      dailyToday: profile.dailyToday(today), dailyBest: d.dailyBest, dailyReady: true,
      tierOpen: top > 0, tierPick, tierTop: top, tierFx, tierRewardPct: bal.meta.tierXuPct,
      endlessOpen: endlessUnlocked(data, meta.data.bosses), endlessBest: d.endlessBest,
    };
    store.set({ profile: view3 });
    const key = JSON.stringify(d.equipped);
    if (key !== wornKey) { wornKey = key; view.setCosmetics(d.equipped); }
  };
  view.bindCosmetics(game.events);
  syncProfile();
  const tutorial = new Tutorial(game.events, tList('tutorial'), (hint) => store.set({ hint }));
  view.menu = true;
  const refs: HudRefs = { pips: null, top: null, bottom: null };

  let endFor = 0;
  let runLogged = false;
  let metaSeen = -1;
  let flushIn = 2;
  game.events.on('waveEnd', (e) => { fx.float(app.clientWidth / 2, app.clientHeight * 0.4, t('draft.waveDone', { n: ((e.wave - 1) % bal.run.wavesPerBiome) + 1 }), 'big'); });
  game.events.on('par', (e) => {
    const el = document.createElement('div');
    el.className = 'parpop'; el.setAttribute('role', 'status');
    app.appendChild(el);
    const dur = bal.shots.par.countUp * 1000; const t0 = performance.now();
    const tick = (now: number): void => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = t('hud.par', { spare: e.spare, n: Math.round(e.coins * k) });
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => el.remove(), dur + 1400);
  });
  game.events.on('teamHit', () => {
    const el = refs.top?.querySelector('.teamhp'); if (!el) return;
    el.classList.remove('hit'); void (el as HTMLElement).offsetWidth; el.classList.add('hit');
  });
  const juiceUi = {
    float: (x: number, y: number, z: number, text: string, kind: 'dmg' | 'big' | 'info' | 'crit') => {
      const p = view.toScreen(x, y, z, { x: 0, y: 0 }); fx.float(p.x, p.y, text, kind);
    },
    chain: (n: number) => fx.chain(n, bal.chain.breakShieldAt),
  };
  bindJuice(view, game.events, bal, juiceUi, t('float.refund'));
  bindCombatFx(view, game.events, bal, juiceUi, {
    crit: t('float.crit'), interrupt: t('float.interrupt'), wallSlam: t('float.wallSlam'), domino: t('float.domino'), blocked: t('float.blocked'),
  });
  const skillFx = new SkillFx(view, game.events);
  mountDevSquad(data, [...game.squadIds]);
  const restart = (): void => {
    run.setMode(mode.kind, mode.tier, mode.kind === 'daily' ? dspec.biome : biomeId);
    game.reset(); endFor = 0;
    if (mode.kind === 'daily') game.rng.state = dspec.seed; lastWave = -1; runLogged = false;
    store.set({ result: '', hasSave: false, hp: game.team.max, boss: null, intro: null });
    tutorial.reset();
    syncRun();
  };
  const viewOf = (): RunView => {
    const phase = run.phase;
    return {
      phase, coins: run.coins, boss: run.isBossWave,
      relics: run.relics.map((id) => relicView(data, id, run.engine.stacksOf(id))),
      offers: run.offers.map((id) => relicView(data, id, run.engine.stacksOf(id) + 1)),
      rerollCost: run.rerollPrice, freeRerolls: run.freeRerolls, skipGold: bal.run.skipCoins,
      restOffer: run.restOffer ? relicView(data, run.restOffer, run.engine.stacksOf(run.restOffer) + 1) : null, restPrice: run.restPrice,
      healPct: bal.run.restStop.healPct, boostPct: bal.run.restStop.heroDmgPct,
      stats: {
        wave: phase === 'won' ? run.waveTotal : run.wavesDone, waveTotal: run.waveTotal, kills: run.stats.kills,
        bestChain: run.stats.bestChain, time: run.stats.time, reward: run.coins,
      },
    };
  };
  const finishRunProfile = (): void => {
    const won = run.phase === 'won'; const kind = run.kind;
    const score = kind === 'daily' ? dailyScore(data, won ? run.waveTotal : run.wavesDone, run.stats, won)
      : kind === 'endless' ? endlessScore(run.loop * bal.run.biomes.length + run.biomeIdx, run.waveIdx, bal.run.wavesPerBiome) : 0;
    const xu = profile.runEnded({ kind, tier: run.tier, won, coins: run.coins, score, dayKey: today });
    store.set({ end: { kind, tier: run.tier, xu, score, best: kind === 'daily' ? profile.dailyToday(today) : kind === 'endless' ? profile.data.endlessBest : 0 } });
    syncProfile();
  };
  let seenVersion = -1;
  let lastWave = -1;

  const syncRun = (): void => {
    const blocked = !store.state.started || store.state.paused || store.state.rotate;
    game.pause(blocked);
    sfx.setDuck(store.state.paused || store.state.rotate);
    if (blocked) input.cancel();
  };
  const input = new Input(canvas, game, view, {
    canAim: () => store.state.started && !store.state.paused && !store.state.rotate && run.phase === 'fight',
    uiScale: () => uiScale,
    onAimStart: () => { sfx.aimStart(); tutorial.aiming(true); },
    onAim: (p) => sfx.aim(p),
    onAimEnd: () => { sfx.aimEnd(); tutorial.aiming(false); },
    onLaunch: () => { /* tutorial follows the launch event */ },
    onNoCharge: () => { const el = refs.pips; if (el) { el.classList.remove('empty'); void el.offsetWidth; el.classList.add('empty'); } sfx.tick(); },
  });

  const pause = (on: boolean): void => { store.set({ paused: on }); syncRun(); };
  const setScreen = (screen: Screen): void => {
    store.set({ screen, started: screen === 'play', paused: false, settingsOpen: false });
    view.menu = screen !== 'play';
    syncRun();
    requestAnimationFrame(() => layout());
  };
  const unlock = (): void => { sfx.init(); if (Boot.env.touch && fullscreenSupported) void enterFullscreen(); };
  const toHub = (): void => { mode = { kind: 'normal', tier: 0 }; restart(); store.set({ pick: [...game.squadIds] }); setScreen('hub'); };
  const go = (): void => {
    const st = store.state;
    if (st.screen === 'squad') {
      if (st.pick.length !== 3) return;
      if (st.pick.join() !== game.squadIds.join()) { game.setSquad(st.pick); store.set({ heroes: chips(), selected: game.selected, hpMax: game.team.max }); }
    }
    begin('normal', 0);
  };
  const begin = (kind: RunMode, tier: number): void => { mode = { kind, tier }; unlock(); restart(); setScreen('play'); };
  const menu: MenuActions = {
    play: () => { unlock(); if (store.state.hasSave) restart(); setScreen('hub'); },
    resume: () => { unlock(); setScreen('play'); },
    toHub: () => setScreen('hub'),
    toCollection: () => setScreen('collection'),
    toTrophies: () => setScreen('trophies'),
    toGacha: () => { gachaMsg = ''; syncProfile(); setScreen('gacha'); },
    toDaily: () => { syncProfile(); setScreen('daily'); },
    toTiers: () => { syncProfile(); setScreen('tiers'); },
    setDexTab: (tab) => store.set({ dexTab: tab }),
    toSquad: () => { store.set({ pick: [...game.squadIds] }); setScreen('squad'); },
    toTitle: () => setScreen('title'),
    togglePick: (id) => {
      const p = store.state.pick;
      store.set({ pick: p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p });
    },
    go,
    openSettings: () => store.set({ settingsOpen: true }),
    install: () => { void promptInstall(); },
  };
  onInstallable((on) => store.set({ installable: on }));
  render(h(App, {
    store, refs,
    hud: { select: (id: string) => game.select(id), pause: () => pause(true) },
    pause: {
      resume: () => pause(false),
      fullscreen: () => { void enterFullscreen(); },
      quit: () => { toHub(); },
    },
    run: {
      pick: (id) => { run.pick(id); },
      reroll: () => { run.reroll(); },
      skip: () => { run.skip(); },
      restHeal: () => { run.restHeal(); },
      restBuy: () => { run.restBuy(); },
      restBoost: (id) => { run.restBoost(id); },
    },
    menu,
    gacha: {
      setCat: (c) => { gachaCat = c; syncProfile(); },
      equip: (id) => { profile.equip(id); syncProfile(); },
      pull: (n) => {
        const res = profile.pull(n, new Rng((Date.now() ^ Math.imul(profile.version + 1, 0x9e3779b1)) >>> 0));
        if (!res) gachaMsg = t('gacha.tooPoor');
        else {
          const nameOf = (id: string): string => data.cosmetics.find((c) => c.id === id)?.name ?? id;
          const fresh = res.filter((x) => x.isNew).map((x) => nameOf(x.id));
          const dup = res.filter((x) => !x.isNew);
          gachaMsg = [fresh.length ? t('gacha.lastNew', { name: fresh.join(', ') }) : '', dup.length ? t('gacha.lastDup', { name: [...new Set(dup.map((x) => nameOf(x.id)))].join(', '), n: dup.reduce((a, x) => a + x.refund, 0) }) : ''].filter(Boolean).join(' · ');
        }
        syncProfile();
      },
    },
    tiers: {
      pick: (n) => { tierPick = Math.max(0, Math.min(n, tierSelectable(profile.data.won, profile.data.tierMax))); syncProfile(); },
      startTier: () => begin('normal', tierPick),
      startEndless: () => { if (endlessUnlocked(data, meta.data.bosses)) begin('endless', 0); },
    },
    startDaily: () => { if (dailyBoot) begin('daily', 0); else { unlock(); location.search = '?daily=1'; } },
    onRestart: () => { restart(); },
    onHub: toHub,
    closeSettings: () => store.set({ settingsOpen: false }),
    fullscreen: () => { void enterFullscreen(); },
  }), document.getElementById('ui')!);

  // ---------- layout ----------
  let uiScale = 1;
  const layout = (): void => {
    const w = app.clientWidth; const hgt = app.clientHeight;
    uiScale = Math.max(0.6, Math.min(1.25, Math.min(w / 1280, hgt / 720)));
    document.documentElement.style.setProperty('--ui', uiScale.toFixed(3));
    // measure the real bands after the new --ui applied
    const top = refs.top?.getBoundingClientRect(); const bot = refs.bottom?.getBoundingClientRect();
    const appR = app.getBoundingClientRect();
    const freeTop = top ? top.bottom - appR.top : 60;
    const freeBottom = bot ? bot.top - appR.top : hgt - 60;
    view.resize(w, hgt, freeTop, freeBottom);
  };
  new ResizeObserver(() => layout()).observe(app);
  window.addEventListener('orientationchange', () => setTimeout(layout, 250));
  void document.fonts?.ready.then(() => layout());
  requestAnimationFrame(() => layout());

  // ---------- platform hooks ----------
  onRotateChange((r) => { store.set({ rotate: r }); syncRun(); });
  onFullscreenChange(() => store.set({ fullscreen: isFullscreen() }));
  onSettings((s) => { sfx.setOn(s.sfx); sfx.setMusic(s.music); view.setGraphics(s.gfx); layout(); });
  view.onAutoDrop = (lvl) => updateSettings({ gfx: lvl as 0 | 1 | 2 });
  Boot.onPause(() => { meta.flush(); sfx.suspend(); if (store.state.started) pause(true); else input.cancel(); });
  Boot.onResume(() => sfx.resume());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const st = store.state;
      if (st.settingsOpen) store.set({ settingsOpen: false });
      else if (st.screen === 'squad' || st.screen === 'collection' || st.screen === 'trophies' || st.screen === 'gacha' || st.screen === 'daily' || st.screen === 'tiers') setScreen('hub');
      else if (st.started) pause(!st.paused);
    }
    if (e.key === 'm' || e.key === 'M') updateSettings({ sfx: !settings.sfx });
  });

  // ---------- frame ----------
  let shotsEl: HTMLElement | null = null;
  const hpTag = document.createElement('div');
  hpTag.className = 'hptag'; hpTag.setAttribute('aria-hidden', 'true');
  app.appendChild(hpTag);
  Boot.loop((dt) => {
    game.step(dt);
    if (view.biomeId !== game.biomeId) view.setBiome(game.biomeId);
    const snap = game.snapshot();
    view.frame(snap, dt);
    skillFx.update(snap, dt);
    fx.update(dt);
    vignette.classList.toggle('on', snap.timeScale < 0.6 && !snap.paused);
    sfx.slow(snap.timeScale);
    if (refs.pips) {
      const el = (shotsEl ??= refs.pips.querySelector('.shots__n') as HTMLElement | null);
      const debt = snap.overdraft > 0;
      const txt = debt ? t('hud.overdraft') : String(snap.charges);
      if (el && el.textContent !== txt) el.textContent = txt;
      if (refs.pips.classList.contains('debt') !== debt) refs.pips.classList.toggle('debt', debt);
      // overdraft cost tag next to the aiming hero
      const a = view.aimState;
      const tagOn = debt && a.active && a.power > 0;
      if (tagOn) {
        const hb = snap.bodies.find((b) => b.id === a.heroBodyId);
        if (hb) {
          const p = view.toScreen(hb.x, 1.4, hb.z, { x: 0, y: 0 });
          hpTag.textContent = t('hud.hpTag', { n: snap.overdraft });
          hpTag.style.transform = `translate(${p.x.toFixed(0)}px,${p.y.toFixed(0)}px) translate(-50%,-100%)`;
        }
      }
      if (hpTag.classList.contains('on') !== tagOn) hpTag.classList.toggle('on', tagOn);
    }
    const busy = (id: string): boolean => snap.bodies.some((b) => b.kind === 'hero' && b.defId === id && b.shotId !== 0);
    const heroes = store.state.heroes;
    if (heroes.some((hc) => hc.busy !== busy(hc.id))) store.set({ heroes: heroes.map((hc) => ({ ...hc, busy: busy(hc.id) })) });
    if (run.over) endFor += dt; else endFor = 0;
    if (!runLogged && (run.phase === 'won' || run.phase === 'lost')) { runLogged = true; meta.runEnded(run.phase === 'won'); finishRunProfile(); }
    meta.noteRelics(run.offers); meta.noteRelics(run.relics);
    for (const n of meta.takeNews()) {
      const text = n.kind === 'hero' ? t('unlock.hero', { name: data.heroes.find((x) => x.id === n.id)?.name ?? n.id }) : t('unlock.achievement', { name: data.achievements.find((x) => x.id === n.id)?.name ?? n.id });
      fx.float(app.clientWidth / 2, app.clientHeight * 0.3, text, 'big');
    }
    if (meta.version !== metaSeen) { metaSeen = meta.version; syncMeta(); syncProfile(); }
    flushIn -= dt; if (flushIn <= 0) { flushIn = 2; meta.flush(); }
    if (run.version !== seenVersion) { seenVersion = run.version; store.set({ run: viewOf() }); }
    if (run.waveIdx !== lastWave && run.phase === 'fight' && store.state.started) {
      lastWave = run.waveIdx;
      const bossId = data.biomes.find((b) => b.id === game.biomeId)?.waves[run.waveIdx]?.boss;
      const bd = typeof bossId === 'string' ? data.bosses.find((b) => b.id === bossId) : undefined;
      if (bd) {
        store.set({ intro: { name: bd.name, line: bd.intro ?? '' } });
        setTimeout(() => store.set({ intro: null }), 2700);
      }
    }
    const bs = snap.bodies.find((b) => b.kind === 'boss');
    const bd2 = bs ? data.bosses.find((b) => b.id === bs.defId) : undefined;
    const cur = store.state.boss;
    if (!bs || !bd2) { if (cur) { store.set({ boss: null }); layout(); } }
    else {
      const stunned = bs.ai?.state === 'stun';
      const hp = Math.ceil(bs.hp);
      if (!cur || cur.hp !== hp || cur.phase !== (bs.ai?.phase ?? 1) || cur.stunned !== stunned) {
        const nb: BossView = { name: bd2.name, hp, hpMax: bs.ai?.hpMax ?? bd2.hp, phase: bs.ai?.phase ?? 1, stunned };
        store.set({ boss: nb }); if (!cur) layout();
      }
    }
    tutorial.update(dt);
    store.set({
      selected: snap.selected, best: run.stats.bestChain, kills: run.stats.kills, hp: snap.team.hp, hpMax: snap.team.max,
      wave: Math.min(run.waveTotal, run.wavesDone + 1), waveTotal: run.waveTotal,
      result: run.phase === 'won' && endFor > 0.6 ? 'won' : run.phase === 'lost' && endFor > 0.9 ? 'lost' : '',
    });
    const hpEl = refs.top?.querySelector('.teamhp');
    if (hpEl) hpEl.classList.toggle('low', snap.team.hp / Math.max(1, snap.team.max) < 0.3);
  });

  // test hooks for tools/check_devices and manual checks
  (window as unknown as { __sb: unknown }).__sb = {
    game, view, store,
    start: () => { restart(); setScreen('play'); },
    menu,
    /** Screen rects of every bumper prop (projected circle top + base), for HUD overlap checks. */
    bumperRects: () => view.arena.bumpers.map((b) => {
      const pts = [[b.x - b.r, 0, b.z], [b.x + b.r, 0, b.z], [b.x, 0, b.z - b.r], [b.x, 0, b.z + b.r], [b.x, b.kind === 'hydrant' ? 1.3 * b.r / 0.45 : b.kind === 'half_tyre' ? b.r : 0.95 * b.r / 0.72, b.z - b.r]] as const;
      const s = pts.map(([x, y, z]) => view.toScreen(x, y, z, { x: 0, y: 0 }));
      const r = app.getBoundingClientRect();
      return { kind: b.kind, left: r.left + Math.min(...s.map((p) => p.x)), right: r.left + Math.max(...s.map((p) => p.x)), top: r.top + Math.min(...s.map((p) => p.y)), bottom: r.top + Math.max(...s.map((p) => p.y)) };
    }),
  };
}, 'init')();
