import { t } from '../i18n';
import { useStore, type Store } from '../store';

const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** End of a run: win or defeat, with the numbers. */
export function ResultCard({ store, onRestart, onHub }: { store: Store; onRestart(): void; onHub(): void }) {
  const s = useStore(store);
  const won = s.result === 'won';
  const st = s.run.stats;
  const e = s.end;
  const endless = e.kind === 'endless';
  const chaos = e.kind === 'chaos';
  const title = endless ? t('result.endlessEnd') : chaos && !won ? t('result.chaosEnd') : won ? t('result.runWin') : t('result.lose');
  const rows: [string, string][] = [
    endless ? [t('result.endlessWave'), String(e.score)] : [t('result.waves'), t('result.wavesLine', { n: st.wave, total: st.waveTotal })],
    ...(chaos ? [[t('result.chaosBest'), String(e.best)]] as [string, string][] : []),
    ...(e.kind === 'normal' && e.tier > 0 ? [[t('tiers.title'), t('tiers.level', { n: e.tier })]] as [string, string][] : []),
    [t('result.bestChain'), `x${st.bestChain}`],
    [t('result.kills'), String(st.kills)],
    [t('result.time'), mmss(st.time)],
    [t('result.xu'), t('result.coins', { n: e.xu || st.reward })],
  ];
  if (s.result === '' || s.rotate) return null;
  return (
    <div class="overlay overlay--over">
      <div class="card card--result" role="dialog" aria-modal="true" aria-label={title}>
        <h2 class="card__title">{title}</h2>
        {won && !endless ? <p class="card__sub">{t('result.biomeWin')}</p> : null}
        <dl class="stats-list num">
          {rows.map(([k, v]) => <div key={k} class="stats-list__row"><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <div class="card__btns">
          <button type="button" class="cta" id="btn-retry" onClick={onRestart}>{t('result.retry')}</button>
          <button type="button" class="btn" id="btn-hub" onClick={onHub}>{t('result.toHub')}</button>
        </div>
      </div>
    </div>
  );
}
