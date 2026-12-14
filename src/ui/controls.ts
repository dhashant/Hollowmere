import type { Game } from '../game/game';

/*
 * Direct movement controls: a see-through on-screen joystick + action button for touch screens,
 * and WASD / arrow keys + E for keyboards. Both feed Game.setHeldDirection, which walks the
 * player one tile per tick (two when running) for as long as a direction is held.
 *
 * The stick is read from where the thumb first landed, not from the ring's centre, so landing
 * off-centre never sets off a step. Past the rim that origin is dragged along behind the thumb,
 * so turning back is a short move, never a long slide back across the ring.
 */

const DEAD_ZONE = 0.28;
/** Half-width of a straight (up/down/left/right) zone. Wider than 22.5° so a slightly crooked thumb still walks straight. */
const STRAIGHT = (30 * Math.PI) / 180;
/** How far past a zone edge the thumb must go before the direction changes, so it doesn't flicker at the edge. */
const HYSTERESIS = (8 * Math.PI) / 180;

export type HeldDir = { dx: number; dy: number; slideY?: boolean };

const DIRS: [number, number][] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

/** Signed angle from a to b, in (-π, π]. */
const angleDiff = (a: number, b: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
};

/**
 * Snap a stick vector to one of 8 directions (or null inside the dead zone). Straight zones are 60°
 * wide and diagonal zones 30°. The previous direction is kept until the thumb is a few degrees into
 * another zone. A diagonal also notes which axis the thumb leans on (`slideY`), so a blocked
 * diagonal slides along the wall that way.
 */
export function toDir(vx: number, vy: number, prev: HeldDir | null = null): HeldDir | null {
  const len = Math.hypot(vx, vy);
  if (len < (prev ? DEAD_ZONE * 0.8 : DEAD_ZONE)) return null;
  const a = Math.atan2(vy, vx);
  const half = (i: number) => (i % 2 === 0 ? STRAIGHT : Math.PI / 4 - STRAIGHT);
  const zone = (i: number) => Math.abs(angleDiff((i * Math.PI) / 4, a));
  if (prev) {
    const i = DIRS.findIndex(([dx, dy]) => dx === prev.dx && dy === prev.dy);
    if (i >= 0 && zone(i) <= half(i) + HYSTERESIS) return withSlide(i, vx, vy);
  }
  for (let i = 0; i < 8; i++) if (zone(i) <= half(i)) return withSlide(i, vx, vy);
  return withSlide(Math.round(a / (Math.PI / 4)) & 7, vx, vy);
}

function withSlide(i: number, vx: number, vy: number): HeldDir {
  const [dx, dy] = DIRS[i];
  return dx && dy ? { dx, dy, slideY: Math.abs(vy) >= Math.abs(vx) } : { dx, dy };
}

const sameDir = (a: HeldDir | null, b: HeldDir | null) =>
  a === b || (!!a && !!b && a.dx === b.dx && a.dy === b.dy && !!a.slideY === !!b.slideY);

export class Controls {
  readonly stick = document.createElement('div');
  readonly knob = document.createElement('div');
  readonly act = document.createElement('div');
  private stickPointer: number | null = null;
  /** Where the stick reads from (client pixels): the touch-down point, dragged along past the rim. */
  private origin = { x: 0, y: 0 };
  private current: HeldDir | null = null;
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
      this.origin = { x: e.clientX, y: e.clientY };
      this.moveStick(e);
    });
    this.stick.addEventListener('pointermove', (e) => { if (e.pointerId === this.stickPointer) this.moveStick(e); });
    const release = (e: PointerEvent, flick = true) => {
      if (e.pointerId !== this.stickPointer) return;
      this.stickPointer = null;
      this.knob.style.transform = '';
      this.stick.classList.remove('active');
      this.setDir(null, flick);
    };
    this.stick.addEventListener('pointerup', (e) => release(e));
    this.stick.addEventListener('pointercancel', (e) => release(e, false));
    // The stick hides during dialogue, which drops the capture without a pointerup: let go then too,
    // or the player would walk on with nobody holding the stick.
    this.stick.addEventListener('lostpointercapture', (e) => release(e, false));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      this.keys.clear();
      if (this.stickPointer !== null) release({ pointerId: this.stickPointer } as PointerEvent, false);
      else this.setDir(null, false);
    });

    this.act.addEventListener('pointerdown', (e) => { e.preventDefault(); this.act.classList.add('down'); this.doAction(); });
    const up = () => this.act.classList.remove('down');
    this.act.addEventListener('pointerup', up);
    this.act.addEventListener('pointercancel', up);

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys.clear(); this.setDir(null, false); });
  }

  private moveStick(e: PointerEvent) {
    const radius = this.stick.getBoundingClientRect().width / 2;
    // A full push is a little short of the ring's radius, so a thumb needn't stretch to the rim.
    const reach = radius * 0.7;
    let vx = (e.clientX - this.origin.x) / reach;
    let vy = (e.clientY - this.origin.y) / reach;
    const len = Math.hypot(vx, vy);
    if (len > 1) {
      vx /= len; vy /= len;
      this.origin = { x: e.clientX - vx * reach, y: e.clientY - vy * reach };
    }
    const max = radius * 0.55;
    this.knob.style.transform = `translate(${vx * max}px, ${vy * max}px)`;
    this.stick.classList.add('active');
    this.setDir(toDir(vx, vy, this.current));
  }

  private setDir(d: HeldDir | null, flick = true) {
    if (sameDir(d, this.current)) return;
    this.current = d;
    this.game.setHeldDirection(d, flick);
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
