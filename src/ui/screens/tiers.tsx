import { t } from '../i18n';
import { IconClose } from '../icons';
import { useStore, type Store } from '../store';

export interface TierActions { pick(tier: number): void; startTier(): void; startEndless(): void }

/** Cấp khó 1-10 for the main run, plus the Vô tận door. */
export function TiersScreen({ store, a, onBack }: { store: Store; a: TierActions; onBack(): void }) {
  const s = useStore(store);
  const p = s.profile;
  const fx = p.tierFx.filter((x) => x.tier <= p.tierPick);
  if (s.screen !== 'tiers' || s.rotate) return null;
  return (
    <div class="overlay overlay--squad">
      <div class="squad-screen" role="dialog" aria-modal="true" aria-label={t('tiers.title')}>
        <div class="squad-screen__head">
          <button type="button" class="ibtn" aria-label={t('tiers.back')} title={t('tiers.back')} onClick={onBack}><IconClose /></button>
          <h2 class="sheet__title">{t('tiers.title')}</h2>
        </div>
        <div class="tiers__cols">
          <section class="tiers__col" aria-label={t('tiers.title')}>
            {p.tierOpen ? (
              <>
                <div class="tiers__step">
                  <button type="button" class="ibtn" aria-label={t('tiers.lower')} disabled={p.tierPick <= 0} onClick={() => a.pick(p.tierPick - 1)}>−</button>
                  <strong class="tiers__lvl num">{p.tierPick === 0 ? t('tiers.startPlain') : t('tiers.level', { n: p.tierPick })}</strong>
                  <button type="button" class="ibtn" aria-label={t('tiers.higher')} disabled={p.tierPick >= p.tierTop} onClick={() => a.pick(p.tierPick + 1)}>+</button>
                </div>
                <ul class="tiers__fx">
                  {fx.length === 0 ? <li>{t('tiers.none')}</li> : fx.flatMap((x) => x.lines.map((l) => <li key={`${x.tier}-${l}`}>{l}</li>))}
                </ul>
                {p.tierPick > 0 ? <p class="tiers__reward num">{t('tiers.reward', { pct: p.tierRewardPct * p.tierPick })}</p> : null}
                <button type="button" class="cta" id="btn-tier-go" onClick={a.startTier}>{p.tierPick === 0 ? t('tiers.startPlain') : t('tiers.start', { n: p.tierPick })}</button>
              </>
            ) : <p class="tiers__desc">{t('tiers.locked')}</p>}
          </section>
          <section class="tiers__col" aria-label={t('tiers.endlessTitle')}>
            <h3 class="tiers__h">{t('tiers.endlessTitle')}</h3>
            <p class="tiers__desc">{p.endlessOpen ? t('tiers.endlessDesc') : t('tiers.endlessLocked')}</p>
            {p.endlessOpen ? <p class="tiers__reward num">{t('tiers.endlessBest', { n: p.endlessBest })}</p> : null}
            <button type="button" class="cta" id="btn-endless-go" disabled={!p.endlessOpen} onClick={a.startEndless}>{t('tiers.endlessStart')}</button>
          </section>
        </div>
      </div>
    </div>
  );
}
