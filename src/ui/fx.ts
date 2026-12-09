import { t } from './i18n';

/** Floating combat text and the chain burst: plain DOM, pooled, transform/opacity only. */
export class FxLayer {
  private readonly layer: HTMLDivElement;
  private readonly chainEl: HTMLDivElement;
  private readonly chainTxt: HTMLSpanElement;
  private readonly chainSub: HTMLSpanElement;
  private chainHide = 0;

  constructor(root: HTMLElement) {
    this.layer = document.createElement('div'); this.layer.className = 'fx'; root.appendChild(this.layer);
    this.chainEl = document.createElement('div'); this.chainEl.className = 'chain'; this.chainEl.setAttribute('aria-live', 'polite');
    this.chainTxt = document.createElement('span'); this.chainTxt.className = 'chain__txt';
    this.chainSub = document.createElement('span'); this.chainSub.className = 'chain__sub';
    this.chainEl.append(this.chainTxt, this.chainSub); root.appendChild(this.chainEl);
  }

  float(sx: number, sy: number, text: string, kind: string): void {
    const el = document.createElement('div');
    el.className = `ft ft--${kind}`; el.textContent = text;
    el.style.left = `${sx}px`; el.style.top = `${sy}px`;
    this.layer.appendChild(el);
    setTimeout(() => el.remove(), 850);
    while (this.layer.childElementCount > 14) this.layer.firstChild?.remove();
  }

  chain(n: number, breakAt: number): void {
    this.chainTxt.textContent = t('hud.chain', { n });
    this.chainSub.textContent = n >= breakAt ? t('hud.overdrive') : '';
    this.chainEl.className = 'chain';
    void this.chainEl.offsetWidth;
    this.chainEl.className = `chain show${n >= breakAt ? ' l4' : n >= 3 ? ' l3' : ''}`;
    this.chainHide = 1.4;
  }

  update(dt: number): void {
    if (this.chainHide > 0) { this.chainHide -= dt; if (this.chainHide <= 0) this.chainEl.classList.add('fade'); }
  }
}
