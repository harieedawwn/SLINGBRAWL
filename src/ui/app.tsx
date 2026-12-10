import { DraftScreen, RestScreen, type RunActions } from './draft/draft';
import { Hud, type HudActions, type HudRefs } from './hud';
import { PauseSheet, RotateGate, SettingsSheet, type PauseActions } from './overlays';
import { HubScreen, SquadScreen, TitleScreen, type MenuActions } from './screens/menu';
import { CollectionScreen } from './screens/collection';
import { TrophiesScreen } from './screens/trophies';
import { GachaScreen, type GachaActions } from './screens/gacha';
import { DailyScreen } from './screens/daily';
import { TiersScreen, type TierActions } from './screens/tiers';
import { ResultCard } from './screens/result';
import type { Store } from './store';

export interface AppProps {
  store: Store; refs: HudRefs; charges: number; hud: HudActions; pause: PauseActions; run: RunActions;
  menu: MenuActions; gacha: GachaActions; tiers: TierActions; startDaily(): void; onRestart(): void; onHub(): void; closeSettings(): void; fullscreen(): void;
}

export function App(p: AppProps) {
  return (
    <>
      <Hud store={p.store} actions={p.hud} refs={p.refs} charges={p.charges} />
      <TitleScreen store={p.store} a={p.menu} />
      <HubScreen store={p.store} a={p.menu} />
      <SquadScreen store={p.store} a={p.menu} />
      <CollectionScreen store={p.store} onBack={p.menu.toHub} setTab={p.menu.setDexTab} />
      <TrophiesScreen store={p.store} onBack={p.menu.toHub} />
      <GachaScreen store={p.store} a={p.gacha} onBack={p.menu.toHub} />
      <DailyScreen store={p.store} onStart={p.startDaily} onBack={p.menu.toHub} />
      <TiersScreen store={p.store} a={p.tiers} onBack={p.menu.toHub} />
      <SettingsSheet store={p.store} onClose={p.closeSettings} onFullscreen={p.fullscreen} />
      <DraftScreen store={p.store} actions={p.run} />
      <RestScreen store={p.store} actions={p.run} />
      <ResultCard store={p.store} onRestart={p.onRestart} onHub={p.onHub} />
      <PauseSheet store={p.store} actions={p.pause} />
      <RotateGate store={p.store} />
    </>
  );
}
