import { Boot } from './boot';

/** Rotate gate per platform.md: portrait and narrow, or portrait on a coarse pointer. */
const narrow = matchMedia('(orientation: portrait) and (max-width: 1024px)');
const portrait = matchMedia('(orientation: portrait)');
const coarse = matchMedia('(pointer: coarse)');

export function needsRotate(): boolean {
  return narrow.matches || (portrait.matches && (coarse.matches || Boot.env.touch));
}

export function onRotateChange(fn: (blocked: boolean) => void): void {
  let last = needsRotate();
  const check = (): void => { const v = needsRotate(); if (v !== last) { last = v; fn(v); } };
  narrow.addEventListener('change', check);
  portrait.addEventListener('change', check);
  window.addEventListener('resize', check);
}
