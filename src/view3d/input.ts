import * as THREE from 'three';
import type { Game } from '../core/sim';
import type { View } from './view';

export interface InputHooks {
  canAim(): boolean;
  uiScale(): number;
  onAimStart(): void;
  onAim(power: number): void;
  onAimEnd(): void;
  onNoCharge(): void;
  onLaunch(): void;
}

/** Touch/mouse: press picks the nearest hero (or keeps the selected one), drag back anywhere, release to launch. */
export class Input {
  private readonly ray = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly hit = new THREE.Vector3();
  private readonly scr = { x: 0, y: 0 };
  private pointer = -1;
  private sx = 0; private sz = 0;
  private heroId = '';

  constructor(private readonly canvas: HTMLCanvasElement, private readonly game: Game, private readonly view: View, private readonly hooks: InputHooks) {
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e, false));
    canvas.addEventListener('pointercancel', (e) => this.up(e, true));
    canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === this.pointer) this.cancel(); });
  }

  get aiming(): boolean { return this.pointer >= 0; }

  private ground(e: PointerEvent): boolean {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.view.stage.camera);
    return !!this.ray.ray.intersectPlane(this.plane, this.hit);
  }

  private down(e: PointerEvent): void {
    if (this.pointer >= 0 || !this.hooks.canAim() || e.button > 0) return;
    if (!this.ground(e)) return;
    const snap = this.view.snap; if (!snap) return;
    const r = this.canvas.getBoundingClientRect();
    const px = e.clientX - r.left; const py = e.clientY - r.top;
    let best = ''; let bd = Infinity;
    for (const b of snap.bodies) {
      if (b.kind !== 'hero') continue;
      this.view.toScreen(b.x, 0.5, b.z, this.scr);
      const d = Math.hypot(this.scr.x - px, this.scr.y - py);
      if (d < bd) { bd = d; best = b.defId; }
    }
    const bal = this.game.data.balance.aim;
    if (best && bd < Math.max(bal.pickRadiusMinPx, bal.pickRadiusPx * this.hooks.uiScale())) this.game.select(best);
    this.heroId = this.game.selected;
    const hb = snap.bodies.find((b) => b.kind === 'hero' && b.defId === this.heroId);
    if (!hb) return;
    this.pointer = e.pointerId;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    this.sx = this.hit.x; this.sz = this.hit.z;
    const a = this.view.aimState;
    a.heroBodyId = hb.id; a.power = 0; a.active = true;
    this.hooks.onAimStart();
  }

  private move(e: PointerEvent): void {
    if (e.pointerId !== this.pointer || !this.ground(e)) return;
    const bal = this.game.data.balance.aim;
    const dx = this.sx - this.hit.x; const dz = this.sz - this.hit.z;
    const len = Math.hypot(dx, dz);
    const a = this.view.aimState;
    if (len < bal.pullMin) { a.power = 0; this.game.setAiming(false); this.hooks.onAim(0); return; }
    a.dirX = dx / len; a.dirZ = dz / len;
    a.power = Math.min(1, (len - bal.pullMin) / (bal.pullMax - bal.pullMin));
    this.game.setAiming(true);
    this.hooks.onAim(a.power);
  }

  private up(e: PointerEvent, cancelled: boolean): void {
    if (e.pointerId !== this.pointer) return;
    const a = this.view.aimState;
    const power = a.power; const dx = a.dirX; const dz = a.dirZ;
    this.cancel();
    if (cancelled || power <= 0) return;
    if (this.game.charges < 1) { this.hooks.onNoCharge(); return; }
    if (this.game.launch(this.heroId, dx, dz, power)) this.hooks.onLaunch();
    else this.hooks.onNoCharge();
  }

  /** Drop the aim (pause, rotate gate, lost capture). */
  cancel(): void {
    if (this.pointer < 0) return;
    try { this.canvas.releasePointerCapture(this.pointer); } catch { /* ignore */ }
    this.pointer = -1;
    const a = this.view.aimState; a.active = false; a.power = 0;
    this.game.setAiming(false);
    this.hooks.onAimEnd();
  }
}
