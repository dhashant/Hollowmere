import type { Game } from '../game/game';

/*
 * Direct movement controls: a see-through on-screen joystick + action button for touch screens,
 * and WASD / arrow keys + E for keyboards. Both feed Game.setHeldDirection, which walks the
 * player one tile per tick (two when running) for as long as a direction is held.
 */

const DEAD_ZONE = 0.28;

/** Snap a vector to one of 8 directions (or null inside the dead zone). */
export function toDir(vx: number, vy: number): { dx: number; dy: number } | null {
  const len = Math.hypot(vx, vy);
  if (len < DEAD_ZONE) return null;
  const a = Math.atan2(vy, vx);
  const oct = Math.round(a / (Math.PI / 4));
  const dirs: [number, number][] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const [dx, dy] = dirs[(oct + 8) % 8];
  return { dx, dy };
}

const sameDir = (a: { dx: number; dy: number } | null, b: { dx: number; dy: number } | null) =>
  a === b || (!!a && !!b && a.dx === b.dx && a.dy === b.dy);

export class Controls {
  readonly stick = document.createElement('div');
  readonly knob = document.createElement('div');
  readonly act = document.createElement('div');
  private stickPointer: number | null = null;
  private current: { dx: number; dy: number } | null = null;
  private keys = new Set<string>();
  private lastActLabel = '';

  constructor(private game: Game, root: HTMLElement) {
    this.stick.id = 'stick';
    this.knob.className = 'knob';
    this.stick.append(this.knob);
    this.act.id = 'act';
    root.append(this.stick, this.act);

    this.stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.stickPointer = e.pointerId;
      this.stick.setPointerCapture(e.pointerId);
      this.moveStick(e);
    });
    this.stick.addEventListener('pointermove', (e) => { if (e.pointerId === this.stickPointer) this.moveStick(e); });
    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.stickPointer) return;
      this.stickPointer = null;
      this.knob.style.transform = '';
      this.stick.classList.remove('active');
      this.setDir(null);
    };
    this.stick.addEventListener('pointerup', release);
    this.stick.addEventListener('pointercancel', release);

    this.act.addEventListener('pointerdown', (e) => { e.preventDefault(); this.act.classList.add('down'); this.doAction(); });
    const up = () => this.act.classList.remove('down');
    this.act.addEventListener('pointerup', up);
    this.act.addEventListener('pointercancel', up);

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys.clear(); this.setDir(null); });
  }

  private moveStick(e: PointerEvent) {
    const r = this.stick.getBoundingClientRect();
    const radius = r.width / 2;
    let vx = (e.clientX - (r.left + radius)) / radius;
    let vy = (e.clientY - (r.top + radius)) / radius;
    const len = Math.hypot(vx, vy);
    if (len > 1) { vx /= len; vy /= len; }
    const max = radius * 0.55;
    this.knob.style.transform = `translate(${vx * max}px, ${vy * max}px)`;
    this.stick.classList.add('active');
    this.setDir(toDir(vx, vy));
  }

  private setDir(d: { dx: number; dy: number } | null) {
    if (sameDir(d, this.current)) return;
    this.current = d;
    this.game.setHeldDirection(d);
  }

  private onKey(e: KeyboardEvent, down: boolean) {
    const map: Record<string, string> = {
      w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r',
    };
    const k = e.key.toLowerCase();
    if ((k === 'e' || k === 'f') && down && !e.repeat) { this.doAction(); return; }
    const dir = map[k];
    if (!dir) return;
    e.preventDefault();
    if (down) this.keys.add(dir); else this.keys.delete(dir);
    if (this.stickPointer !== null) return;
    const vx = (this.keys.has('r') ? 1 : 0) - (this.keys.has('l') ? 1 : 0);
    const vy = (this.keys.has('d') ? 1 : 0) - (this.keys.has('u') ? 1 : 0);
    this.setDir(vx || vy ? { dx: vx, dy: vy } : null);
  }

  private doAction() {
    const g = this.game;
    if (g.dialogue) {
      if (!g.dialogueOptions().length) g.advanceDialogue();
      return;
    }
    const c = g.contextAction();
    if (c) g.interact(c.action);
  }

  /** Refresh the action button label (called every frame; cheap). */
  update() {
    const c = this.game.contextAction();
    const label = c ? c.label : '';
    if (label === this.lastActLabel) return;
    this.lastActLabel = label;
    this.act.textContent = label || 'A';
    this.act.classList.toggle('idle', !label);
  }
}
