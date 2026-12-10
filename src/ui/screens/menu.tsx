import { t } from '../i18n';
import { IconClose } from '../icons';
import { useStore, type Store } from '../store';

export interface MenuActions {
  play(): void;
  resume(): void;
  toHub(): void;
  toSquad(): void;
  toCollection(): void;
  toTrophies(): void;
  toGacha(): void;
  toChaos(): void;
  toTiers(): void;
  setDexTab(tab: 'heroes' | 'enemies' | 'relics'): void;
  toTitle(): void;
  togglePick(id: string): void;
  go(): void;
  openSettings(): void;
  install(): void;
}

/** Title: wordmark over the live rooftop. First tap is the user gesture that unlocks audio and fullscreen. */
export function TitleScreen({ store, a }: { store: Store; a: MenuActions }) {
  const s = useStore(store);
  if (s.screen !== 'title' || s.rotate) return null;
  return (
    <div class="menu menu--title">
      <div class="title" role="dialog" aria-modal="true" aria-label="SLINGBRAWL">
        <h1 class="wordmark wordmark--big">SLINGBRAWL</h1>
        <p class="title__tag">{t('title.tagline')}</p>
        {s.hasSave
          ? <button type="button" class="cta" id="btn-continue" onClick={a.resume}>{t('title.continue')}</button>
          : <button type="button" class="cta" id="btn-play" onClick={a.play}>{t('title.play')}</button>}
        {s.hasSave ? <button type="button" class="btn" id="btn-new" onClick={a.play}>{t('title.newRun')}</button> : null}
        <div class="title__row">
          <button type="button" class="btn" id="btn-settings" onClick={a.openSettings}>{t('title.settings')}</button>
          {s.installable ? <button type="button" class="btn" id="btn-install" onClick={a.install}>{t('title.install')}</button> : null}
        </div>
      </div>
    </div>
  );
}

function Lock({ label }: { label: string }) {
  return (
    <button type="button" class="btn menu__locked" aria-disabled="true" tabIndex={-1} onClick={(e) => e.preventDefault()}>
      <span class="menu__lockname">{label}</span><span class="menu__locktag">{t('hub.locked')}</span>
    </button>
  );
}

/** Sân chung: the squad hops on the rooftop (3D, behind), the menu sits on the right. */
export function HubScreen({ store, a }: { store: Store; a: MenuActions }) {
  const s = useStore(store);
  if (s.screen !== 'hub' || s.rotate) return null;
  return (
    <div class="menu menu--hub">
      <div class="panel" role="dialog" aria-modal="true" aria-label={t('game.title')}>
        <div class="panel__head">
          <span class="brand__name">SLINGBRAWL</span>
          <button type="button" class="ibtn" aria-label={t('title.back')} title={t('title.back')} onClick={a.toTitle}><IconClose /></button>
        </div>
        <div class="panel__squad" aria-label={t('hub.squad')}>
          {s.heroes.map((h) => <span key={h.id} class="mini" title={h.name}>{h.img ? <img src={h.img} alt={h.name} draggable={false} /> : null}</span>)}
          <span class="panel__squadname">{t('hub.squadLabel')}</span>
        </div>
        <button type="button" class="cta cta--panel" id="btn-start" onClick={a.go}>{t('hub.start')}</button>
        <div class="panel__grid">
          <button type="button" class="btn" id="btn-heroes" onClick={a.toSquad}>{t('hub.heroes')}</button>
          <button type="button" class="btn" id="btn-settings" onClick={a.openSettings}>{t('title.settings')}</button>
          <button type="button" class="btn" id="btn-gacha" onClick={a.toGacha}>{t('hub.gacha')}</button>
          <button type="button" class="btn" id="btn-chaos" onClick={a.toChaos} title={t('hub.chaosSub')}>{t('hub.chaos')}</button>
          <button type="button" class="btn" id="btn-collection" onClick={a.toCollection}>{t('hub.collection')}</button>
          <button type="button" class="btn" id="btn-trophies" onClick={a.toTrophies}>{t('hub.trophies')}</button>
          {s.profile.tierOpen || s.profile.endlessOpen
            ? <button type="button" class="btn panel__wide" id="btn-tiers" onClick={a.toTiers}>{t('hub.tiersBtn')}</button>
            : <span class="panel__wide"><Lock label={t('hub.tiersBtn')} /></span>}
        </div>
      </div>
    </div>
  );
}

/** Squad select: 3 of the 6 starting heroes. */
export function SquadScreen({ store, a }: { store: Store; a: MenuActions }) {
  const s = useStore(store);
  const n = s.pick.length;
  const f = s.roster.find((r) => r.id === s.focus) ?? s.roster[0];
  if (s.screen !== 'squad' || s.rotate) return null;
  return (
    <div class="overlay overlay--squad">
      <div class="squad-screen" role="dialog" aria-modal="true" aria-label={t('squad.title')}>
        <div class="squad-screen__head">
          <button type="button" class="ibtn" aria-label={t('squad.back')} title={t('squad.back')} onClick={a.toHub}><IconClose /></button>
          <h2 class="sheet__title">{t('squad.title')}</h2>
          <span class="chip num squad-screen__count">{t('squad.count', { n })}</span>
        </div>
        <div class="squad-screen__body">
          <div class="roster">
            {s.roster.map((r) => {
              const on = s.pick.includes(r.id);
              return (
                <button key={r.id} type="button" class={r.lock ? 'rcell rcell--locked' : 'rcell'} aria-pressed={on} aria-disabled={r.lock ? 'true' : undefined}
                  data-focus={f?.id === r.id ? 'true' : undefined}
                  onClick={() => { store.set({ focus: r.id }); if (!r.lock) a.togglePick(r.id); }}>
                  <span class="rcell__img">{r.img ? <img src={r.img} alt="" draggable={false} /> : null}</span>
                  <span class="rcell__name">{r.name}</span>
                </button>
              );
            })}
          </div>
          {f ? (
            <div class="hcard" aria-live="polite">
              <h3 class="hcard__name">{f.name}</h3>
              <p class="hcard__stats num"><span>{t('squad.hp')} {f.hp}</span><span>{f.weight}</span></p>
              <dl class="hcard__list">
                <dt>{t('squad.launch')}</dt><dd>{f.launch}</dd>
                <dt>{t('squad.bump')}</dt><dd>{f.bump}</dd>
                <dt>{t('squad.weak')}</dt><dd>{f.weak}</dd>
              </dl>
              {f.lock ? <p class="hcard__lock">{t('hub.locked')} · {f.lock}</p> : null}
            </div>
          ) : null}
        </div>
        <div class="squad-screen__foot">
          <button type="button" class="cta" id="btn-squad-go" disabled={n !== 3} onClick={a.go}>{n === 3 ? t('squad.go') : t('squad.need')}</button>
        </div>
      </div>
    </div>
  );
}
