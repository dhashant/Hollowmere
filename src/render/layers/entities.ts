import { TILE } from '../../core/constants';
import { hash2 } from '../../core/rng';
import { item } from '../../data/items';
import { Player, type Npc, type Mob } from '../../game/entities';
import type { Critter } from '../../game/critters';
import { charSprite } from '../characters';
import { iconCanvas, weaponLook } from '../icons';
import { C } from '../palette';
import { kOf, lw } from '../px';
import { carried, creature, creatureSize, creatureTop, shieldOverlay, weaponOverlay } from '../sprites';
import { playerGear } from './shared';
import type { Renderer } from '../renderer';

/**
 * Walk cycle: a stepping pose for the middle of each tile's move, alternating which leg steps
 * from tile to tile (frames 1 and 2), so walking toward or away from the camera reads clearly.
 */
export function walkFrame(_rv: Renderer, m: Mob, t: number): 0 | 1 | 2 {
  const moving = m.x !== m.px || m.y !== m.py;
  if (!moving || t <= 0.12 || t >= 0.88) return 0;
  return ((m.x + m.y) & 1) === 0 ? 1 : 2;
}

/** Small lunge toward the facing direction just after an attack. */
export function lunge(rv: Renderer, m: Mob) {
  const since = rv.game.tickCount - m.lastAttackTick;
  // skilling attempts (each axe swing, hammer blow, cast of the net) nudge the player the same way
  const acted = m instanceof Player && rv.game.tickCount === m.lastActionTick;
  if (since !== 0 && !acted) return { dx: 0, dy: 0 };
  const d = 2;
  return { dx: m.facing === 'left' ? -d : m.facing === 'right' ? d : 0, dy: m.facing === 'up' ? -d : m.facing === 'down' ? d : 0 };
}

export function drawNpc(rv: Renderer, n: Npc, wx: number, wy: number, t: number, lit: string | null = null, glow = 0) {
  const f = rv.walkFrame(n, t);
  const l = rv.lunge(n);
  const sprite = n.def.sprite;
  if (sprite !== 'humanoid') {
    rv.shadow(wx, wy, Math.max(9, creatureSize(sprite)[0] * 0.4));
    const bp = rv.bossPose(n, t, performance.now());
    const img = creature(sprite, n.facing, bp ? bp.f : f ? 1 : 0, bp?.pose);
    const sx = (bp?.dx ?? 0) * (n.facing === 'left' ? -1 : 1);
    if (lit) rv.blitGlow(img, wx + l.dx + sx, wy + l.dy, 0, lit, glow);
    rv.blitOnTile(img, wx + l.dx + sx, wy + l.dy);
    return;
  }
  rv.shadow(wx, wy);
  if (!n.def.look) return;
  const img = charSprite(n.def.look, n.facing, f);
  // a load held at the chest: in front of the body, or behind it when walking away
  const load = n.carry ? carried(n.carry) : null;
  const side = n.facing === 'left' ? -2 : n.facing === 'right' ? 2 : 0;
  const drawLoad = () => load && rv.blit(load, wx + TILE / 2 - lw(load) / 2 + side, wy + 4 - (f ? 1 : 0));
  if (n.facing === 'up') drawLoad();
  if (lit) rv.blitGlow(img, wx + l.dx, wy + l.dy, f ? 2 : 1, lit, glow);
  rv.blitOnTile(img, wx + l.dx, wy + l.dy, f ? 2 : 1);
  if (n.facing !== 'up') drawLoad();
}

/**
 * A critter (docs/10 §4.1): steps smoothly like any mob; fliers rise off their shadow as they
 * take off and settle as they land; hoverers bob; swimmers sit in the water with no shadow.
 */
export function drawCritter(rv: Renderer, c: Critter, wx: number, wy: number, t: number, now: number) {
  const d = c.def;
  const moving = c.x !== c.px || c.y !== c.py;
  const tick = rv.game.tickCount;
  let lift: number;
  if (d.hover) lift = 6 + Math.sin(now / 240 + c.home.x * 1.7 + c.home.y) * 1.5;
  else lift = (c.airPrev + (c.air - c.airPrev) * t) * 12;
  let pose = c.pose;
  if (moving && pose === 'idle') {
    if (d.sprite === 'deer' && c.busyUntil > tick) pose = 'bound';
    else if (d.sprite === 'rabbit') pose = 'hop';
  }
  // wings always beat in the air; walkers step only while moving; a seal shows its bark
  let frame: 0 | 1 = 0;
  if (d.hover || lift > 0.5) frame = Math.floor(now / 110 + c.home.x) % 2 ? 1 : 0;
  else if (c.callUntil > tick) frame = 1;
  else if (moving && t > 0.12 && t < 0.88) frame = 1;
  const [w] = creatureSize(d.sprite);
  if (pose !== 'swim') rv.shadow(wx, wy, Math.max(4, w * 0.45) * (lift > 0.5 ? 0.7 : 1), lift > 0.5 ? 1.2 : 1.6);
  const img = creature(d.sprite, c.facing, frame, pose);
  rv.blitOnTile(img, wx, wy, lift);
}

export function drawPlayer(rv: Renderer, wx: number, wy: number, t: number, now: number) {
  const p = rv.game.player;
  const eq = p.equipment;
  const f = rv.walkFrame(p, t);
  const l = rv.lunge(p);
  const bob = f ? 1 : 0; // a little hop on each step
  const x = wx + l.dx, y = wy + l.dy - bob;
  rv.shadow(wx, wy);
  const gear = playerGear(rv.game);
  const body = charSprite(p.appearance, p.facing, f, gear);

  const weapon = eq.weapon ? weaponLook(item(eq.weapon).icon) : null;
  const shield = eq.shield ? weaponLook(item(eq.shield).icon).color : null;
  // The weapon is in the right hand, the shield in the left, with the weapon's head always
  // pointing away from the body. The 16x21 sprite's hands are at row 16 (world y + 10): front
  // and back views at x=4 / x=11; side views reach forward to x=11 so the blade is clear of the face.
  const f2 = p.facing;
  const wpn = !weapon ? null
    : f2 === 'right' ? { img: weaponOverlay(weapon.color, weapon.kind, false, true), dx: 9.5, dy: 3, front: true }
    : f2 === 'left' ? { img: weaponOverlay(weapon.color, weapon.kind, true, true), dx: -6.5, dy: 3, front: false } // far arm: behind the body
    : f2 === 'down' ? { img: weaponOverlay(weapon.color, weapon.kind, true), dx: -2, dy: 0, front: true }
    : { img: weaponOverlay(weapon.color, weapon.kind), dx: 9, dy: 0, front: false };
  const shd = !shield ? null
    : f2 === 'down' ? { dx: 8, dy: 7, front: true }
    : f2 === 'up' ? { dx: 1, dy: 7, front: false }
    // Side views: the shield is held out in front of the chest on the left arm. Facing right that
    // arm is the far one (behind the body and the sword); facing left it's the near one (in front).
    : f2 === 'right' ? { dx: 9, dy: 3.5, front: false }
    : { dx: 0.5, dy: 4, front: true };
  const drawWeapon = (front: boolean) => { if (wpn && wpn.front === front) rv.blit(wpn.img, x + wpn.dx, y + wpn.dy); };
  const drawShield = (front: boolean) => { if (shield && shd && shd.front === front) rv.blit(shieldOverlay(shield), x + shd.dx, y + shd.dy); };

  drawShield(false); drawWeapon(false);
  rv.blitOnTile(body, x, y, 1);
  drawShield(true); drawWeapon(true);

  // Rare materials shimmer: little sparkles that twinkle in and out around the wearer.
  const glows = [gear.helm, gear.body, gear.legs, gear.cape, gear.boots, gear.hands].map((g) => g?.glow).filter((g): g is string => !!g);
  if (glows.length) rv.drawSparkles(x, y, now, glows, Math.min(5, 1 + glows.length));
}

/** Soft cool contact shadow under a sprite. */
export function shadow(rv: Renderer, wx: number, wy: number, w = 10, h = 2) {
  const { ctx } = rv;
  ctx.fillStyle = C.shadow;
  ctx.beginPath();
  ctx.ellipse(rv.sx(wx + TILE / 2), rv.sy(wy + TILE - 2), (w / 2) * rv.scale, h * rv.scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function silhouette(rv: Renderer, img: HTMLCanvasElement, color: string): HTMLCanvasElement {
  let byColor = rv.silhouettes.get(img);
  if (!byColor) { byColor = new Map(); rv.silhouettes.set(img, byColor); }
  let s = byColor.get(color);
  if (!s) {
    s = document.createElement('canvas');
    s.width = img.width; s.height = img.height;
    (s as HTMLCanvasElement & { k?: number }).k = kOf(img);
    const c = s.getContext('2d')!;
    c.drawImage(img, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, s.width, s.height);
    byColor.set(color, s);
  }
  return s;
}

/** Outline a sprite (drawn just before it) by stamping its silhouette one pixel out on each side. */
export function blitGlow(rv: Renderer, img: HTMLCanvasElement, wx: number, wy: number, lift: number, color: string, alpha: number) {
  const s = rv.silhouette(img, color);
  const ctx = rv.ctx;
  ctx.globalAlpha = alpha;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) rv.blitOnTile(s, wx + dx, wy + dy, lift);
  ctx.globalAlpha = 1;
}

export function drawSparkles(rv: Renderer, wx: number, wy: number, now: number, colors: string[], count: number) {
  const { ctx } = rv;
  const s = rv.scale;
  for (let i = 0; i < count; i++) {
    const period = 1100 + i * 170;
    const cycle = Math.floor((now + i * 397) / period);
    const ph = ((now + i * 397) % period) / period;
    const a = Math.sin(ph * Math.PI);
    const px = wx + 1 + Math.floor(hash2(cycle, i, 61) * 14);
    const py = wy - 6 + Math.floor(hash2(cycle, i, 62) * 21) - ph * 3;
    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = colors[i % colors.length];
    const cx = rv.sx(px), cy = rv.sy(py);
    ctx.fillRect(cx, cy - s, s, 3 * s); ctx.fillRect(cx - s, cy, 3 * s, s);
    ctx.fillStyle = '#fffbe8';
    ctx.fillRect(cx, cy, s, s);
  }
  ctx.globalAlpha = 1;
}

export function drawFishingSpot(rv: Renderer, wx: number, wy: number, now: number) {
  const { ctx } = rv;
  ctx.strokeStyle = 'rgba(220,240,255,0.8)';
  ctx.lineWidth = Math.max(1, rv.scale * 0.75);
  for (let i = 0; i < 2; i++) {
    const ph = ((now / 1200 + i * 0.5) % 1);
    ctx.globalAlpha = 1 - ph;
    ctx.beginPath();
    ctx.ellipse(rv.sx(wx + TILE / 2), rv.sy(wy + TILE / 2), (2 + ph * 6) * rv.scale, (1 + ph * 3) * rv.scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // A little jumping fish now and then
  const jump = (now / 1000) % 3;
  if (jump < 0.4) {
    const h = Math.sin((jump / 0.4) * Math.PI) * 5;
    ctx.fillStyle = '#c8d8e8';
    ctx.fillRect(rv.sx(wx + 9), rv.sy(wy + 6 - h), 3 * rv.scale, 1 * rv.scale);
  }
}

/**
 * While skilling: a small bar over the player's head that fills over each attempt (one swing of
 * the axe, one batch at the anvil) and starts again, with the skill's icon and a short label above it, so
 * it's always clear the character is still at it.
 */
export function drawActivity(rv: Renderer, pos: { x: number; y: number }, t: number) {
  const st = rv.game.activityStatus();
  if (!st) return;
  const { ctx } = rv;
  const s = rv.scale;
  const frac = Math.max(0, Math.min(1, (st.period - st.timer + Math.min(1, t)) / st.period));
  const bw = 16, bh = 3; // world pixels
  const x0 = pos.x + TILE / 2 - (bw + 9) / 2 + 9, y0 = pos.y - 12;
  const bx = rv.sx(x0), by = rv.sy(y0), W = bw * s, H = bh * s, r = H / 2;
  const round = (x: number, y: number, w: number, h: number) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  };
  // track
  ctx.fillStyle = 'rgba(40, 32, 22, 0.75)';
  round(bx - s * 0.5, by - s * 0.5, W + s, H + s);
  ctx.fill();
  ctx.fillStyle = '#f2ead4';
  round(bx, by, W, H);
  ctx.fill();
  // fill, with a lighter top edge
  if (frac > 0.02) {
    const fw = Math.max(H, W * frac);
    const g = ctx.createLinearGradient(0, by, 0, by + H);
    g.addColorStop(0, '#b8e08a'); g.addColorStop(1, '#5c9a3e');
    ctx.fillStyle = g;
    round(bx, by, fw, H);
    ctx.fill();
  }
  // skill icon to the left
  const icon = iconCanvas(`skill:${st.skill}`);
  const isz = 10;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(icon, rv.sx(x0 - isz - 0.5), rv.sy(y0 + bh / 2 - isz / 2), isz * s, isz * s);
  ctx.imageSmoothingEnabled = false;
  // label above the bar
  ctx.font = `700 ${Math.round(4.2 * s)}px ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, s * 0.9);
  ctx.strokeStyle = 'rgba(34, 28, 18, 0.85)';
  const lx = bx + W / 2, ly = by - H - 4.6 * s;
  ctx.strokeText(st.label, lx, ly);
  ctx.fillStyle = '#fff8e6';
  ctx.fillText(st.label, lx, ly);
}

/** How far a creature taller than a person stands above the usual overhead line (a boss). */
export function headroom(_rv: Renderer, m: Mob): number {
  if (m instanceof Player) return 0;
  const sprite = (m as Npc).def.sprite;
  return sprite === 'humanoid' ? 0 : Math.max(0, creatureSize(sprite)[1] - creatureTop(sprite) - 18);
}

/**
 * Which pose a boss is in (docs/12 §1.3): its attack's wind-up pose, quivering, while a special
 * winds up; the strike pose for two ticks after it lands; slumped while dazed; calling after it
 * summons; snapping on an ordinary blow. Null when it just stands or walks.
 */
export function bossPose(rv: Renderer, n: Npc, t: number, now: number): { pose: string; f: 0 | 1; dx: number } | null {
  if (!n.def.boss || !n.boss) return null;
  const b = n.boss, tick = rv.game.tickCount;
  const quiver = (Math.floor(now / 110) % 2) as 0 | 1;
  if (b.cast) return { pose: b.cast.atk.anim.windup, f: quiver, dx: quiver ? 0.5 : -0.5 };
  if (tick < b.stunnedUntil) return { pose: 'dazed', f: 0, dx: 0 };
  if (b.struck && tick - b.struck.tick + t < 1.6) return { pose: b.struck.atk.anim.strike, f: 0, dx: 0 };
  if (b.calledAt !== undefined && tick - b.calledAt < 3) return { pose: 'call', f: quiver, dx: 0 };
  if (tick === n.lastAttackTick && t < 0.7) return { pose: 'melee', f: 0, dx: 0 };
  return null;
}
