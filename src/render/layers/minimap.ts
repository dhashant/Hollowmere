import type { Renderer } from '../renderer';
import { roofTones } from '../buildings';
import { iconCanvas } from '../icons';
import { CHART_K, MINIMAP_SPAN } from './shared';
import { C } from '../palette';

/**
 * The minimap's chart: a clean, flat picture of the map at `CHART_K` px a tile, so it reads at a
 * glance. It shows land, water, sand, roads, walls, fences and hedges, with trees as plain canopy
 * dots and none of the small scenery. Buildings are drawn over it each frame (`drawMinimap`).
 */
export function minimapChart(rv: Renderer): HTMLCanvasElement {
  if (rv.chartArt) return rv.chartArt;
  const w = rv.game.world, P = CHART_K, W = w.width * P, H = w.height * P;
  const hex = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  const col: Record<string, number[]> = {
    '~': hex('#4f97c8'), '.': hex('#7ab656'), ',': hex('#80ba5a'), ':': hex('#ecdcae'), '=': hex('#d8b886'), s: hex('#b4b2a4'),
    '#': hex('#b8a888'), _: hex('#c89660'), x: hex('#8a6440'), D: hex('#c89660'), c: hex('#7a786c'), w: hex('#9a988c'), h: hex('#3e7034'),
  };
  const shallow = hex('#8ccbd8'), roadEdge = hex('#b8966a'), canopy = hex('#3f7a3a'), canopyLit = hex('#5a9446'), pine = hex('#2e6044');
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(W, H), d = img.data;
  const put = (px: number, py: number, v: number[]) => {
    if (px < 0 || py < 0 || px >= W || py >= H) return;
    const i = (py * W + px) * 4;
    d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
  };
  for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) {
    const t = w.tile(x, y);
    let v = col[t] ?? col['.'];
    // water by the shore is lighter, and a road's edge darker, so both keep a clear outline
    const land = (i: number, j: number) => w.tile(x + i, y + j) !== '~';
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
      let u = v;
      if (t === '~' && ((i === 0 && land(-1, 0)) || (i === P - 1 && land(1, 0)) || (j === 0 && land(0, -1)) || (j === P - 1 && land(0, 1)))) u = shallow;
      if (t === '=') {
        const off = (a: number, b: number) => w.tile(x + a, y + b) !== '=' && w.tile(x + a, y + b) !== '_';
        if ((i === 0 && off(-1, 0)) || (i === P - 1 && off(1, 0)) || (j === 0 && off(0, -1)) || (j === P - 1 && off(0, 1))) u = roadEdge;
      }
      put(x * P + i, y * P + j, u);
    }
    v = col['.'];
  }
  // trees as round canopy dots, lit on the upper left
  const trees = new Set(['tree', 'oak', 'pine', 'birch', 'apple_tree', 'cherry_tree', 'willow', 'alder', 'hawthorn']);
  for (const o of w.objects.values()) {
    if (!trees.has(o.def.sprite)) continue;
    const cx = o.x * P + P / 2, cy = o.y * P + P / 2 - 1, r = o.def.sprite === 'oak' || o.def.sprite === 'willow' ? 3.2 : 2.6;
    const base = o.def.sprite === 'pine' ? pine : canopy;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const dd = Math.hypot(i + 0.5, j + 0.5);
      if (dd > r) continue;
      put(Math.floor(cx + i), Math.floor(cy + j), i + j < -2 && dd > r * 0.35 ? canopyLit : base);
    }
  }
  ctx.putImageData(img, 0, 0);
  rv.chartArt = c;
  return c;
}

/**
 * Buildings as crisp roof-coloured footprints, outlined, with the door marked, over the chart.
 * `sx`/`sy` turn a tile coordinate into a canvas pixel, `k` is canvas pixels per tile and
 * `line` the outline width. Shared by the minimap and the world map.
 */
export function drawChartBuildings(rv: Renderer, ctx: CanvasRenderingContext2D, sx: (x: number) => number, sy: (y: number) => number, k: number, line: number, w: number, h: number) {
  for (const { b } of rv.buildings) {
    if (sx(b.x + b.w) < 0 || sy(b.y + b.h) < 0 || sx(b.x) > w || sy(b.y) > h) continue;
    const [roof, dark, lit] = roofTones(b.style);
    const x0 = Math.round(sx(b.x)), y0 = Math.round(sy(b.y)), x1 = Math.round(sx(b.x + b.w)), y1 = Math.round(sy(b.y + b.h));
    ctx.fillStyle = '#2e2218'; ctx.fillRect(x0 - line, y0 - line, x1 - x0 + 2 * line, y1 - y0 + 2 * line);
    ctx.fillStyle = roof; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = lit; ctx.fillRect(x0, y0, x1 - x0, Math.max(1, Math.round((y1 - y0) * 0.3))); // the lit slope
    ctx.fillStyle = dark; ctx.fillRect(x0, Math.round((y0 + y1) / 2), x1 - x0, line); // the ridge
    const dx = Math.round(sx(b.door.x)), dy = Math.round(sy(b.door.y + 1));
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(dx + Math.round(k * 0.2), dy - line * 2, Math.max(2, Math.round(k * 0.6)), line * 2);
  }
}

export function drawMinimap(rv: Renderer, mm: HTMLCanvasElement, t: number) {
  const ctx = mm.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const size = mm.width;
  const span = MINIMAP_SPAN;
  const k = size / span;
  const p = rv.game.player;
  const cx = p.px + (p.x - p.px) * t + 0.5, cy = p.py + (p.y - p.py) * t + 0.5;
  ctx.fillStyle = rv.game.map.backdrop ?? C.waterDeep;
  ctx.fillRect(0, 0, size, size);
  // The chart: flat land, water, roads and trees, without the small scenery (docs/11 §1.4).
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(rv.minimapChart(), (-cx + span / 2) * k, (-cy + span / 2) * k, rv.game.world.width * k, rv.game.world.height * k);
  drawChartBuildings(rv, ctx, (x) => (x - cx + span / 2) * k, (y) => (y - cy + span / 2) * k, k, Math.max(1, Math.round(size / 160)), size, size);
  const dot = (x: number, y: number, col: string, r = 1.6) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc((x + 0.5 - cx + span / 2) * k, (y + 0.5 - cy + span / 2) * k, r * (size / 120), 0, Math.PI * 2);
    ctx.fill();
  };
  for (const g of rv.game.groundItems) dot(g.x, g.y, '#e03030', 1.2);
  for (const n of rv.game.npcs) if (!n.dead) dot(n.px + (n.x - n.px) * t, n.py + (n.y - n.py) * t, n.def.combat ? '#f0e040' : '#60c0f0');
  const gs = rv.game.gravestone;
  if (gs) dot(gs.x, gs.y, '#ffffff', 2.4);
  // landmark and quest badges
  const bs = Math.round((22 * size) / 240), hb = bs / 2; // badge size, in step with the canvas
  const badge = (x: number, y: number, key: string, scale = 1) => {
    const bx = (x + 0.5 - cx + span / 2) * k, by = (y + 0.5 - cy + span / 2) * k;
    if (bx < -hb || by < -hb || bx > size + hb || by > size + hb) return;
    const bsz = Math.round(bs * scale);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(iconCanvas(key), Math.round(bx - bsz / 2), Math.round(by - bsz / 2), bsz, bsz);
    ctx.imageSmoothingEnabled = false;
  };
  for (const l of rv.game.map.landmarks ?? []) if (rv.game.seen(l.x, l.y)) badge(l.x, l.y, `map:${l.kind}`);
  // Quests you could start: a smaller, amber "!" on cream, only where they fit inside the circle.
  for (const q of rv.game.questMarkers()) if (q.start && Math.hypot((q.x + 0.5 - cx) * k, (q.y + 0.5 - cy) * k) <= size / 2 - hb) badge(q.x, q.y, 'map:quest_new', 0.8);
  // Tracked quests: the current objective, a gold "!" on navy. (Quests you could start are drawn
  // just above.) An objective past the round edge sits on the rim instead, with a gold pointer showing which way it lies.
  // Pointers that would overlap on the rim show only the nearest objective.
  const R = size / 2, rimSpacing = (bs * 0.9) / R;
  const rim: number[] = [];
  const marks = rv.game.questMarkers().filter((q) => !q.start)
    .map((q) => { const dx = (q.x + 0.5 - cx) * k, dy = (q.y + 0.5 - cy) * k; return { q, dx, dy, d: Math.hypot(dx, dy) }; })
    .sort((a, b) => a.d - b.d);
  for (const { q, dx, dy, d } of marks) {
    if (d <= R - hb) { badge(q.x, q.y, 'map:quest'); continue; }
    const ang = Math.atan2(dy, dx);
    if (rim.some((o) => Math.abs(Math.atan2(Math.sin(ang - o), Math.cos(ang - o))) < rimSpacing)) continue;
    rim.push(ang);
    const ux = dx / d, uy = dy / d, vx = -uy, vy = ux;
    const tip = R - size * 0.012, base = tip - hb * 0.75, w = hb * 0.55;
    ctx.beginPath();
    ctx.moveTo(R + ux * tip, R + uy * tip);
    ctx.lineTo(R + ux * base + vx * w, R + uy * base + vy * w);
    ctx.lineTo(R + ux * base - vx * w, R + uy * base - vy * w);
    ctx.closePath();
    ctx.fillStyle = '#f2c84a';
    ctx.fill();
    ctx.lineWidth = Math.max(1, size / 240);
    ctx.strokeStyle = '#5a3c14';
    ctx.stroke();
    const rs = Math.round(bs * 0.85), at = base - rs / 2 + rs * 0.08;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(iconCanvas('map:quest'), Math.round(R + ux * at - rs / 2), Math.round(R + uy * at - rs / 2), rs, rs);
    ctx.imageSmoothingEnabled = false;
  }
  const you = Math.round(size / 60); // the player's square, in step with the canvas
  ctx.fillStyle = '#fff';
  ctx.fillRect(size / 2 - you / 2, size / 2 - you / 2, you, you);
  const dest = p.destination;
  if (dest) dot(dest.x, dest.y, '#ff4040', 1.4);
}

export function minimapToTile(rv: Renderer, mm: HTMLCanvasElement, clientX: number, clientY: number) {
  const r = mm.getBoundingClientRect();
  const span = MINIMAP_SPAN;
  const p = rv.game.player;
  const fx = (clientX - r.left) / r.width, fy = (clientY - r.top) / r.height;
  return { x: Math.floor(p.x + 0.5 + (fx - 0.5) * span), y: Math.floor(p.y + 0.5 + (fy - 0.5) * span) };
}
