import { h, render } from 'preact';
import './ui/styles.css';
import { createGame } from './core/sim';
import { readSave, type SaveStore } from './core/run';
import { getData } from './data';
import { Sfx, bindAudio } from './audio';
import { Boot } from './platform/boot';
import { enterFullscreen, fullscreenSupported, isFullscreen, onFullscreenChange } from './platform/fullscreen';
import { needsRotate, onRotateChange } from './platform/orientation';
import { registerSW } from './platform/pwa';
import { onSettings, settings, updateSettings } from './platform/settings';
import { App } from './ui/app';
import { FxLayer } from './ui/fx';
import { t, tList } from './ui/i18n';
import { mountDevSquad, readSquad } from './ui/devsquad';
import { relicView } from './ui/draft/relics';
import { EMPTY_RUN, Store, type RunView } from './ui/store';
import type { HudRefs } from './ui/hud';
import { Input } from './view3d/input';
import { bindJuice } from './view3d/juice';
import { bindCombatFx } from './view3d/vfx/combat';
import { SkillFx } from './view3d/vfx/skills';
import { View } from './view3d/view';

Boot.guard(() => {
  if (new URLSearchParams(location.search).has('lineup')) {
    const c = document.getElementById('c') as HTMLCanvasElement;
    void import('./ui/portraits/lineup').then((m) => m.runLineup(c, getData()));
    return;
  }
  registerSW();
  const data = getData();
  const bal = data.balance;
  const biomeId = bal.run.biomes[0] ?? 'san_thuong';
  const seed = (Date.now() >>> 0) ^ 0x5b1d;
  const ls: SaveStore = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage full or blocked: the run just won't resume */ } },
    remove: (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };
  const found = readSave(ls);
  const save = found && data.biomes.some((b) => b.id === found.biome) && found.squad.every((id) => data.heroes.some((h) => h.id === id)) ? found : null;
  const game = createGame(data, save?.seed ?? seed, { biome: save?.biome ?? biomeId, combat: true, run: true, squad: save?.squad ?? readSquad(data) });
  const run = game.run!;
  run.storage = ls;
  if (save) run.restore(save);
  game.pause(true);

  const app = document.getElementById('app')!;
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  const vignette = document.getElementById('slowmo')!;
  Boot.watchCanvas(canvas);
  const view = new View(canvas, data, biomeId);
  view.setGraphics(settings.gfx);
  const fx = new FxLayer(app);
  const sfx = new Sfx(settings.sfx);
  bindAudio(sfx, game.events, data);

  const tut = tList('tutorial');
  const squad = game.snapshot().bodies.filter((b) => b.kind === 'hero');
  const hpMax = game.team.max;
  const store = new Store({
    started: false, paused: false, rotate: needsRotate(), fullscreen: isFullscreen(),
    selected: game.selected,
    heroes: squad.map((b) => ({ id: b.defId, name: data.heroes.find((d) => d.id === b.defId)?.name ?? b.defId, img: '', busy: false })),
    wave: 1, waveTotal: run.waveTotal, hp: hpMax, hpMax, best: 1, kills: 0, hint: tut[0] ?? '', result: '', hasSave: save !== null, run: EMPTY_RUN,
  });
  const refs: HudRefs = { pips: null, top: null, bottom: null };
  let launches = 0;

  let endFor = 0;
  game.events.on('waveEnd', (e) => { fx.float(app.clientWidth / 2, app.clientHeight * 0.4, t('draft.waveDone', { n: ((e.wave - 1) % bal.run.wavesPerBiome) + 1 }), 'big'); });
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
  mountDevSquad(data, squad.map((b) => b.defId));
  const restart = (): void => {
    game.reset(); endFor = 0;
    store.set({ result: '', hasSave: false, hp: game.team.max });
    syncRun();
  };
  const viewOf = (): RunView => {
    const phase = run.phase;
    return {
      phase, coins: run.coins, boss: run.isBossWave,
      relics: run.relics.map((id) => relicView(data, id)),
      offers: run.offers.map((id) => relicView(data, id)),
      rerollCost: run.rerollPrice, skipGold: bal.run.skipCoins,
      restOffer: run.restOffer ? relicView(data, run.restOffer) : null, restPrice: run.restPrice,
      healPct: bal.run.restStop.healPct, boostPct: bal.run.restStop.heroDmgPct,
      stats: {
        wave: phase === 'won' ? run.waveTotal : run.waveIdx, waveTotal: run.waveTotal, kills: run.stats.kills,
        bestChain: run.stats.bestChain, time: run.stats.time, reward: run.coins,
      },
    };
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
    onAimStart: () => sfx.aimStart(),
    onAim: (p) => sfx.aim(p),
    onAimEnd: () => sfx.aimEnd(),
    onNoCharge: () => { const el = refs.pips; if (el) { el.classList.remove('empty'); void el.offsetWidth; el.classList.add('empty'); } sfx.tick(); },
    onLaunch: () => {
      launches++;
      store.set({ hint: launches < 1 ? tut[0] ?? '' : launches < 4 ? tut[2] ?? '' : '' });
    },
  });

  const pause = (on: boolean): void => { store.set({ paused: on }); syncRun(); };
  const start = (): void => {
    sfx.init();
    if (Boot.env.touch && fullscreenSupported) void enterFullscreen();
    store.set({ started: true, paused: false }); syncRun();
  };
  render(h(App, {
    store, refs, charges: bal.charges.max,
    hud: { select: (id: string) => game.select(id), pause: () => pause(true) },
    pause: {
      resume: () => pause(false),
      fullscreen: () => { void enterFullscreen(); },
      quit: () => { store.set({ paused: false, started: false }); restart(); },
    },
    run: {
      pick: (id) => { run.pick(id); },
      reroll: () => { run.reroll(); },
      skip: () => { run.skip(); },
      restHeal: () => { run.restHeal(); },
      restBuy: () => { run.restBuy(); },
      restBoost: (id) => { run.restBoost(id); },
    },
    onRestart: restart,
    onNew: () => { restart(); start(); },
    onPlay: start,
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
  onSettings((s) => { sfx.setOn(s.sfx); view.setGraphics(s.gfx); layout(); });
  view.onAutoDrop = (lvl) => updateSettings({ gfx: lvl as 0 | 1 | 2 });
  Boot.onPause(() => { sfx.suspend(); if (store.state.started) pause(true); else input.cancel(); });
  Boot.onResume(() => sfx.resume());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && store.state.started) pause(!store.state.paused);
    if (e.key === 'm' || e.key === 'M') updateSettings({ sfx: !settings.sfx });
  });

  // portraits: render each hero once with the real material set
  store.set({ heroes: store.state.heroes.map((hc) => ({ ...hc, img: view.portrait(hc.id) })) });

  // ---------- frame ----------
  const pipEls: HTMLElement[] = [];
  Boot.loop((dt) => {
    game.step(dt);
    const snap = game.snapshot();
    view.frame(snap, dt);
    skillFx.update(snap, dt);
    fx.update(dt);
    vignette.classList.toggle('on', snap.timeScale < 0.6 && !snap.paused);
    sfx.slow(snap.timeScale);
    if (refs.pips) {
      if (pipEls.length === 0) pipEls.push(...(refs.pips.querySelectorAll('.pip') as NodeListOf<HTMLElement>));
      const prog = snap.chargeProgress / bal.charges.regen;
      for (let i = 0; i < pipEls.length; i++) {
        const el = pipEls[i]!;
        const full = snap.charges >= i + 1;
        el.style.setProperty('--p', (full ? 1 : i === snap.charges ? prog : 0).toFixed(3));
        if (el.classList.contains('full') !== full) el.classList.toggle('full', full);
      }
    }
    const busy = (id: string): boolean => snap.bodies.some((b) => b.kind === 'hero' && b.defId === id && b.shotId !== 0);
    const heroes = store.state.heroes;
    if (heroes.some((hc) => hc.busy !== busy(hc.id))) store.set({ heroes: heroes.map((hc) => ({ ...hc, busy: busy(hc.id) })) });
    if (run.over) endFor += dt; else endFor = 0;
    if (run.version !== seenVersion) { seenVersion = run.version; store.set({ run: viewOf() }); }
    if (run.waveIdx !== lastWave && run.phase === 'fight') {
      lastWave = run.waveIdx;
      if (run.isBossWave) fx.float(app.clientWidth / 2, app.clientHeight * 0.38, t('hud.bossWave'), 'big');
    }
    store.set({
      selected: snap.selected, best: run.stats.bestChain, kills: run.stats.kills, hp: snap.team.hp, hpMax: snap.team.max,
      wave: Math.min(run.waveTotal, run.waveIdx + 1), waveTotal: run.waveTotal,
      result: run.phase === 'won' && endFor > 0.6 ? 'won' : run.phase === 'lost' && endFor > 0.9 ? 'lost' : '',
    });
    const hpEl = refs.top?.querySelector('.teamhp');
    if (hpEl) hpEl.classList.toggle('low', snap.team.hp / Math.max(1, snap.team.max) < 0.3);
  });

  // test hooks for tools/check_devices and manual checks
  (window as unknown as { __sb: unknown }).__sb = {
    game, view, store,
    start: () => { store.set({ started: true }); syncRun(); },
    /** Screen rects of every bumper prop (projected circle top + base), for HUD overlap checks. */
    bumperRects: () => view.arena.bumpers.map((b) => {
      const pts = [[b.x - b.r, 0, b.z], [b.x + b.r, 0, b.z], [b.x, 0, b.z - b.r], [b.x, 0, b.z + b.r], [b.x, b.kind === 'hydrant' ? 1.3 * b.r / 0.45 : b.kind === 'half_tyre' ? b.r : 0.95 * b.r / 0.72, b.z - b.r]] as const;
      const s = pts.map(([x, y, z]) => view.toScreen(x, y, z, { x: 0, y: 0 }));
      const r = app.getBoundingClientRect();
      return { kind: b.kind, left: r.left + Math.min(...s.map((p) => p.x)), right: r.left + Math.max(...s.map((p) => p.x)), top: r.top + Math.min(...s.map((p) => p.y)), bottom: r.top + Math.max(...s.map((p) => p.y)) };
    }),
  };
}, 'init')();
