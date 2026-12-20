import { TILE } from '../../core/constants';
import type { Npc, WorldObject } from '../../game/entities';
import type { Renderer } from '../renderer';

/** A speech bubble with its tail pointing down at (cx, bottom). Wraps to about 26 characters a line. */
export function drawBubble(rv: Renderer, text: string, cx: number, bottom: number) {
  const { ctx } = rv;
  const s = rv.scale;
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= 26) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  ctx.font = `${6 * s}px sans-serif`;
  const lh = 7.5 * s, pad = 3 * s;
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2;
  const h = lines.length * lh + pad * 1.4;
  const x = Math.round(cx - w / 2), y = Math.round(bottom - h - 3 * s);
  ctx.fillStyle = '#fbf3df';
  ctx.strokeStyle = '#5a4634';
  ctx.lineWidth = Math.max(1, s * 0.6);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3 * s);
  ctx.moveTo(cx - 2.5 * s, y + h);
  ctx.lineTo(cx, y + h + 3 * s);
  ctx.lineTo(cx + 2.5 * s, y + h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbf3df';
  ctx.fillRect(cx - 2 * s, y + h - s, 4 * s, s * 1.2);
  ctx.fillStyle = '#3a2c20';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => { ctx.fillText(l, cx, y + pad * 0.8 + i * lh); });
}

/** What the player is busy with: the creature they fight, the NPC or object they use or walk to, or the item they pick up. */
export function focusTarget(rv: Renderer): { npc?: Npc; obj?: WorldObject; x: number; y: number; color: string; hostile: boolean } | null {
  const p = rv.game.player;
  const a = p.action, act = p.activity;
  const npc = p.combatTarget && !p.combatTarget.dead ? p.combatTarget
    : a && (a.type === 'npc' || a.type === 'use-on-npc') && !a.npc.dead ? a.npc : null;
  if (npc) {
    const hostile = npc === p.combatTarget || (a?.type === 'npc' && a.option === 'Attack');
    return { npc, x: npc.x, y: npc.y, hostile, color: hostile ? '#f07858' : '#ffe07a' };
  }
  const obj = a && (a.type === 'object' || a.type === 'use-on-object') ? a.obj
    : act && (act.type === 'gather' || act.type === 'cook' || act.type === 'make') ? act.obj : undefined;
  if (obj) return { obj, x: obj.x, y: obj.y, hostile: false, color: '#ffe07a' };
  if (a?.type === 'pickup') return { x: a.gi.x, y: a.gi.y, hostile: false, color: '#ffe07a' };
  return null;
}

/**
 * A soft ring on the ground under the focus target (the sprite itself gets an outline in the
 * depth-sorted pass), so it is easy to see what a tap or the action button is working on.
 */
export function drawFocus(rv: Renderer, f: ReturnType<Renderer['focusTarget']>, t: number, now: number) {
  if (!f) return;
  let wx = f.x * TILE, wy = f.y * TILE;
  if (f.npc) { const pos = rv.mobPos(f.npc, t); wx = pos.x; wy = pos.y; }
  const { ctx, scale } = rv;
  const pulse = 0.5 + 0.5 * Math.sin(now / 260);
  const cx = rv.sx(wx + TILE / 2), cy = rv.sy(wy + TILE - 3);
  const rx = (6.5 + pulse * 0.8) * scale, ry = (3.2 + pulse * 0.4) * scale;
  const col = f.color;
  const hostile = f.hostile;
  ctx.save();
  ctx.fillStyle = hostile ? 'rgba(240, 120, 88, 0.16)' : 'rgba(255, 224, 122, 0.16)';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = scale;
  ctx.strokeStyle = 'rgba(40, 28, 12, 0.45)';
  ctx.beginPath(); ctx.ellipse(cx, cy + scale * 0.5, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.7 + 0.3 * pulse;
  ctx.strokeStyle = col;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawMarker(rv: Renderer, now: number) {
  const m = rv.marker;
  if (!m) return;
  const age = (now - m.time) / 400;
  if (age >= 1) { rv.marker = null; return; }
  const { ctx } = rv;
  const r = (1 - age) * 4 * rv.scale + rv.scale;
  const x = rv.sx(m.x), y = rv.sy(m.y);
  ctx.strokeStyle = m.color;
  ctx.lineWidth = rv.scale;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
}
