import { TILE } from '../../core/constants';
import { hash2 } from '../../core/rng';
import type { Npc, Mob } from '../../game/entities';
import { C } from '../palette';
import { FISH_MS } from './shared';
import type { Renderer } from '../renderer';

/** Underground: darkness everywhere except a warm, gently flickering pool of light around the player. */
export function drawLanternLight(rv: Renderer, pp: { x: number; y: number }, now: number) {
  const { ctx } = rv;
  const W = rv.canvas.width, H = rv.canvas.height;
  const cx = rv.sx(pp.x + TILE / 2), cy = rv.sy(pp.y + TILE / 2);
  const r = (TILE * 4.2 + Math.sin(now / 310) * 0.6 + Math.sin(now / 127) * 0.3) * rv.scale;
  const g = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.6);
  g.addColorStop(0, 'rgba(255, 196, 120, 0.10)');
  g.addColorStop(0.45, 'rgba(40, 26, 14, 0.18)');
  g.addColorStop(1, 'rgba(14, 10, 8, 0.78)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/**
 * Big soft cloud shadows drifting slowly across the island, then a gentle sunlight grade (warm
 * from the upper left, cooler toward the lower right).
 */
export function drawAtmosphere(rv: Renderer, now: number) {
  const { ctx } = rv;
  const W = rv.canvas.width, H = rv.canvas.height;
  const CS = 10; // world pixels per cloud-texture pixel
  const size = rv.clouds.width * CS;
  const t = now / 1000;
  const ox = (((rv.camX + t * 2.4) % size) + size) % size;
  const oy = (((rv.camY + t * 1.1) % size) + size) % size;
  const step = size * rv.scale;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (let sy = -oy * rv.scale; sy < H; sy += step) {
    for (let sx = -ox * rv.scale; sx < W; sx += step) ctx.drawImage(rv.clouds, Math.floor(sx), Math.floor(sy), Math.ceil(step) + 1, Math.ceil(step) + 1);
  }
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, 'rgba(255, 236, 190, 0.10)');
  g.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  g.addColorStop(1, 'rgba(40, 60, 100, 0.10)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.imageSmoothingEnabled = false;
}

/** A few petals or leaves falling from a tree now and then, drifting east with the wind. */
export function drawDrift(rv: Renderer, colors: [string, string], wx: number, wy: number, w: number, h: number, tx: number, ty: number, now: number) {
  const { ctx } = rv;
  const left = wx + TILE / 2 - w / 2, top = wy + TILE - h;
  for (let i = 0; i < 3; i++) {
    const seed = hash2(tx * 3 + i, ty, 91);
    const ph = (now / 5600 + seed) % 1;
    if (ph > 0.55) continue; // resting between falls
    const k = ph / 0.55;
    const x0 = left + w * (0.2 + 0.6 * hash2(tx, ty * 3 + i, 92)), y0 = top + h * (0.2 + 0.3 * seed);
    const x = x0 + k * 9 + Math.sin(k * 9 + i) * 2.2, y = y0 + k * (wy + TILE - 2 - y0);
    ctx.globalAlpha = Math.min(1, (1 - k) * 4);
    ctx.fillStyle = Math.sin(k * 14 + i) > 0 ? colors[0] : colors[1]; // turning over as it falls
    ctx.fillRect(rv.sx(x), rv.sy(y), 1.5 * rv.scale, 1 * rv.scale);
  }
  ctx.globalAlpha = 1;
}

/** Now and then a fish leaps from open water in view and drops back in a ring of ripples. */
export function drawFishJumps(rv: Renderer, now: number, viewW: number, viewH: number) {
  const { ctx } = rv;
  const world = rv.game.world;
  if (rv.game.map.dark) return;
  const tw = Math.ceil(viewW / TILE), th = Math.ceil(viewH / TILE);
  const win = Math.floor(now / FISH_MS), ph = (now % FISH_MS) / FISH_MS;
  for (let i = 0; i < 2; i++) {
    if (hash2(win, i, 95) > 0.5) continue;
    const x = Math.floor(rv.camX / TILE) + Math.floor(hash2(win, i, 96) * tw);
    const y = Math.floor(rv.camY / TILE) + Math.floor(hash2(win, i, 97) * th);
    // open water only: water all round, so it never jumps out of a bank
    let open = true;
    for (let j = -1; j <= 1 && open; j++) for (let k = -1; k <= 1; k++) if (world.tile(x + k, y + j) !== '~') { open = false; break; }
    if (!open) continue;
    const cx = x * TILE + TILE / 2, cy = y * TILE + TILE / 2, dir = hash2(win, i, 98) < 0.5 ? -1 : 1;
    ctx.strokeStyle = '#eaf6ff';
    ctx.lineWidth = Math.max(1, rv.scale * 0.6);
    for (const [start, x0] of [[0, -4], [0.32, 4]] as const) { // rings where it leaves and where it lands
      const r = (ph - start) / 0.6;
      if (r <= 0 || r >= 1) continue;
      ctx.globalAlpha = 0.7 * (1 - r);
      ctx.beginPath();
      ctx.ellipse(rv.sx(cx + x0 * dir), rv.sy(cy), (1.5 + r * 5) * rv.scale, (0.7 + r * 2.2) * rv.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ph < 0.34) { // the leap: a silver arc
      const k = ph / 0.34, fx = cx + (-4 + 8 * k) * dir, fy = cy - Math.sin(k * Math.PI) * 7;
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(rv.sx(fx), rv.sy(fy));
      ctx.rotate((k - 0.5) * 1.6 * dir);
      ctx.fillStyle = '#c8d8e0';
      ctx.fillRect(-2 * rv.scale, -0.6 * rv.scale, 4 * rv.scale, 1.3 * rv.scale);
      ctx.fillStyle = '#6a8494';
      ctx.fillRect(-2 * rv.scale, -0.6 * rv.scale, 4 * rv.scale, 0.5 * rv.scale);
      ctx.fillRect((dir > 0 ? -3 : 2) * rv.scale, -1 * rv.scale, 1 * rv.scale, 2 * rv.scale); // tail
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

/** Arrows and spells fly from the player to the target over one tick, in a shallow arc. */
export function drawProjectiles(rv: Renderer, t: number) {
  const { ctx, game } = rv;
  const s = rv.scale;
  for (const pr of game.projectiles) {
    if (pr.tick !== game.tickCount) continue;
    const k = Math.min(1, t);
    const dx = (pr.tx - pr.fx) * TILE, dy = (pr.ty - pr.fy) * TILE;
    const dist = Math.hypot(dx, dy);
    const amp = Math.min(10, dist * 0.12);
    const x = pr.fx * TILE + TILE / 2 + dx * k, y = pr.fy * TILE + 4 + dy * k - Math.sin(k * Math.PI) * amp;
    if (pr.kind === 'arrow') {
      const ang = Math.atan2(dy - Math.cos(k * Math.PI) * Math.PI * amp, dx); // along the arc
      ctx.save();
      ctx.translate(rv.sx(x), rv.sy(y));
      ctx.rotate(ang);
      ctx.fillStyle = '#7a5432';
      ctx.fillRect(-4 * s, -0.5 * s, 7 * s, s);
      ctx.fillStyle = '#c8ccd4';
      ctx.fillRect(3 * s, -1 * s, 2 * s, 2 * s);
      ctx.fillStyle = '#f0ecdc';
      ctx.fillRect(-5 * s, -1 * s, 2 * s, 2 * s);
      ctx.restore();
    } else if (pr.kind === 'stone') {
      // a sling stone: a small grey pebble with a lit top, on a flatter arc than an arrow
      const sy = y + Math.sin(k * Math.PI) * amp * 0.5;
      ctx.fillStyle = '#6a665e';
      ctx.fillRect(rv.sx(x) - 1.5 * s, rv.sy(sy) - 1.5 * s, 3 * s, 3 * s);
      ctx.fillStyle = pr.color;
      ctx.fillRect(rv.sx(x) - 1.5 * s, rv.sy(sy) - 1.5 * s, 2 * s, 2 * s);
      ctx.fillStyle = '#e8e4da';
      ctx.fillRect(rv.sx(x) - 1 * s, rv.sy(sy) - 1 * s, s, s);
    } else {
      ctx.fillStyle = pr.color;
      for (let i = 3; i >= 0; i--) {
        const tk = Math.max(0, k - i * 0.06);
        const tx = pr.fx * TILE + TILE / 2 + dx * tk, ty = pr.fy * TILE + 4 + dy * tk - Math.sin(tk * Math.PI) * Math.min(10, dist * 0.12);
        ctx.globalAlpha = 1 - i * 0.22;
        ctx.beginPath();
        ctx.arc(rv.sx(tx), rv.sy(ty), (2.2 - i * 0.4) * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rv.sx(x) - s / 2, rv.sy(y) - s / 2, s, s);
    }
  }
}

/**
 * Where a boss's special landed, for about a tick and a half (`age` in ticks): `quake` throws up
 * a shock ring, dust and cracks (and shakes the screen, see `quake`); `chomp` snaps a pair of
 * jaws shut over each tile.
 */
export function drawImpact(rv: Renderer, hit: { atk: { anim: { impact: 'quake' | 'chomp' | 'roots' } }; tiles: { x: number; y: number }[] }, age: number) {
  if (age < 0 || age > 1.5) return;
  const { ctx } = rv;
  const s = rv.scale, u = age / 1.5, fade = 1 - u;
  ctx.save();
  for (const q of hit.tiles) {
    const cx = rv.sx(q.x * TILE + TILE / 2), cy = rv.sy(q.y * TILE + TILE / 2);
    if (hit.atk.anim.impact === 'quake') {
      ctx.strokeStyle = `rgba(232, 220, 196, ${0.8 * fade})`; // the shock ring
      ctx.lineWidth = Math.max(1, s * 1.2 * fade);
      ctx.beginPath(); ctx.ellipse(cx, cy, (3 + u * 9) * s, (2 + u * 6) * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(60, 44, 32, ${0.7 * fade})`; // cracks
      ctx.lineWidth = Math.max(1, s * 0.6);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = hash2(q.x, q.y + i, 71) * Math.PI * 2, r = (3 + hash2(q.x + i, q.y, 72) * 3) * s;
        ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.4); ctx.lineTo(cx + Math.cos(a + 0.3) * r, cy + Math.sin(a + 0.3) * r * 0.7);
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(208, 196, 174, ${0.9 * fade})`; // dust and grit thrown up
      for (let i = 0; i < 5; i++) {
        const a = hash2(q.x + i, q.y, 73) * Math.PI * 2, d = (2 + u * 8) * s;
        const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.6 - Math.sin(u * Math.PI) * 5 * s;
        ctx.fillRect(Math.round(px), Math.round(py), Math.ceil(s * 1.5), Math.ceil(s * 1.5));
      }
    } else if (hit.atk.anim.impact === 'roots') {
      // roots tearing up through the ground: a fan of sharp, barked spikes that rise and sink, with flung earth
      const rise = Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (1 - Math.max(0, u - 0.55) * 1.9);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.42 + (hash2(q.x + i, q.y, 74) - 0.5) * 0.3, len = (6 + hash2(q.x, q.y + i, 75) * 4) * rise * s, bx = cx + (i - 2) * 2.2 * s, by = cy + 2.5 * s;
        const tx = bx + Math.cos(a) * len, ty = by + Math.sin(a) * len;
        ctx.fillStyle = `rgba(94, 66, 42, ${0.95 * Math.min(1, fade * 1.6)})`;
        ctx.beginPath(); ctx.moveTo(bx - 1.4 * s, by); ctx.lineTo(bx + 1.4 * s, by); ctx.lineTo(tx, ty); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(142, 108, 70, ${0.9 * fade})`; ctx.lineWidth = Math.max(1, s * 0.5);
        ctx.beginPath(); ctx.moveTo(bx - 0.6 * s, by); ctx.lineTo(tx, ty); ctx.stroke();
      }
      ctx.fillStyle = `rgba(150, 126, 90, ${0.9 * fade})`;
      for (let i = 0; i < 4; i++) {
        const a = hash2(q.x + i, q.y, 76) * Math.PI * 2, d = (2 + u * 7) * s;
        ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6 - Math.sin(u * Math.PI) * 5 * s), Math.ceil(s * 1.4), Math.ceil(s * 1.4));
      }
    } else {
      const shut = Math.min(1, age / 0.3), gap = (1 - shut) * 5 * s, a = fade; // a pair of jaws snapping shut, then fading
      for (const side of [-1, 1]) {
        const y0 = cy + side * gap, bulge = side * 3.4 * s;
        ctx.strokeStyle = `rgba(74, 24, 32, ${a})`; // the gums
        ctx.lineWidth = Math.max(1, s * 1.6);
        ctx.beginPath(); ctx.moveTo(cx - 6.5 * s, y0); ctx.quadraticCurveTo(cx, y0 + bulge, cx + 6.5 * s, y0); ctx.stroke();
        ctx.fillStyle = `rgba(250, 242, 214, ${a})`; // teeth along the curve, pointing in
        for (let i = -2; i <= 2; i++) {
          const u = (i + 2) / 4, x = cx + (u - 0.5) * 11 * s, y = y0 + bulge * 0.5 * (1 - (2 * u - 1) ** 2) * 1.2;
          const len = (i === -2 || i === 2 ? 2.6 : 1.8) * s; // fangs at the corners
          ctx.beginPath(); ctx.moveTo(x - 0.9 * s, y); ctx.lineTo(x + 0.9 * s, y); ctx.lineTo(x, y - side * len); ctx.closePath(); ctx.fill();
        }
      }
      if (shut >= 1) { // the snap
        ctx.strokeStyle = `rgba(255, 240, 200, ${a})`;
        ctx.lineWidth = Math.max(1, s * 0.6);
        ctx.beginPath();
        for (const [dx, dy] of [[-9, -3], [9, -3], [-9, 3], [9, 3]]) { ctx.moveTo(cx + dx * 0.75 * s, cy + dy * 0.5 * s); ctx.lineTo(cx + dx * s, cy + dy * s); }
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** The screen's shake while a `quake` lands: a few pixels, dying away over half a tick. */
export function quake(rv: Renderer, t: number, now: number): number {
  for (const n of rv.game.npcs) {
    const hit = n.boss?.struck;
    if (n.dead || !hit || hit.atk.anim.impact !== 'quake') continue;
    const age = rv.game.tickCount - hit.tick + t;
    if (age >= 0 && age < 0.6) return Math.sin(now / 22) * 1.6 * (1 - age / 0.6);
  }
  return 0;
}

/**
 * A boss's wind-up: the tiles it is about to strike glow red and fill in from the middle as the
 * blow nears, so where to stand is readable at a glance (docs/08 system 6). The fill completes a
 * tick before the blow lands; that last tick is the dodge window (a step taken in it still gets
 * out, docs/12 §1.4), so the full tiles pulse fast and bright: now.
 */
export function drawTelegraphs(rv: Renderer, t: number, now: number) {
  const { ctx, game } = rv;
  const s = rv.scale;
  for (const n of game.npcs) if (!n.dead && n.boss?.struck) rv.drawImpact(n.boss.struck, game.tickCount - n.boss.struck.tick + t);
  for (const n of game.npcs) {
    const cast = n.boss?.cast;
    if (n.dead || !cast) continue;
    const fill = Math.max(1, cast.atk.windup - 1);
    const k = Math.min(1, Math.max(0, (game.tickCount + t - (cast.release - cast.atk.windup)) / fill));
    const last = game.tickCount >= cast.release - 1; // the dodge window: full, and about to land
    const pulse = 0.5 + 0.5 * Math.sin(now / (last ? 45 : 90));
    for (const q of cast.tiles) {
      const x = rv.sx(q.x * TILE), y = rv.sy(q.y * TILE), w = TILE * s;
      ctx.fillStyle = `rgba(220, 60, 40, ${0.18 + 0.12 * pulse})`;
      ctx.fillRect(x, y, w, w);
      const m = (w * (1 - k)) / 2;
      ctx.fillStyle = last ? `rgba(255, 90, 50, ${0.5 + 0.25 * pulse})` : `rgba(255, 110, 60, ${0.25 + 0.3 * k})`;
      ctx.fillRect(x + m, y + m, w - 2 * m, w - 2 * m);
      ctx.strokeStyle = last ? `rgba(255, 246, 220, ${0.6 + 0.4 * pulse})` : `rgba(255, 200, 120, ${0.5 + 0.4 * pulse})`;
      ctx.lineWidth = Math.max(1, s * (last ? 1 : 0.6));
      ctx.strokeRect(x + s * 0.5, y + s * 0.5, w - s, w - s);
    }
  }
}

/**
 * In a boss fight only (elsewhere it's clutter): the player's true tile, where the game has them
 * now, outlined in cream, and the tile the next tick will move them to in gold with corner
 * brackets. A special lands on whoever stands on its tiles after that move, so these two show
 * whether a step will get out in time (tick dodging, docs/12 §1.4).
 */
export function drawTrueTiles(rv: Renderer) {
  const { ctx, game } = rv;
  if (!game.npcs.some((n) => n.boss && !n.dead && !n.summoned)) return;
  const s = rv.scale, p = game.player, w = TILE * s;
  ctx.save();
  const x = rv.sx(p.x * TILE), y = rv.sy(p.y * TILE);
  ctx.fillStyle = 'rgba(255, 246, 220, 0.10)';
  ctx.fillRect(x, y, w, w);
  ctx.strokeStyle = 'rgba(255, 246, 220, 0.85)';
  ctx.lineWidth = Math.max(1, s * 0.7);
  ctx.strokeRect(x + s * 0.5, y + s * 0.5, w - s, w - s);
  const next = game.nextTile();
  if (next) {
    const nx = rv.sx(next.x * TILE), ny = rv.sy(next.y * TILE), c = 4 * s, i = s * 0.6;
    ctx.strokeStyle = 'rgba(242, 200, 74, 0.95)';
    ctx.lineWidth = Math.max(1, s * 1.1);
    ctx.beginPath();
    for (const [cx, cy, dx, dy] of [[nx + i, ny + i, 1, 1], [nx + w - i, ny + i, -1, 1], [nx + i, ny + w - i, 1, -1], [nx + w - i, ny + w - i, -1, -1]]) {
      ctx.moveTo(cx + dx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * c);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Over a mob's head: what it is shouting, and for a boss the wind-up or dazed cue. */
export function drawBossCues(rv: Renderer, n: Npc, pos: { x: number; y: number }, now: number) {
  const { ctx, game } = rv;
  const s = rv.scale;
  const cx = rv.sx(pos.x + TILE / 2);
  // never under the boss bar across the top of the screen, or the XP bar that sits below it in
  // a fight (when the boss stands near the top of the view)
  let top = Math.max(rv.sy(pos.y - 9 - rv.headroom(n)), 76 * rv.dpr);
  const b = n.boss;
  if (b?.cast || (b && game.tickCount < b.stunnedUntil)) {
    const dazed = !b.cast;
    const interrupt = !!b.cast?.atk.interrupt;
    const bob = Math.sin(now / 120) * s;
    ctx.font = `bold ${5.5 * s}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = s * 1.2;
    ctx.strokeStyle = C.outline;
    const label = dazed ? '✦ dazed' : interrupt ? 'HIT!' : 'MOVE!';
    ctx.strokeText(label, cx, top + bob);
    ctx.fillStyle = dazed ? '#a8d0ff' : interrupt ? '#ffd040' : '#ff7050';
    ctx.fillText(label, cx, top + bob);
    top -= 6 * s;
  }
  if (n.say && game.tickCount < n.say.until) rv.drawBubble(n.say.text, cx, top);
}

export function drawCombatOverlay(rv: Renderer, m: Mob, pos: { x: number; y: number }) {
  const { ctx, game } = rv;
  const s = rv.scale;
  // A boss's health is the bar across the top of the screen, so it has none overhead.
  if (game.tickCount - m.lastCombatTick < 8 && m.maxHp > 0 && !(m as Npc).def?.boss) {
    const w = 14, bx = rv.sx(pos.x + 1), by = rv.sy(pos.y - 7 - rv.headroom(m));
    ctx.fillStyle = '#c02020';
    ctx.fillRect(bx, by, w * s, 2 * s);
    ctx.fillStyle = '#20c020';
    ctx.fillRect(bx, by, Math.round((w * s * Math.max(0, m.hp)) / m.maxHp), 2 * s);
  }
  for (const sp of m.splats) {
    if (game.tickCount - sp.tick >= 2) continue;
    const cx = rv.sx(pos.x + TILE / 2) + (sp.offset % 2 ? 6 : -6) * s * (sp.offset ? 1 : 0);
    const cy = rv.sy(pos.y + 7) - Math.floor(sp.offset / 2) * 8 * s;
    ctx.fillStyle = sp.quality === 'weak' ? '#e0a820'
      : sp.quality === 'resist' ? '#77736d'
      : sp.dmg > 0 ? '#b01818' : '#2050b0';
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = s * 0.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${7 * s}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(sp.dmg), cx, cy + s * 0.5);
    if (sp.quality === 'weak') {
      ctx.fillStyle = '#fff0a0';
      ctx.fillRect(cx - 7 * s, cy - s, 2 * s, s);
      ctx.fillRect(cx + 5 * s, cy - s, 2 * s, s);
      ctx.fillRect(cx - s, cy - 7 * s, s, 2 * s);
      ctx.fillRect(cx - s, cy + 5 * s, s, 2 * s);
    }
  }
}

/** While a boss fight is on: its name and health across the top of the screen. */
export function drawBossBar(rv: Renderer) {
  const { ctx, game } = rv;
  const n = game.npcs.find((m) => m.boss && !m.dead && !m.summoned);
  if (!n) return;
  const d = rv.dpr;
  const usable = rv.canvas.width - rv.insetSmooth * d;
  const w = Math.min(usable * 0.42, 260 * d), h = 7 * d;
  const x = Math.round(usable / 2 - w / 2), y = Math.round(10 * d);
  ctx.fillStyle = 'rgba(30, 20, 14, 0.75)';
  ctx.beginPath(); ctx.roundRect(x - 4 * d, y - 3 * d, w + 8 * d, h + 19 * d, 5 * d); ctx.fill();
  ctx.fillStyle = '#5a1a14';
  ctx.fillRect(x, y + 12 * d, w, h);
  ctx.fillStyle = '#c83a2a';
  ctx.fillRect(x, y + 12 * d, Math.round((w * Math.max(0, n.curHp)) / n.maxHp), h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x, y + 12 * d, Math.round((w * Math.max(0, n.curHp)) / n.maxHp), 2 * d);
  // phase notches
  for (const ph of n.def.boss!.phases) if (ph.below < 1) { ctx.fillStyle = '#f0d8a0'; ctx.fillRect(x + w * ph.below - d / 2, y + 12 * d, d, h); }
  ctx.strokeStyle = '#d8b878'; ctx.lineWidth = d; ctx.strokeRect(x, y + 12 * d, w, h);
  ctx.font = `bold ${11 * d}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f4e4c0';
  ctx.fillText(n.def.name, usable / 2, y - 1.5 * d);
}
