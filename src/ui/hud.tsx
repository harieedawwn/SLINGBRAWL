import { useEffect, useRef } from 'preact/hooks';
import { t } from './i18n';
import { IconPause } from './icons';
import { useStore, type Store } from './store';

export interface HudActions { select(id: string): void; pause(): void }

/** Refs the frame loop writes to directly (no re-render per frame). */
export interface HudRefs { pips: HTMLDivElement | null; top: HTMLDivElement | null; bottom: HTMLDivElement | null }

export function Hud({ store, actions, refs, charges }: { store: Store; actions: HudActions; refs: HudRefs; charges: number }) {
  const s = useStore(store);
  const pips = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => { refs.pips = pips.current; refs.top = top.current; refs.bottom = bottom.current; });
  const hpPct = s.hpMax > 0 ? Math.max(0, Math.min(1, s.hp / s.hpMax)) : 0;
  return (
    <div class={`hud${s.started ? '' : ' off'}`}>
      <div class="band band--top" ref={top}>
        <div class="chip brand">
          <span class="brand__name">SLINGBRAWL</span>
          <span class="brand__wave num">{s.run.boss ? t('hud.bossWave') : t('hud.wave', { current: s.wave, total: s.waveTotal })}</span>
        </div>
        <div class="center">
        <div class="chip teamhp" role="meter" aria-label={t('hud.teamHp')} aria-valuemin={0} aria-valuemax={s.hpMax} aria-valuenow={s.hp}>
          <span class="teamhp__label">{t('hud.teamHp')}</span>
          <span class="teamhp__bar"><span class="teamhp__fill" style={{ transform: `scaleX(${hpPct})` }} /></span>
          <span class="teamhp__val num">{Math.ceil(s.hp)}/{s.hpMax}</span>
        </div>
        {s.boss ? (
          <div class={`chip bosshp${s.boss.stunned ? ' stun' : ''}`} role="meter" aria-label={s.boss.name} aria-valuemin={0} aria-valuemax={s.boss.hpMax} aria-valuenow={s.boss.hp}>
            <span class="bosshp__name">{s.boss.name}</span>
            <span class="teamhp__bar"><span class="bosshp__fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, s.boss.hp / Math.max(1, s.boss.hpMax)))})` }} /></span>
            <span class="bosshp__phase num">{s.boss.stunned ? t('boss.stun') : t('hud.phase', { n: s.boss.phase })}</span>
          </div>
        ) : null}
        </div>
        <button type="button" class="ibtn" aria-label={t('hud.pause')} title={t('hud.pause')} onClick={actions.pause}><IconPause /></button>
      </div>
      {s.intro ? <div class="bossintro" role="status"><span class="bossintro__name">{s.intro.name}</span><span class="bossintro__line">{s.intro.line}</span></div> : null}
      <div class="band band--bottom" ref={bottom}>
        <div class="squad">
          {s.heroes.map((h) => (
            <button key={h.id} type="button" class={`portrait${h.busy ? ' busy' : ''}`} aria-label={h.name} title={h.name}
              aria-pressed={s.selected === h.id} onClick={() => actions.select(h.id)}>
              {h.img ? <img src={h.img} alt="" draggable={false} /> : null}
            </button>
          ))}
          <div class="chip pips" ref={pips} aria-label={t('hud.charges')} role="img">
            {Array.from({ length: charges }, (_, i) => <span key={i} class="pip" />)}
          </div>
        </div>
        <div class={`hint${s.hint ? '' : ' hide'}`}>{s.hint}</div>
        <div class="chip stats num">
          <span class="coins">{t('hud.coins', { n: s.run.coins })}</span>
          <span class="long"> · {t('hud.relics', { n: s.run.relics.length })} · {t('hud.best', { n: s.best })} · {t('hud.kills', { n: s.kills })}</span>
          <span class="short"> · {t('hud.relics', { n: s.run.relics.length })} · x{s.best}</span>
        </div>
      </div>
    </div>
  );
}
