import { t } from '../i18n';
import { IconClose } from '../icons';
import { useStore, type Store } from '../store';

/** Thành tích: 15 achievements with progress. */
export function TrophiesScreen({ store, onBack }: { store: Store; onBack(): void }) {
  const s = useStore(store);
  const have = s.trophies.filter((x) => x.done).length;
  if (s.screen !== 'trophies' || s.rotate) return null;
  return (
    <div class="overlay overlay--squad">
      <div class="squad-screen" role="dialog" aria-modal="true" aria-label={t('trophies.title')}>
        <div class="squad-screen__head">
          <button type="button" class="ibtn" aria-label={t('trophies.back')} title={t('trophies.back')} onClick={onBack}><IconClose /></button>
          <h2 class="sheet__title">{t('trophies.title')}</h2>
          <span class="chip num squad-screen__count">{t('trophies.count', { have, total: s.trophies.length })}</span>
        </div>
        <ul class="dex dex--trophies">
          {s.trophies.map((x) => (
            <li key={x.id} class={x.done ? 'dex__cell dex__cell--done' : 'dex__cell'}>
              <span class="dex__name">{x.name}</span>
              <span class="dex__desc">{x.desc}</span>
              <span class="dex__bar" aria-hidden="true"><i style={{ transform: `scaleX(${x.need ? x.have / x.need : 0})` }} /></span>
              <span class="dex__num num">{x.done ? t('trophies.done') : `${x.have}/${x.need}`}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
