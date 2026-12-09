import type { GameData } from '../data';
import { bellSemitone } from '../core/sim';
import type { EventBus } from '../core/events';
import { Sfx } from './sfx';

export { Sfx };

/** Core events -> sounds. */
export function bindAudio(sfx: Sfx, bus: EventBus, data: GameData): () => void {
  const bal = data.balance;
  const span = bal.aim.launchMax - bal.aim.launchMin;
  const offs = [
    bus.on('launch', (e) => sfx.launch(Math.max(0.1, Math.min(1, (e.speed - bal.aim.launchMin) / span)))),
    bus.on('wall', (e) => { if (e.bodyKind === 'hero' && e.speed > 1.5) { sfx.wall(e.speed); if (e.speed > 13) sfx.bonk(); } }),
    bus.on('bumper', (e) => sfx.tyre(e.speed)),
    bus.on('allyBump', (e) => sfx.bell(bellSemitone(e.chain - 1))),
    bus.on('enemyHit', (e) => { if (e.shotId) sfx.hit(e.impact); }),
    bus.on('kill', () => sfx.pop()),
    bus.on('windupStart', (e) => sfx.windup(data.enemies.find((d) => d.id === e.enemyDef)?.attack.telegraph ?? 1.2)),
    bus.on('interrupt', () => sfx.interrupt()),
    bus.on('teamHit', () => sfx.teamHit()),
    bus.on('wallSlam', () => sfx.wallSlam()),
    bus.on('domino', () => sfx.wallSlam()),
    bus.on('blocked', () => sfx.blocked()),
    bus.on('attack', (e) => { if (e.kind === 'dash') sfx.dash(); else if (e.kind === 'spit') sfx.spit(); else sfx.boom(e.kind === 'fuse'); }),
  ];
  return () => offs.forEach((f) => f());
}
