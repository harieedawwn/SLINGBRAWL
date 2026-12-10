import { useState } from 'preact/hooks';
import { fullscreenSupported, isStandalone } from '../platform/fullscreen';
import { settings, updateSettings, type GfxLevel, type ShakeLevel } from '../platform/settings';
import { Boot } from '../platform/boot';
import { t, tList } from './i18n';
import { IconClose } from './icons';
import { useStore, type Store } from './store';

export function RotateGate({ store }: { store: Store }) {
  const s = useStore(store);
  if (!s.rotate) return null;
  return (
    <div class="rotate" role="dialog" aria-modal="true" aria-label={t('rotate.title')}>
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

/** The setting rows, shared by the pause sheet and the menu settings sheet. */
export function SettingsBody({ fullscreen, onFullscreen }: { fullscreen: boolean; onFullscreen(): void }) {
  const [, force] = useState(0);
  const set = (p: Parameters<typeof updateSettings>[0]): void => { updateSettings(p); force((n) => n + 1); };
  const onOff = [t('settings.on'), t('settings.off')];
  const iosHint = Boot.env.ios && !fullscreenSupported && !isStandalone();
  return (
    <>
      <Seg label={t('settings.sfx')} opts={onOff} value={settings.sfx ? 0 : 1} onPick={(i) => set({ sfx: i === 0 })} />
      <Seg label={t('settings.music')} opts={onOff} value={settings.music ? 0 : 1} onPick={(i) => set({ music: i === 0 })} />
      <Seg label={t('settings.shake')} opts={tList('settings.shakeOpts')} value={settings.shake} onPick={(i) => set({ shake: i as ShakeLevel })} />
      <Seg label={t('settings.graphics')} opts={tList('settings.graphicsOpts')} value={settings.gfx} onPick={(i) => set({ gfx: i as GfxLevel })} />
      {fullscreenSupported && !fullscreen ? <button type="button" class="btn" onClick={onFullscreen}>{t('pause.fullscreen')}</button> : null}
      {iosHint ? <p class="note">{t('pause.iosHint')}</p> : null}
    </>
  );
}

/** Settings from the title or the hub (not mid-run). */
export function SettingsSheet({ store, onClose, onFullscreen }: { store: Store; onClose(): void; onFullscreen(): void }) {
  const s = useStore(store);
  if (!s.settingsOpen || s.started || s.rotate) return null;
  return (
    <div class="sheet-wrap" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={t('title.settings')}>
        <div class="sheet__head">
          <h2 class="sheet__title">{t('title.settings')}</h2>
          <button type="button" class="ibtn" aria-label={t('title.back')} onClick={onClose}><IconClose /></button>
        </div>
        <div class="sheet__body"><SettingsBody fullscreen={s.fullscreen} onFullscreen={onFullscreen} /></div>
      </div>
    </div>
  );
}

export function PauseSheet({ store, actions }: { store: Store; actions: PauseActions }) {
  const s = useStore(store);
  const [asking, setAsking] = useState(false);
  if (!s.paused || !s.started || s.rotate) return null;
  return (
    <div class="sheet-wrap" onClick={(e) => { if (e.target === e.currentTarget) actions.resume(); }}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={t('pause.title')}>
        <div class="sheet__head">
          <h2 class="sheet__title">{t('pause.title')}</h2>
          <button type="button" class="ibtn" aria-label={t('pause.resume')} onClick={actions.resume}><IconClose /></button>
        </div>
        <div class="sheet__body"><SettingsBody fullscreen={s.fullscreen} onFullscreen={actions.fullscreen} /></div>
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
