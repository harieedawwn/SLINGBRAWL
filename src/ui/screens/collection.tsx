import { t } from '../i18n';
import { IconClose } from '../icons';
import { useStore, type DexItem, type Store } from '../store';

const TABS = ['heroes', 'enemies', 'relics'] as const;

function Cell({ it }: { it: DexItem }) {
  return (
    <li class={it.seen ? `dex__cell${it.rarity ? ` dex__cell--${it.rarity}` : ''}` : 'dex__cell dex__cell--unseen'}>
      <span class="dex__img">{it.seen && it.img ? <img src={it.img} alt="" draggable={false} /> : null}</span>
      <span class="dex__name">{it.seen ? it.name : t('collection.unseen')}</span>
      <span class="dex__desc">{it.seen ? it.desc : t('collection.unseenDesc')}</span>
    </li>
  );
}

/** Sổ tay: heroes, enemies and relics the player has met. */
export function CollectionScreen({ store, onBack, setTab }: { store: Store; onBack(): void; setTab(tab: (typeof TABS)[number]): void }) {
  const s = useStore(store);
  const list = s.dex[s.dexTab];
  const have = list.filter((i) => i.seen).length;
  if (s.screen !== 'collection' || s.rotate) return null;
  return (
    <div class="overlay overlay--squad">
      <div class="squad-screen" role="dialog" aria-modal="true" aria-label={t('collection.title')}>
        <div class="squad-screen__head">
          <button type="button" class="ibtn" aria-label={t('collection.back')} title={t('collection.back')} onClick={onBack}><IconClose /></button>
          <h2 class="sheet__title">{t('collection.title')}</h2>
          <span class="chip num squad-screen__count">{t('collection.count', { have, total: list.length })}</span>
        </div>
        <div class="dex__tabs" role="tablist">
          {TABS.map((k) => (
            <button key={k} type="button" role="tab" class="btn dex__tab" aria-selected={s.dexTab === k} onClick={() => setTab(k)}>{t(`collection.${k}`)}</button>
          ))}
        </div>
        <ul class="dex">{list.map((it) => <Cell key={it.id} it={it} />)}</ul>
      </div>
    </div>
  );
}
