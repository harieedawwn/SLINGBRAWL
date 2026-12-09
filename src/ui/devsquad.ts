import type { GameData } from '../data/schema';

/** TEMP (P05 sandbox): `?squad=a,b,c` picks the squad, `?dev` shows six chips to change it. Replaced by the real squad screen later. */
export function readSquad(data: GameData): string[] | undefined {
  const raw = new URLSearchParams(location.search).get('squad');
  if (!raw) return undefined;
  const ids = raw.split(',').filter((id) => data.heroes.some((h) => h.id === id)).slice(0, 3);
  return ids.length > 0 ? ids : undefined;
}

export function mountDevSquad(data: GameData, current: string[]): void {
  if (!new URLSearchParams(location.search).has('dev')) return;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:6px;top:60px;z-index:50;display:flex;flex-direction:column;gap:4px;font:600 12px "Be Vietnam Pro",sans-serif';
  const sel = new Set(current);
  for (const h of data.heroes.filter((x) => x.starter)) {
    const b = document.createElement('button');
    b.textContent = h.name;
    b.style.cssText = 'min-height:34px;padding:0 8px;opacity:.85;border-radius:12px;border:2px solid #fff;color:#222;background:' + (sel.has(h.id) ? '#ffd24a' : '#ffffffcc');
    b.onclick = () => {
      if (sel.has(h.id)) sel.delete(h.id); else if (sel.size < 3) sel.add(h.id); else return;
      if (sel.size === 3) { const u = new URL(location.href); u.searchParams.set('squad', [...sel].join(',')); location.href = u.toString(); }
      else b.style.background = sel.has(h.id) ? '#ffd24a' : '#ffffffcc';
    };
    box.appendChild(b);
  }
  document.body.appendChild(box);
}
