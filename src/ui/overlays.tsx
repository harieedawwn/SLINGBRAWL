import { useState } from 'preact/hooks';
import { fullscreenSupported, isStandalone } from '../platform/fullscreen';
import { settings, updateSettings, type GfxLevel, type ShakeLevel } from '../platform/settings';
import { Boot } from '../platform/boot';
import { t, tList } from './i18n';
import { IconClose } from './icons';
import { useStore, type Store } from './store';

export function StartCard({ store, onPlay }: { store: Store; onPlay(): void }) {
  const s = useStore(store);
  const lines = tList('tutorial').slice(0, 3);
  return (
    <div class="overlay" hidden={s.started || s.rotate}>
      <div class="card" role="dialog" aria-modal="true" aria-label="SLINGBRAWL">
        <h1 class="wordmark">SLINGBRAWL</h1>
        <ul class="card__list">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        <button type="button" class="cta" id="btn-play" onClick={onPlay}>{t('title.play')}</button>
      </div>
    </div>
  );
}

export function GameOverCard({ store, onRestart }: { store: Store; onRestart(): void }) {
  const s = useStore(store);
  return (
    <div class="overlay overlay--over" hidden={!s.over || s.rotate}>
      <div class="card" role="dialog" aria-modal="true" aria-label={t('result.lose')}>
        <h2 class="card__title">{t('result.lose')}</h2>
        <p class="card__sub num">{t('hud.overSub', { wave: s.wave, kills: s.kills, best: s.best })}</p>
        <button type="button" class="cta" id="btn-retry" onClick={onRestart}>{t('result.retry')}</button>
      </div>
    </div>
  );
}

export function RotateGate({ store }: { store: Store }) {
  const s = useStore(store);
  return (
    <div class="rotate" hidden={!s.rotate} role="dialog" aria-modal="true" aria-label={t('rotate.title')}>
      <div class="rotate__phone" aria-hidden="true"><span /></div>
      <p class="rotate__title">{t('rotate.title')}</p>
      <p class="rotate__sub">{t('rotate.sub')}</p>
    </div>
  );
}

function Seg({ label, opts, value, onPick }: { label: string; opts: string[]; value: number; onPick(i: number): void }) {
  return (
    <div class="row">
      <span class="row__label">{label}</span>
      <div class="seg" role="group" aria-label={label}>
        {opts.map((o, i) => <button key={o} type="button" class="seg__btn" aria-pressed={value === i} onClick={() => onPick(i)}>{o}</button>)}
      </div>
    </div>
  );
}

export interface PauseActions { resume(): void; fullscreen(): void; quit(): void }

export function PauseSheet({ store, actions }: { store: Store; actions: PauseActions }) {
  const s = useStore(store);
  const [, force] = useState(0);
  const [asking, setAsking] = useState(false);
  const set = (p: Parameters<typeof updateSettings>[0]): void => { updateSettings(p); force((n) => n + 1); };
  const onOff = [t('settings.on'), t('settings.off')];
  const iosHint = Boot.env.ios && !fullscreenSupported && !isStandalone();
  return (
    <div class="sheet-wrap" hidden={!s.paused || !s.started || s.rotate} onClick={(e) => { if (e.target === e.currentTarget) actions.resume(); }}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={t('pause.title')}>
        <div class="sheet__head">
          <h2 class="sheet__title">{t('pause.title')}</h2>
          <button type="button" class="ibtn" aria-label={t('pause.resume')} onClick={actions.resume}><IconClose /></button>
        </div>
        <div class="sheet__body">
          <Seg label={t('settings.sfx')} opts={onOff} value={settings.sfx ? 0 : 1} onPick={(i) => set({ sfx: i === 0 })} />
          <Seg label={t('settings.shake')} opts={tList('settings.shakeOpts')} value={settings.shake} onPick={(i) => set({ shake: i as ShakeLevel })} />
          <Seg label={t('settings.graphics')} opts={tList('settings.graphicsOpts')} value={settings.gfx} onPick={(i) => set({ gfx: i as GfxLevel })} />
          {fullscreenSupported && !s.fullscreen ? <button type="button" class="btn" onClick={actions.fullscreen}>{t('pause.fullscreen')}</button> : null}
          {iosHint ? <p class="note">{t('pause.iosHint')}</p> : null}
        </div>
        <div class="sheet__foot">
          {asking ? (
            <div class="ask">
              <p class="note">{t('pause.quitAsk')}</p>
              <div class="ask__btns">
                <button type="button" class="btn" onClick={() => setAsking(false)}>{t('pause.stay')}</button>
                <button type="button" class="btn btn--warn" onClick={() => { setAsking(false); actions.quit(); }}>{t('pause.leave')}</button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" class="btn btn--main" onClick={actions.resume}>{t('pause.resume')}</button>
              <button type="button" class="btn btn--warn" onClick={() => setAsking(true)}>{t('pause.quit')}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
