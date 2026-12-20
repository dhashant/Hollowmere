import type { Renderer } from '../renderer';
import { TILE } from '../../core/constants';
import { FOG_CELL } from '../../game/game';
import { doorLeaf } from '../buildings';
import { iconCanvas } from '../icons';
import { C } from '../palette';
import { lh, lw } from '../px';
import { sceneryAt } from '../sprites';
import { FOG_RES, WM_MAX_ZOOM } from './shared';

/**
 * One flat colour per tile, drawn under the map image so the parts the ground painter hasn't
 * reached yet show their land and water at once instead of the bare backdrop.
 */
export function mapBase(rv: Renderer): HTMLCanvasElement {
  if (rv.mapFlat) return rv.mapFlat;
  const w = rv.game.world;
  const col: Record<string, string> = {
    '~': C.water[1], '.': C.grass[0], ',': C.grass[0], ':': C.sand[0], '=': C.path[0], s: C.stone[0],
    '#': C.wallDark, _: C.plank[1], x: C.grass[0], D: C.plank[1], c: C.stone[3], w: C.stone[2], h: C.grass[3],
  };
  const rgb = Object.fromEntries(Object.entries(col).map(([k, h]) => [k, [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16))]));
  const c = document.createElement('canvas');
  c.width = w.width; c.height = w.height;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w.width, w.height);
  for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) {
    const v = rgb[w.tile(x, y)] ?? rgb['.'], i = (y * w.width + x) * 4;
    img.data[i] = v[0]; img.data[i + 1] = v[1]; img.data[i + 2] = v[2]; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  rv.mapFlat = c;
  return c;
}

/**
 * Scenery and houses (from outside) painted small and transparent, at the ground map image's
 * scale; the minimap and world map draw it over `ground.mapImage`.
 */
export function mapOverlay(rv: Renderer): HTMLCanvasElement {
  if (rv.mapArt) return rv.mapArt;
  const k = rv.ground.mapK;
  const g = rv.ground.mapImage;
  const c = document.createElement('canvas');
  c.width = g.width; c.height = g.height;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const items: { y: number; draw: () => void }[] = [];
  for (const o of rv.game.world.objects.values()) {
    const img = o.def.sprite === 'fishing_spot' ? null : sceneryAt(o.def.sprite, o.x, o.y);
    if (!img) continue;
    const wx = o.x * TILE + ((o.def.wide ?? 1) * TILE) / 2 - lw(img) / 2, wy = o.y * TILE + TILE - lh(img);
    items.push({ y: o.y, draw: () => ctx.drawImage(img, wx * k, wy * k, lw(img) * k, lh(img) * k) });
  }
  for (const { b, art: a } of rv.buildings) {
    items.push({ y: b.y + b.h - 1, draw: () => {
      ctx.drawImage(a.canvas, a.ox * k, a.oy * k, lw(a.canvas) * k, lh(a.canvas) * k);
      const leaf = doorLeaf();
      ctx.drawImage(leaf, a.doorX * k, a.doorY * k, lw(leaf) * k, lh(leaf) * k);
    } });
  }
  for (const i of items.sort((p, q) => p.y - q.y)) i.draw();
  rv.mapArt = c;
  return c;
}

/** Opens the world map zoomed in on the player. */
export function worldMapReset(rv: Renderer, zoom = 2.5) {
  const p = rv.game.player;
  rv.wm = { zoom, cx: (p.x + 0.5) * TILE, cy: (p.y + 0.5) * TILE };
}

/** Zooms the world map by `factor`, keeping the point under (clientX, clientY) still. */
export function worldMapZoom(rv: Renderer, cv: HTMLCanvasElement, factor: number, clientX: number, clientY: number) {
  const v = rv.worldMapView, r = cv.getBoundingClientRect();
  const sx = (clientX - r.left) * v.dpr, sy = (clientY - r.top) * v.dpr;
  const wx = (sx - v.ox) / v.s, wy = (sy - v.oy) / v.s; // world pixel under the finger
  const zoom = Math.max(1, Math.min(WM_MAX_ZOOM, rv.wm.zoom * factor));
  const s = v.fit * zoom;
  rv.wm = { zoom, cx: wx - (sx - v.W / 2) / s, cy: wy - (sy - v.H / 2) / s };
}

/** Pans the world map by a drag of (dx, dy) CSS pixels. */
export function worldMapPan(rv: Renderer, dx: number, dy: number) {
  const v = rv.worldMapView;
  rv.wm.cx -= (dx * v.dpr) / v.s;
  rv.wm.cy -= (dy * v.dpr) / v.s;
}

/**
 * The world map's fog over places the player hasn't seen: a soft parchment haze, drawn at
 * FOG_RES pixels per fog cell, blurred so its edges fade, and stretched over the map.
 */
export function fogImage(rv: Renderer): HTMLCanvasElement {
  const g = rv.game, m = g.map;
  const cells = g.player.explored[m.id];
  const cw = Math.ceil(m.width / FOG_CELL), ch = Math.ceil(m.height / FOG_CELL);
  let seen = 0;
  if (cells) for (let i = 0; i < cells.length; i++) seen += cells[i];
  const key = `${m.id}:${seen}`;
  if (rv.fog?.key === key) return rv.fog.img;
  const R = FOG_RES, W = cw * R, H = ch * R;
  // 1 where unseen, then two box-blur passes so the haze thins out towards seen ground.
  let a = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = cells?.[Math.floor(y / R) * cw + Math.floor(x / R)] ? 0 : 1;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        sum += xx < 0 || yy < 0 || xx >= W || yy >= H ? 1 : a[yy * W + xx]; // off the map counts as fog
      }
      b[y * W + x] = sum / 25;
    }
    a = b;
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4;
    // Cloudy parchment: some low-frequency light and shade, so it reads as mist, not a flat sheet.
    const cloud = Math.sin(x * 0.21 + Math.sin(y * 0.13) * 2) * Math.cos(y * 0.17 + Math.sin(x * 0.09) * 2);
    const l = 226 + cloud * 12;
    img.data[o] = l + 6; img.data[o + 1] = l; img.data[o + 2] = l - 22;
    img.data[o + 3] = Math.round(Math.min(1, a[i] * 1.15) * 238);
  }
  ctx.putImageData(img, 0, 0);
  rv.fog = { key, img: c };
  return c;
}

/** Full-screen map of the whole island, with labelled landmarks, quest markers and you. */
export function drawWorldMap(rv: Renderer, cv: HTMLCanvasElement, now: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const W = Math.floor(cv.clientWidth * dpr), H = Math.floor(cv.clientHeight * dpr);
  if (cv.width !== W) cv.width = W;
  if (cv.height !== H) cv.height = H;
  const ctx = cv.getContext('2d')!;
  const world = rv.game.world;
  const ww = world.width * TILE, wh = world.height * TILE;
  const fit = Math.min(W / ww, H / wh);
  const s = fit * rv.wm.zoom;
  // Zoomed in, any point of the map can be dragged to the middle of the screen (so the edges,
  // under the buttons and the notch, can be brought into the clear). At full view, centre it.
  const place = (span: number, screen: number, c: number) =>
    rv.wm.zoom <= 1 ? (screen - span) / 2 : screen / 2 - Math.max(0, Math.min(span / s, c)) * s;
  const ox = place(ww * s, W, rv.wm.cx), oy = place(wh * s, H, rv.wm.cy);
  rv.wm.cx = (W / 2 - ox) / s; rv.wm.cy = (H / 2 - oy) / s;
  rv.worldMapView = { s, ox, oy, dpr, W, H, fit };
  ctx.fillStyle = rv.game.map.backdrop ?? C.waterDeep;
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  rv.worldMapAt = now;
  ctx.drawImage(rv.mapBase(), ox, oy, ww * s, wh * s);
  ctx.drawImage(rv.ground.mapImage, ox, oy, ww * s, wh * s);
  ctx.drawImage(rv.mapOverlay(), ox, oy, ww * s, wh * s);
  if (!rv.game.charted()) ctx.drawImage(rv.fogImage(), ox, oy, ww * s, wh * s);
  ctx.imageSmoothingEnabled = false;
  // blend the painted sea into the plain background at the map's edges
  const fade = 40 * dpr;
  const sea = rv.game.map.backdrop ?? C.waterDeep;
  const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, sea);
    g.addColorStop(1, `${sea}00`);
    ctx.fillStyle = g;
    ctx.fillRect(rx, ry, rw, rh);
  };
  edge(ox, 0, ox + fade, 0, ox, oy, fade, wh * s);
  edge(ox + ww * s, 0, ox + ww * s - fade, 0, ox + ww * s - fade, oy, fade, wh * s);
  edge(0, oy, 0, oy + fade, ox, oy, ww * s, fade);
  edge(0, oy + wh * s, 0, oy + wh * s - fade, ox, oy + wh * s - fade, ww * s, fade);

  const at =(x: number, y: number) => [ox + (x + 0.5) * TILE * s, oy + (y + 0.5) * TILE * s] as const;
  const bs = 22 * Math.max(1, Math.round((26 * dpr) / 22)); // badge size, a whole multiple of 22 for crisp pixels
  // Badges first, then labels placed around them so no label covers a badge or another label.
  type Rect = { x0: number; y0: number; x1: number; y1: number };
  const taken: Rect[] = [];
  const free = (r: Rect) => !taken.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0);
  const fontPx = Math.round(11 * dpr);
  const lh = fontPx + 3 * dpr;
  ctx.font = `700 ${fontPx}px ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif`;
  const label = (text: string, cx: number, cy: number, r: number, color: string, force: boolean) => {
    const w = ctx.measureText(text).width + 4 * dpr;
    const spots: Rect[] = [
      { x0: cx - w / 2, y0: cy + r + 1, x1: cx + w / 2, y1: cy + r + 1 + lh }, // below
      { x0: cx - w / 2, y0: cy - r - 1 - lh, x1: cx + w / 2, y1: cy - r - 1 }, // above
      { x0: cx + r + 2, y0: cy - lh / 2, x1: cx + r + 2 + w, y1: cy + lh / 2 }, // right
      { x0: cx - r - 2 - w, y0: cy - lh / 2, x1: cx - r - 2, y1: cy + lh / 2 }, // left
    ];
    const spot = spots.find(free) ?? (force ? spots[0] : null);
    if (!spot) return;
    taken.push(spot);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3 * dpr;
    ctx.strokeStyle = 'rgba(34, 28, 18, 0.85)';
    const tx = (spot.x0 + spot.x1) / 2, ty = (spot.y0 + spot.y1) / 2;
    ctx.strokeText(text, tx, ty);
    ctx.fillStyle = color;
    ctx.fillText(text, tx, ty);
  };
  const badgeRect = (x: number, y: number): Rect => ({ x0: x - bs / 2, y0: y - bs / 2, x1: x + bs / 2, y1: y + bs / 2 });
  const landmarks = (rv.game.map.landmarks ?? []).filter((l) => rv.game.seen(l.x, l.y)).map((l) => ({ l, pos: at(l.x, l.y) }));
  const quests = rv.game.questMarkers().map((q) => ({ q, pos: at(q.x, q.y) }));
  ctx.imageSmoothingEnabled = true;
  for (const { l, pos: [x, y] } of landmarks) {
    ctx.drawImage(iconCanvas(`map:${l.kind}`), Math.round(x - bs / 2), Math.round(y - bs / 2), bs, bs);
    taken.push(badgeRect(x, y));
  }
  const ph = (now / 900) % 1;
  for (const { q, pos: [x, y] } of quests) {
    if (q.start) {
      // a quest you could start: a smaller, quieter badge, labelled only where there's room
      const ss = Math.round(bs * 0.75);
      ctx.drawImage(iconCanvas('map:quest_new'), Math.round(x - ss / 2), Math.round(y - ss / 2), ss, ss);
      taken.push(badgeRect(x, y));
      continue;
    }
    ctx.strokeStyle = `rgba(242, 200, 74, ${1 - ph})`;
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.arc(x, y, bs / 2 + ph * 12 * dpr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.drawImage(iconCanvas('map:quest'), Math.round(x - bs / 2), Math.round(y - bs / 2), bs, bs);
    taken.push(badgeRect(x, y));
  }
  // you
  const p = rv.game.player;
  const [px, py] = at(p.x, p.y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 2 * dpr;
  ctx.beginPath();
  ctx.arc(px, py, 5 * dpr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  taken.push(badgeRect(px, py));
  // Labels by priority: you, then quest steps, then places (a place label that can't fit is left off).
  label('You', px, py, 6 * dpr, '#ffffff', true);
  for (const { q, pos: [x, y] } of quests) if (!q.start) label(q.label, x, y, bs / 2, '#ffe48a', true);
  for (const { q, pos: [x, y] } of quests) if (q.start) label(q.label, x, y, bs * 0.375, '#f4e6c4', false);
  for (const { l, pos: [x, y] } of landmarks) label(l.label, x, y, bs / 2, '#fff8e6', false);
}

export function worldMapToTile(rv: Renderer, cv: HTMLCanvasElement, clientX: number, clientY: number) {
  const r = cv.getBoundingClientRect();
  const { s, ox, oy, dpr } = rv.worldMapView;
  return {
    x: Math.floor(((clientX - r.left) * dpr - ox) / (TILE * s)),
    y: Math.floor(((clientY - r.top) * dpr - oy) / (TILE * s)),
  };
}
