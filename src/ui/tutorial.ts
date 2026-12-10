import type { EventBus, EventName } from '../core/events';
import { Boot } from '../platform/boot';

const KEY = 'sb.tutorial';

interface Step {
  /** Event that shows the hint (null = shown from the start). */
  on: EventName | null;
  /** Events that finish the step. */
  done: EventName[];
  /** Longest time (seconds) the hint stays if nothing finishes it. */
  ttl: number;
}

/** Six contextual hints (one per line of locale `tutorial`). Each shows when its moment comes, then gives way. Done for good after the first draft. */
const STEPS: Step[] = [
  { on: null, done: ['launch'], ttl: 90 },
  { on: null, done: [], ttl: 0 }, // slow-mo hint: swapped in by aiming(), no timer of its own
  { on: 'launch', done: ['allyBump'], ttl: 12 },
  { on: 'windupStart', done: ['interrupt'], ttl: 7 },
  { on: 'enemyHit', done: ['wallSlam', 'domino'], ttl: 9 },
  { on: 'waveEnd', done: ['waveStart'], ttl: 60 },
];

export class Tutorial {
  private cur = -1;
  private left = 0;
  private seen = new Set<number>();
  private doneAll: boolean;

  constructor(bus: EventBus, private readonly lines: string[], private readonly set: (hint: string) => void) {
    this.doneAll = Boot.store.get<boolean>(KEY, false) === true;
    STEPS.forEach((st, i) => {
      if (st.on) bus.on(st.on, () => this.show(i));
      for (const d of st.done) bus.on(d, () => { if (this.cur === i) this.hide(); });
    });
    bus.on('waveStart', () => { if (this.seen.has(5)) this.finish(); });
    this.reset();
  }

  /** New run or a fresh start: show the opening hint again unless the tutorial is over. */
  reset(): void {
    this.seen.clear(); this.cur = -1; this.left = 0;
    if (this.doneAll) { this.set(''); return; }
    this.show(0);
  }

  private show(i: number): void {
    if (this.doneAll || this.seen.has(i)) return;
    this.seen.add(i); this.cur = i; this.left = STEPS[i]!.ttl;
    this.set(this.lines[i] ?? '');
  }

  private hide(): void { this.cur = -1; this.left = 0; this.set(''); }

  private finish(): void { this.doneAll = true; Boot.store.set(KEY, true); this.hide(); }

  /** While the player holds a pull, remind them that time slows (step 2); put the opening hint back if they let go without firing. */
  aiming(on: boolean): void {
    if (this.doneAll || this.seen.has(2)) return;
    if (on && this.cur <= 0) { this.cur = 1; this.set(this.lines[1] ?? ''); }
    else if (!on && this.cur === 1) { this.cur = 0; this.set(this.lines[0] ?? ''); }
  }

  update(dt: number): void {
    if (this.cur < 0 || this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) this.hide();
  }
}
