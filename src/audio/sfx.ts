/** Procedural Web Audio (0 MB). Starts only after a user gesture (init). */
import { audioUrl, ioFor, loadBuffer } from './buffers';
import { Bgm } from './bgm';
import { ComboPicker } from './combo';

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const VOL = 0.75;

type AC = typeof AudioContext;

export class Sfx {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private lp!: BiquadFilterNode;
  private noise!: AudioBuffer;
  private aimOsc: OscillatorNode | null = null;
  private aimGain: GainNode | null = null;
  private aimF: BiquadFilterNode | null = null;
  private slowOn = false;
  private duck = false;
  private music: Bgm | null = null;
  private combo: (AudioBuffer | null)[] = [];
  private readonly picker = new ComboPicker();
  private last = new Map<string, number>();
  constructor(public on: boolean, private musicOn = true) {}

  init(): void {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const Ctor: AC | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor(); this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000;
    this.master = ctx.createGain(); this.master.gain.value = this.level();
    this.master.connect(this.lp); this.lp.connect(comp); comp.connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.music = new Bgm(ctx, this.lp);
    this.music.setOn(this.musicOn);
    // combo milestones: decoded once so they play without delay on phones
    for (let i = 0; i < 5; i++) void loadBuffer(ioFor(ctx), audioUrl(`sfx/combo_tier_${i + 1}.mp3`)).then((b) => { this.combo[i] = b; });
  }

  setMusic(on: boolean): void { this.musicOn = on; this.music?.setOn(on); }

  /** Mix guard: with 14 enemies on court the same cue must not stack. False when `key` played less than `gap` s ago. */
  private gate(key: string, gap: number): boolean {
    if (!this.ctx) return false;
    const now = this.ctx.currentTime;
    if (now - (this.last.get(key) ?? -1) < gap) return false;
    this.last.set(key, now);
    return true;
  }

  private level(): number { return this.on ? (this.duck ? 0.15 : VOL) : 0; }
  private applyLevel(): void { if (this.ctx) this.master.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.03); this.music?.setMix(this.duck ? 0.35 : 1); }
  setOn(on: boolean): void { this.on = on; this.applyLevel(); }
  /** Rotate gate / pause: keep the context but play quietly. */
  setDuck(d: boolean): void { this.duck = d; this.applyLevel(); }
  suspend(): void { void this.ctx?.suspend(); }
  resume(): void { if (this.ctx && (this.on || this.musicOn)) void this.ctx.resume(); }

  private ok(): boolean { return !!this.ctx && this.ctx.state === 'running'; }
  private env(g: GainNode, t: number, a: number, peak: number, dur: number): void {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  private osc(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, a = 0.004, delay = 0): void {
    if (!this.ok()) return;
    const ctx = this.ctx!; const t = ctx.currentTime + delay; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.9);
    this.env(g, t, a, vol, dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  private nz(type: BiquadFilterType, f0: number, f1: number, q: number, dur: number, vol: number, a = 0.004, delay = 0): void {
    if (!this.ok()) return;
    const ctx = this.ctx!; const t = ctx.currentTime + delay; const s = ctx.createBufferSource(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
    s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this.env(g, t, a, vol, dur); s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  /** Low-pass everything during slow-mo. */
  slow(scale: number): void {
    const z = scale < 0.6; if (z === this.slowOn || !this.ctx) return; this.slowOn = z;
    this.lp.frequency.setTargetAtTime(z ? 1100 : 18000, this.ctx.currentTime, 0.06);
  }
  aimStart(): void {
    if (!this.ok() || this.aimOsc) return;
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 55;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    o.connect(f); f.connect(g); g.connect(this.master); o.start();
    this.aimOsc = o; this.aimF = f; this.aimGain = g;
  }
  /** Rubber stretch while aiming. */
  aim(p: number): void {
    if (!this.aimOsc || !this.ctx) return; const t = this.ctx.currentTime;
    this.aimOsc.frequency.setTargetAtTime(55 + p * 85, t, 0.04); this.aimF!.frequency.setTargetAtTime(220 + p * 380, t, 0.04); this.aimGain!.gain.setTargetAtTime(0.01 + p * 0.03, t, 0.04);
  }
  aimEnd(): void {
    if (!this.aimOsc || !this.ctx) return;
    this.aimGain!.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02); this.aimOsc.stop(this.ctx.currentTime + 0.1);
    this.aimOsc = null; this.aimGain = null; this.aimF = null;
  }
  launch(p: number): void { this.nz('bandpass', 380, 2600, 1.2, 0.16, 0.5 * (0.4 + p)); this.osc('sine', 150, 55, 0.14, 0.35 * p); }
  wall(v: number): void { const k = clamp(v / 18, 0.1, 1); this.osc('sine', 190, 62, 0.13, 0.55 * k); this.nz('lowpass', 900, 300, 0.7, 0.06, 0.18 * k); }
  /** Bụp-boing: sine drop 170→65 Hz plus a soft rubber layer 280→190 Hz, gone in 130 ms. */
  tyre(v: number): void { const k = clamp(v / 18, 0.25, 1); this.osc('sine', 170, 65, 0.13, 0.5 * k, 0.003); this.osc('sine', 280, 190, 0.13, 0.22 * k, 0.003); }
  /** Combo milestone (chain 3/5/8/12/18): the highest newly reached tier, once per shot. */
  comboChain(chain: number): void {
    const tier = this.picker.pick(chain);
    const buf = tier === null ? null : this.combo[tier];
    if (!buf || !this.ok()) return;
    const src = this.ctx!.createBufferSource(); const g = this.ctx!.createGain(); g.gain.value = 0.9;
    src.buffer = buf; src.connect(g); g.connect(this.master); src.start();
  }
  /** New shot: combo milestones can play again. */
  shotStart(): void { this.picker.reset(); }
  /** Bell; `semitone` from C5. */
  bell(semitone: number): void {
    const f = 523.25 * Math.pow(2, semitone / 12);
    this.osc('sine', f, f, 0.55, 0.32, 0.003); this.osc('sine', f * 2.005, f * 2.005, 0.3, 0.11, 0.003); this.osc('triangle', f / 2, f / 2, 0.22, 0.14, 0.003);
  }
  /** Warm wood/plastic thud: 25 ms bandpass tick + 120–160 Hz body, pitch ±6% so it never repeats exactly. */
  hit(v: number): void { if (!this.gate('hit', 0.03)) return; const k = clamp(v / 16, 0.25, 1); const p = 1 + (Math.random() - 0.5) * 0.12; this.nz('bandpass', 900 * p, 500 * p, 1.2, 0.025, 0.3 * k); this.osc('sine', 160 * p, 120 * p, 0.11, 0.4 * k); }
  pop(): void { if (!this.gate('pop', 0.05)) return; this.osc('sine', 300, 120, 0.1, 0.3); this.nz('lowpass', 900, 250, 0.7, 0.12, 0.16); }
  bonk(): void { this.osc('sine', 980, 760, 0.08, 0.16); this.osc('sine', 1460, 1200, 0.07, 0.09, 0.003, 0.03); }
  tick(): void { this.osc('sine', 1320, 1320, 0.06, 0.08); }
  /** Enemy wind-up: rising whine over the telegraph. */
  windup(seconds: number): void { if (!this.gate('windup', 0.35)) return; this.osc('sawtooth', 220, 880, seconds, 0.04, 0.08); this.osc('sine', 440, 1320, seconds, 0.05, 0.08); }
  /** Interrupt: metal clank + bell. */
  interrupt(): void { this.nz('bandpass', 3200, 1800, 6, 0.12, 0.35); this.osc('square', 620, 590, 0.08, 0.1); this.bell(12); }
  teamHit(): void { this.osc('sine', 95, 45, 0.25, 0.6); this.nz('lowpass', 400, 120, 0.7, 0.2, 0.3); }
  wallSlam(): void { this.nz('lowpass', 1600, 200, 0.9, 0.22, 0.55); this.osc('sine', 120, 40, 0.22, 0.6); this.osc('square', 80, 50, 0.1, 0.08, 0.002, 0.02); }
  /** Enemy lunge. */
  dash(): void { if (!this.gate('dash', 0.12)) return; this.nz('bandpass', 500, 1800, 1.4, 0.18, 0.4); this.osc('sine', 180, 90, 0.16, 0.2); }
  /** Enemy spits a blob. */
  spit(): void { if (!this.gate('spit', 0.12)) return; this.osc('sine', 300, 90, 0.14, 0.3); this.nz('lowpass', 1800, 300, 0.8, 0.12, 0.3); }
  /** Burst / firecracker blast. */
  boom(big: boolean): void { this.nz('lowpass', big ? 2400 : 1600, 120, 0.8, big ? 0.5 : 0.3, big ? 0.8 : 0.5); this.osc('sine', big ? 110 : 150, 35, big ? 0.45 : 0.25, big ? 0.8 : 0.5); }
  blocked(): void { this.bonk(); this.nz('bandpass', 2800, 1600, 5, 0.1, 0.25); }
}
