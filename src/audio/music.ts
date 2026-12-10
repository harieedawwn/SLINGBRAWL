/**
 * "Mái Nhà Chiều" — the one background loop. Written for SLINGBRAWL as code (CC0, see assets/CREDITS.md):
 * 92 BPM, C major pentatonic, 8 bars of soft bass, off-beat plucks, a light shaker and a lazy lead.
 * Look-ahead scheduler on the shared AudioContext; plays through its own gain so the mix stays under the SFX.
 */
const BPM = 92;
const STEP = 60 / BPM / 4; // 16th note
const BARS = 8;
const LEVEL = 0.16;

// Chord roots per bar (semitones from C3) and the triad they colour: C, Am, F, G, C, Em, F, G.
const ROOTS = [0, -3, 5, 7, 0, 4, 5, 7];
const MINOR = [false, true, false, false, false, true, false, false];
// Lead: 16 steps per bar, -1 = rest; pentatonic degrees above C5.
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const LEAD: number[][] = [
  [4, -1, -1, 3, -1, -1, 2, -1, -1, -1, 1, -1, 2, -1, -1, -1],
  [-1, -1, 1, -1, 0, -1, -1, -1, 1, -1, 2, -1, -1, -1, -1, -1],
  [3, -1, -1, 4, -1, -1, 5, -1, -1, -1, 4, -1, 3, -1, -1, -1],
  [2, -1, -1, -1, 3, -1, 2, -1, 1, -1, -1, -1, -1, -1, -1, -1],
  [4, -1, -1, 3, -1, -1, 2, -1, -1, -1, 3, -1, 4, -1, 5, -1],
  [-1, -1, 4, -1, 3, -1, -1, -1, 2, -1, -1, -1, 1, -1, -1, -1],
  [3, -1, 4, -1, 5, -1, -1, 6, -1, -1, 5, -1, 4, -1, -1, -1],
  [3, -1, -1, -1, 2, -1, -1, -1, 1, -1, -1, -1, -1, -1, -1, -1],
];

const hz = (semiFromC4: number): number => 261.63 * Math.pow(2, semiFromC4 / 12);

export class Music {
  private out: GainNode;
  private timer: number | null = null;
  private next = 0;
  private step = 0;
  private on = false;
  private mix = 1;

  constructor(private readonly ctx: AudioContext, dest: AudioNode, private readonly noise: AudioBuffer) {
    this.out = ctx.createGain();
    this.out.gain.value = 0.0001;
    this.out.connect(dest);
  }

  setOn(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(on ? LEVEL * this.mix : 0.0001, t, on ? 0.8 : 0.15);
    if (on && this.timer === null) {
      this.next = t + 0.1; this.step = 0;
      this.timer = window.setInterval(() => this.pump(), 30);
    } else if (!on && this.timer !== null) {
      const id = this.timer; this.timer = null;
      window.setTimeout(() => { if (!this.on) window.clearInterval(id); else this.timer = id; }, 600);
    }
  }

  /** Pause / rotate gate: play quietly. */
  setMix(mix: number): void {
    this.mix = mix;
    if (this.on) this.out.gain.setTargetAtTime(LEVEL * mix, this.ctx.currentTime, 0.1);
  }

  private pump(): void {
    if (this.ctx.state !== 'running') { this.next = this.ctx.currentTime + 0.1; return; }
    if (this.next < this.ctx.currentTime - 0.2) this.next = this.ctx.currentTime + 0.05; // tab was asleep
    while (this.next < this.ctx.currentTime + 0.12) {
      this.play(this.step, this.next);
      this.next += STEP;
      this.step = (this.step + 1) % (BARS * 16);
    }
  }

  private play(i: number, t: number): void {
    const bar = (i / 16) | 0; const s = i % 16;
    const root = ROOTS[bar]!; const third = MINOR[bar] ? 3 : 4;
    if (s === 0 || s === 8 || s === 11) this.tone('triangle', hz(root - 24), t, s === 11 ? 0.18 : 0.32, 0.42);
    if (s === 4 || s === 12) for (const k of [0, third, 7]) this.tone('sine', hz(root + k), t, 0.22, 0.07);
    if (s % 2 === 0) this.shaker(t, s % 4 === 2 ? 0.05 : 0.025);
    const deg = LEAD[bar]![s]!;
    if (deg >= 0) { const f = hz(12 + PENTA[deg]!); this.tone('sine', f, t, 0.36, 0.13); this.tone('triangle', f * 2, t, 0.12, 0.025); }
  }

  private tone(type: OscillatorType, f: number, t: number, dur: number, vol: number): void {
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  }

  private shaker(t: number, vol: number): void {
    const s = this.ctx.createBufferSource(); const f = this.ctx.createBiquadFilter(); const g = this.ctx.createGain();
    s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 6000;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, (t * 7.31) % 0.9); s.stop(t + 0.08);
  }
}
