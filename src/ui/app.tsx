import { DraftScreen, RestScreen, type RunActions } from './draft/draft';
import { Hud, type HudActions, type HudRefs } from './hud';
import { PauseSheet, RotateGate, StartCard, type PauseActions } from './overlays';
import { ResultCard } from './screens/result';
import type { Store } from './store';

export interface AppProps {
  store: Store; refs: HudRefs; charges: number; hud: HudActions; pause: PauseActions; run: RunActions;
  onPlay(): void; onNew(): void; onRestart(): void;
}

export function App(p: AppProps) {
  return (
    <>
      <Hud store={p.store} actions={p.hud} refs={p.refs} charges={p.charges} />
      <StartCard store={p.store} onPlay={p.onPlay} onNew={p.onNew} />
      <DraftScreen store={p.store} actions={p.run} />
      <RestScreen store={p.store} actions={p.run} />
      <ResultCard store={p.store} onRestart={p.onRestart} />
      <PauseSheet store={p.store} actions={p.pause} />
      <RotateGate store={p.store} />
    </>
  );
}
