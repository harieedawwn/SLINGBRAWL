/** Register the hand-written service worker (production builds only). */
export function registerSW(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* offline play just won't work */ });
  });
}

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: InstallEvent | null = null;

/** Tell the UI when the browser offers "install" (Chrome / Edge / Android). Not fired in iOS Safari: the settings sheet shows the manual hint there. */
export function onInstallable(fn: (on: boolean) => void): void {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; fn(true); });
  window.addEventListener('appinstalled', () => { deferred = null; fn(false); });
}

export async function promptInstall(): Promise<void> {
  const d = deferred; if (!d) return;
  deferred = null;
  try { await d.prompt(); await d.userChoice; } catch { /* dismissed */ }
}
