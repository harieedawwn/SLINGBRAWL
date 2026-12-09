type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };
type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void> };

const root = document.documentElement as FsEl;

/** True where the page can enter fullscreen (not iPhone Safari). */
export const fullscreenSupported = !!(root.requestFullscreen || root.webkitRequestFullscreen);

export function isFullscreen(): boolean {
  const d = document as FsDoc;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
}

/** Must run inside a user gesture. Fullscreen first, then landscape lock; both may fail quietly. */
export async function enterFullscreen(): Promise<void> {
  try {
    if (!isFullscreen()) {
      if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
      else root.webkitRequestFullscreen?.();
    }
  } catch { /* refused: keep playing windowed */ }
  try {
    const o = screen.orientation as LockableOrientation | undefined;
    if (o?.lock) await o.lock('landscape');
  } catch { /* not allowed outside fullscreen or unsupported */ }
}

export function exitFullscreen(): void {
  const d = document as FsDoc;
  try { if (d.exitFullscreen) void d.exitFullscreen().catch(() => {}); else d.webkitExitFullscreen?.(); } catch { /* ignore */ }
}

/** iOS home-screen app (no Fullscreen API but standalone gives the full screen). */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
}

export function onFullscreenChange(fn: () => void): void {
  document.addEventListener('fullscreenchange', fn);
  document.addEventListener('webkitfullscreenchange', fn);
}
