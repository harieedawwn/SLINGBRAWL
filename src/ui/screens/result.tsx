import { t } from '../i18n';
import { useStore, type Store } from '../store';

const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** End of a run: win or defeat, with the numbers. */
export function ResultCard({ store, onRestart, onHub }: { store: Store; onRestart(): void; onHub(): void }) {
  const s = useStore(store);
  const won = s.result === 'won';
  const st = s.run.stats;
  const rows: [string, string][] = [
    [t('result.waves'), t('result.wavesLine', { n: st.wave, total: st.waveTotal })],
    [t('result.bestChain'), `x${st.bestChain}`],
    [t('result.kills'), String(st.kills)],
    [t('result.time'), mmss(st.time)],
    [t('result.reward'), t('result.coins', { n: st.reward })],
  ];
  return (
    <div class="overlay overlay--over" hidden={s.result === '' || s.rotate}>
      <div class="card card--result" role="dialog" aria-modal="true" aria-label={won ? t('result.runWin') : t('result.lose')}>
        <h2 class="card__title">{won ? t('result.runWin') : t('result.lose')}</h2>
        {won ? <p class="card__sub">{t('result.biomeWin')}</p> : null}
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
