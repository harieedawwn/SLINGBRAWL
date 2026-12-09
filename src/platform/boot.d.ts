/** Globals from public/boot.js (loaded first in <head>). */
export interface BootEnv { touch: boolean; inApp: boolean; inAppName: string; ios: boolean; android: boolean; mobile: boolean }
export interface BootApi {
  guard<T extends (...args: never[]) => unknown>(fn: T, label?: string): T;
  loop(fn: (dt: number) => void): void;
  onPause(fn: () => void): void;
  onResume(fn: () => void): void;
  store: { get<T>(k: string, def: T): T; set(k: string, v: unknown): boolean };
  watchCanvas(c: HTMLCanvasElement): void;
  isForeign(msg: string): boolean;
  env: BootEnv;
  texts: Record<string, string>;
}
declare global { interface Window { Boot: BootApi } }
