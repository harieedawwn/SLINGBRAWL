import { t, tList } from '../i18n';
import { IconClose } from '../icons';
import { useStore, type CosmeticView, type Store } from '../store';

export interface GachaActions { pull(n: 1 | 5): void; equip(id: string): void; setCat(c: 'hat' | 'trail' | 'impact'): void }
const CATS = ['hat', 'trail', 'impact'] as const;

function Cell({ it, a }: { it: CosmeticView; a: GachaActions }) {
  return (
    <li class={`gcell gcell--${it.rarity}${it.owned ? '' : ' gcell--off'}`}>
      <span class="gcell__dot" style={{ background: it.owned ? it.color : undefined }} aria-hidden="true" />
      <span class="gcell__name">{it.owned ? it.name : t('gacha.locked')}</span>
      <span class="gcell__desc">{it.owned ? it.blurb : it.rarityName}</span>
      {it.owned
        ? <button type="button" class={it.worn ? 'btn gcell__btn gcell__btn--on' : 'btn gcell__btn'} aria-pressed={it.worn} onClick={() => a.equip(it.id)}>{it.worn ? t('gacha.equipped') : t('gacha.equip')}</button>
        : null}
    </li>
  );
}

/** Máy quay đồ: spend Xu, collect hats, trails and hit effects, put them on. Looks only. */
export function GachaScreen({ store, a, onBack }: { store: Store; a: GachaActions; onBack(): void }) {
  const s = useStore(store);
  const p = s.profile;
  const names = tList('gacha.cats');
  const list = p.items.filter((i) => i.cat === p.cat);
  const have = p.items.filter((i) => i.owned).length;
  if (s.screen !== 'gacha' || s.rotate) return null;
  return (
    <div class="overlay overlay--squad">
      <div class="squad-screen" role="dialog" aria-modal="true" aria-label={t('gacha.title')}>
        <div class="squad-screen__head">
          <button type="button" class="ibtn" aria-label={t('gacha.back')} title={t('gacha.back')} onClick={onBack}><IconClose /></button>
          <h2 class="sheet__title">{t('gacha.title')}</h2>
          <span class="chip num squad-screen__count">{t('gacha.xu', { n: p.xu })}</span>
        </div>
        <div class="dex__tabs" role="tablist">
          {CATS.map((k, i) => <button key={k} type="button" role="tab" class="btn dex__tab" aria-selected={p.cat === k} onClick={() => a.setCat(k)}>{names[i]}</button>)}
        </div>
        <p class="gacha__msg" role="status" aria-live="polite">{p.msg || t('gacha.hint')} <span class="num">{t('gacha.owned', { have, total: p.items.length })}</span></p>
        <ul class="dex dex--gacha">{list.map((it) => <Cell key={it.id} it={it} a={a} />)}</ul>
        <div class="squad-screen__foot gacha__foot">
          <button type="button" class="cta" id="btn-pull1" disabled={p.xu < p.cost1} onClick={() => a.pull(1)}>{t('gacha.one', { cost: p.cost1 })}</button>
          <button type="button" class="cta" id="btn-pull5" disabled={p.xu < p.cost5} onClick={() => a.pull(5)}>{t('gacha.five', { cost: p.cost5 })}</button>
        </div>
      </div>
    </div>
  );
}
