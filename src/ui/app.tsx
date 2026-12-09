import { Hud, type HudActions, type HudRefs } from './hud';
import { GameOverCard, PauseSheet, RotateGate, StartCard, type PauseActions } from './overlays';
import type { Store } from './store';

export interface AppProps { store: Store; refs: HudRefs; charges: number; hud: HudActions; pause: PauseActions; onPlay(): void; onRestart(): void }

export function App(p: AppProps) {
  return (
    <>
      <Hud store={p.store} actions={p.hud} refs={p.refs} charges={p.charges} />
      <StartCard store={p.store} onPlay={p.onPlay} />
      <GameOverCard store={p.store} onRestart={p.onRestart} />
      <PauseSheet store={p.store} actions={p.pause} />
      <RotateGate store={p.store} />
    </>
  );
}
