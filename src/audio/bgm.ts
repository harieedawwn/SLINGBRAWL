import { audioUrl, ioFor, loadBuffer } from './buffers';

const LEVEL = 0.22;

/** Background loop from `public/audio/bgm.mp3` if the file exists; otherwise total silence (no console error). The toggle and mix work either way. */
export class Bgm {
  private out: GainNode;
  private src: AudioBufferSourceNode | null = null;
  private buf: AudioBuffer | null = null;
  private loading = false;
  private on = false;
  private mix = 1;

  constructor(private readonly ctx: AudioContext, dest: AudioNode) {
    this.out = ctx.createGain();
    this.out.gain.value = 0.0001;
    this.out.connect(dest);
  }

  setOn(on: boolean): void {
    this.on = on;
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(on ? LEVEL * this.mix : 0.0001, t, on ? 0.8 : 0.15);
    if (on) void this.start();
  }

  /** Pause / rotate gate: play quietly. */
  setMix(mix: number): void {
    this.mix = mix;
    if (this.on) this.out.gain.setTargetAtTime(LEVEL * mix, this.ctx.currentTime, 0.1);
  }

  private async start(): Promise<void> {
    if (this.src) return;
    if (!this.buf && !this.loading) {
      this.loading = true;
      this.buf = await loadBuffer(ioFor(this.ctx), audioUrl('bgm.mp3'));
    }
    if (!this.buf || !this.on || this.src) return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.buf; s.loop = true; s.connect(this.out); s.start();
    this.src = s;
  }
}
