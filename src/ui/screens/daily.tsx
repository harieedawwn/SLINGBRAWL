import { t } from '../i18n';
import { IconClose } from '../icons';
import { useStore, type Store } from '../store';

/** Thử thách ngày: fixed squad and arena per date, personal best only. */
export function DailyScreen({ store, onStart, onBack }: { store: Store; onStart(): void; onBack(): void }) {
  const s = useStore(store);
  const p = s.profile;
  const num = (n: number): string => (n > 0 ? String(n) : t('daily.none'));
  if (s.screen !== 'daily' || s.rotate) return null;
  return (
    <div class="overlay overlay--squad">
      <div class="squad-screen" role="dialog" aria-modal="true" aria-label={t('daily.title')}>
        <div class="squad-screen__head">
          <button type="button" class="ibtn" aria-label={t('daily.back')} title={t('daily.back')} onClick={onBack}><IconClose /></button>
          <h2 class="sheet__title">{t('daily.title')}</h2>
          <span class="chip num squad-screen__count">{t('daily.date', { d: p.dayLabel })}</span>
        </div>
        <p class="tiers__desc">{t('daily.desc')}</p>
        <dl class="stats-list num daily__list">
          <div class="stats-list__row"><dt>{t('daily.squad')}</dt><dd>{p.dailySquad.join(' · ')}</dd></div>
          <div class="stats-list__row"><dt>{t('daily.arena')}</dt><dd>{p.dailyArena}</dd></div>
          <div class="stats-list__row"><dt>{t('daily.today')}</dt><dd>{num(p.dailyToday)}</dd></div>
          <div class="stats-list__row"><dt>{t('daily.best')}</dt><dd>{num(p.dailyBest)}</dd></div>
        </dl>
        <div class="squad-screen__foot">
          <button type="button" class="cta" id="btn-daily-go" onClick={onStart}>{p.dailyReady ? t('daily.start') : t('daily.loading')}</button>
        </div>
      </div>
    </div>
  );
}
