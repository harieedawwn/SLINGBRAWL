import { Boot } from './boot';

export type ShakeLevel = 0 | 1 | 2; // Bật, Nhẹ, Tắt
export type GfxLevel = 0 | 1 | 2; // Thấp, Trung bình, Cao

export interface Settings { sfx: boolean; music: boolean; shake: ShakeLevel; gfx: GfxLevel }

const KEY = 'sb.settings';
const DEFAULTS: Settings = { sfx: true, music: true, shake: 0, gfx: Boot.env.mobile ? 1 : 2 };

type Listener = (s: Settings) => void;
const listeners: Listener[] = [];

function load(): Settings {
  const raw = Boot.store.get<Partial<Settings> | null>(KEY, null);
  const s = { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
  if (![0, 1, 2].includes(s.shake)) s.shake = DEFAULTS.shake;
  if (![0, 1, 2].includes(s.gfx)) s.gfx = DEFAULTS.gfx;
  s.sfx = s.sfx !== false;
  s.music = s.music !== false;
  return s;
}

export const settings: Settings = load();

export function updateSettings(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
  Boot.store.set(KEY, settings);
  for (const fn of listeners) fn(settings);
}

export function onSettings(fn: Listener): () => void {
  listeners.push(fn);
  return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
}

/** Multiplier for screen shake: Bật 1, Nhẹ 0.5, Tắt 0 (and 0 with reduced motion). */
/** The player (or the OS) asked for less motion: no shake, no buzz, shorter transitions. */
export function reducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function shakeMul(): number {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  return settings.shake === 0 ? 1 : settings.shake === 1 ? 0.5 : 0;
}
