import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { useStore, type RelicView, type Store } from '../store';
import './draft.css';

export interface RunActions {
  pick(id: string): void;
  reroll(): void;
  skip(): void;
  restHeal(): void;
  restBuy(): void;
  restBoost(heroId: string): void;
}

/** Vinyl gem: one soft blob per rarity, no emoji. */
function Gem({ rarity }: { rarity: RelicView['rarity'] }) {
  return (
    <svg class={`gem gem--${rarity}`} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="25" r="19" class="gem__base" />
      <ellipse cx="18" cy="16" rx="8" ry="5" class="gem__shine" transform="rotate(-25 18 16)" />
      {rarity === 'common' ? null : <path d="M24 12l3.4 7.2 7.8 1-5.7 5.4 1.5 7.8L24 29.6 17 33.4l1.5-7.8-5.7-5.4 7.8-1z" class="gem__star" />}
    </svg>
  );
}

export function RelicCard({ r, onPick, disabled = false, label }: { r: RelicView; onPick?(): void; disabled?: boolean; label?: string }) {
  return (
    <button type="button" class={`rcard rcard--${r.rarity}`} disabled={disabled || !onPick} onClick={onPick} aria-label={`${r.name}. ${r.rarityName}. ${r.desc}`}>
      <span class="rcard__top"><Gem rarity={r.rarity} /><span class="rcard__rar">{r.rarityName}</span></span>
      <span class="rcard__name">{r.name}</span>
      <span class="rcard__desc">{r.desc}</span>
      {label ? <span class="rcard__go">{label}</span> : null}
    </button>
  );
}

function Owned({ relics }: { relics: RelicView[] }) {
  if (relics.length === 0) return null;
  return (
    <div class="owned" aria-label={t('draft.owned')}>
      {relics.map((r) => <span key={r.id} class={`owned__dot owned__dot--${r.rarity}`} title={`${r.name}: ${r.desc}`}><Gem rarity={r.rarity} /></span>)}
    </div>
  );
}

export function DraftScreen({ store, actions }: { store: Store; actions: RunActions }) {
  const s = useStore(store);
  const run = s.run;
  const open = run.phase === 'draft' && s.started && !s.rotate;
  const broke = run.coins < run.rerollCost;
  if (!open) return null;
  return (
    <div class="overlay overlay--draft">
      <div class="draft" role="dialog" aria-modal="true" aria-label={t('draft.title')}>
        <div class="draft__head">
          <h2 class="draft__title">{t('draft.title')}</h2>
          <span class="chip draft__coins num">{t('hud.coins', { n: run.coins })}</span>
        </div>
        <div class="cards">
          {run.offers.map((o) => <RelicCard key={o.id} r={o} onPick={() => actions.pick(o.id)} label={t('draft.pick')} />)}
        </div>
        <div class="draft__foot">
          <Owned relics={run.relics} />
          <button type="button" class="btn" disabled={broke} onClick={actions.reroll}>{t('draft.reroll', { cost: run.rerollCost })}</button>
          <button type="button" class="btn" onClick={actions.skip}>{t('draft.skip', { gold: run.skipGold })}</button>
        </div>
        <p class={`draft__warn${broke ? ' on' : ''}`} aria-live="polite">{broke ? t('draft.notEnough') : ''}</p>
      </div>
    </div>
  );
}

export function RestScreen({ store, actions }: { store: Store; actions: RunActions }) {
  const s = useStore(store);
  const [pick, setPick] = useState(false);
  const run = s.run;
  const open = run.phase === 'rest' && s.started && !s.rotate;
  const canBuy = run.restOffer !== null && run.coins >= run.restPrice;
  if (!open) return null;
  return (
    <div class="overlay overlay--draft">
      <div class="draft" role="dialog" aria-modal="true" aria-label={t('rest.title')}>
        <div class="draft__head">
          <h2 class="draft__title">{pick ? t('rest.pickHero') : t('rest.title')}</h2>
          <span class="chip draft__coins num">{t('hud.coins', { n: run.coins })}</span>
        </div>
        {pick ? (
          <div class="heroes">
            {s.heroes.map((h) => (
              <button key={h.id} type="button" class="hero-pick" onClick={() => { setPick(false); actions.restBoost(h.id); }}>
                <span class="hero-pick__img">{h.img ? <img src={h.img} alt="" draggable={false} /> : null}</span>
                <span class="hero-pick__name">{h.name}</span>
              </button>
            ))}
            <button type="button" class="btn" onClick={() => setPick(false)}>{t('pause.stay')}</button>
          </div>
        ) : (
          <div class="cards cards--rest">
            <button type="button" class="rcard rcard--rest" onClick={actions.restHeal}>
              <span class="rcard__name">{t('rest.heal', { pct: run.healPct })}</span>
            </button>
            {run.restOffer
              ? <RelicCard r={run.restOffer} disabled={!canBuy} onPick={canBuy ? actions.restBuy : undefined} label={t('rest.buy', { cost: run.restPrice })} />
              : <div class="rcard rcard--rest rcard--off"><span class="rcard__name">{t('rest.noRelic')}</span></div>}
            <button type="button" class="rcard rcard--rest" onClick={() => setPick(true)}>
              <span class="rcard__name">{t('rest.boost', { pct: run.boostPct })}</span>
            </button>
          </div>
        )}
        {pick ? null : <div class="draft__foot"><Owned relics={run.relics} /></div>}
      </div>
    </div>
  );
}
