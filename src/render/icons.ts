import type { ArmourLook, ArmourStyle, ItemDef } from '../data/items';
import { C } from './palette';
import { drawPot } from './sprites';
import { Px, mix, shade, type HiCanvas } from './px';

/**
 * Procedural item icons keyed by ItemDef.icon (e.g. "sword:bronze", "fish:shrimp:raw").
 * Drawn on a 16x16 logical grid at double resolution (32x32), so curves are smooth and details
 * like blade ridges, wood grain, scales and rivets can be half a logical pixel wide. Every icon gets
 * the same finish: rounded light from the upper left, then a soft self-coloured outline.
 */
const K = 2;
const WOOD = '#9a6a42', WOOD_D = '#6a4428', WOOD_L = '#c08a58';

function finish(p: Px) {
  p.light(0.2, 0.18);
  p.softOutline(0.72);
  return p.done();
}

/** Two-tone blade from the grip point to the tip: a lit face and a shaded face meeting at a ridge. */
function blade(p: Px, gx: number, gy: number, tx: number, ty: number, w: number, metal: string) {
  const L = Math.hypot(tx - gx, ty - gy);
  let nx = -(ty - gy) / L, ny = (tx - gx) / L;
  if (nx + ny > 0) { nx = -nx; ny = -ny; } // n points to the upper-left (lit) side
  const lit = shade(metal, 0.38), dark = shade(metal, -0.12);
  p.tri(gx + nx * w / 2, gy + ny * w / 2, gx, gy, tx, ty, lit);
  p.tri(gx, gy, gx - nx * w / 2, gy - ny * w / 2, tx, ty, dark);
  // a glint along the lit face and a bright point at the tip
  const a = 0.35, b = 0.6;
  p.line(gx + (tx - gx) * a + nx * w * 0.18, gy + (ty - gy) * a + ny * w * 0.18, gx + (tx - gx) * b + nx * w * 0.12, gy + (ty - gy) * b + ny * w * 0.12, shade(metal, 0.75), 0.5);
}

/** A wooden handle with a highlight along its upper edge and a few grain marks. */
function handle(p: Px, x0: number, y0: number, x1: number, y1: number, w = 1.5, col = WOOD) {
  p.line(x0, y0, x1, y1, col, w);
  p.line(x0 - 0.25, y0 - 0.25, x1 - 0.25, y1 - 0.25, shade(col, 0.28), 0.5);
  for (const t of [0.3, 0.62]) p.dot(x0 + (x1 - x0) * t + 0.5, y0 + (y1 - y0) * t + 0.5, shade(col, -0.3));
}

/** A bound leather grip (alternating wraps). */
function grip(p: Px, x0: number, y0: number, x1: number, y1: number) {
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.line(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, i % 2 ? '#5a3a1e' : '#8a5a32', 1.5);
  }
}

function rivet(p: Px, x: number, y: number, c: string) { p.dot(x, y, shade(c, 0.6)); p.dot(x + 0.5, y + 0.5, shade(c, -0.35)); }

/** The flowers that tell one herb from another (Weeds and Wonders); plain marrowleaf has none. */
function herbFlowers(p: Px, a: string) {
  const umbel = (x: number, y: number, c: string) => { for (let t = 0; t < Math.PI * 2; t += 0.7) p.dot(x + Math.cos(t) * 1.4, y + Math.sin(t) * 0.8, c); p.dot(x, y, c); };
  const daisy = (x: number, y: number, eye: string) => { p.ellipse(x, y, 1.5, 1.5, '#fcf8ee'); p.ellipse(x, y, 0.7, 0.7, eye); };
  const bells = (x: number, y0: number, c: string, n: number) => { for (let i = 0; i < n; i++) p.ellipse(x + (i % 2 ? 0.8 : -0.8), y0 + i * 1.7, 0.9, 1.1, i % 2 ? shade(c, -0.15) : c); };
  switch (a) {
    case 'cicely': umbel(5, 3.5, '#fcf8ee'); umbel(10.5, 2.8, '#fcf8ee'); umbel(8, 1.6, '#ffffff'); break;
    case 'hemlock':
      umbel(5, 3.5, '#f0ece0'); umbel(10.5, 2.8, '#f0ece0');
      for (const y of [7, 10, 13]) p.dot(8.2, y, '#7a2a5a');
      break;
    case 'feverfew': daisy(5, 4, '#e8c030'); daisy(10.5, 3.4, '#e8c030'); daisy(8, 1.8, '#e8c030'); break;
    case 'chamomile': daisy(4.6, 4.4, '#f0d040'); daisy(11, 4, '#f0d040'); p.ellipse(8, 1.8, 1, 1, '#f0d040'); break;
    case 'comfrey': bells(11, 2, '#9a5ac8', 3); bells(4.5, 3, '#8a4ab8', 2); break;
    case 'foxglove': bells(8, 0.6, '#e07ab0', 5); for (const y of [1.6, 5]) p.dot(8, y, '#7a2a5a'); break;
  }
}

/**
 * A bank bundle: the item's own icon, a second copy peeking out behind it, and twine tied round
 * the middle with a bow, so it reads as "a bundle of these" at a glance.
 */
function bundleIcon(inner: string): HiCanvas {
  const base = iconCanvas(inner);
  const c: HiCanvas = document.createElement('canvas');
  c.width = base.width; c.height = base.height; c.k = base.k;
  const ctx = c.getContext('2d');
  if (!ctx) return base;
  const u = c.width / 16; // one logical pixel
  ctx.globalAlpha = 0.55;
  ctx.drawImage(base, -2 * u, -2 * u); // the copy behind
  ctx.globalAlpha = 1;
  ctx.drawImage(base, u, u);
  // twine: a band across the middle, and a small bow on top
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(0, 9 * u, c.width, 2 * u);
  ctx.fillStyle = '#c8a06a'; ctx.fillRect(0, 9 * u, c.width, u);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(6 * u, 7 * u, 4 * u, 4 * u);
  ctx.fillStyle = '#d8b47a'; ctx.fillRect(6.5 * u, 7.5 * u, u, u); ctx.fillRect(8.5 * u, 7.5 * u, u, u);
  return c;
}

function draw(key: string): HiCanvas {
  if (key.startsWith('bundle:')) return bundleIcon(key.slice(7));
  const [kind, a, b] = key.split(':');
  if (kind === 'skill') return skillIcon(a);
  if (kind === 'slot') return slotIcon(a);
  if (kind === 'map') return mapIcon(a);
  if (kind === 'bless') return blessIcon(a);
  const p = new Px(16, 16, K);
  const metal = C.metal[a] ?? C.metal.bronze;
  const trim = C.trim[a];
  const mL = shade(metal, 0.35), mD = shade(metal, -0.25);

  switch (kind) {
    case 'coins': {
      const coin = (x: number, y: number) => {
        p.ellipse(x, y + 0.6, 3.2, 1.9, '#b07c1e'); // rim / edge
        p.ellipse(x, y, 3.2, 1.8, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#fff0a8' : Math.hypot(nx, ny) > 0.72 ? '#e0a832' : '#f4cc58'));
        p.ellipse(x, y, 1.4, 0.7, '#dca43a');
      };
      for (const [x, y] of [[5, 13], [5, 11.6], [5, 10.2], [11, 13], [11, 11.6]] as const) coin(x, y);
      // one coin standing face-on, with an embossed star
      p.ellipse(10, 6.5, 3.6, 3.6, '#c8902a');
      p.ellipse(9.8, 6.3, 3.2, 3.2, (_x, _y, nx, ny) => (nx + ny < -0.8 ? '#fff4b8' : Math.hypot(nx, ny) > 0.78 ? '#e0a832' : '#f6d264'));
      p.line(9.8, 4.6, 9.8, 7.8, '#d09a30', 0.5); p.line(8.3, 6.2, 11.3, 6.2, '#d09a30', 0.5);
      p.dot(8.5, 4.5, '#ffffff');
      break;
    }
    case 'bones': {
      p.line(4, 12, 12, 4, '#e8e2cc', 2);
      p.line(4.6, 12.4, 12.4, 4.6, '#c8c0a8', 0.6);
      for (const [x, y] of [[2.6, 11.6], [4.4, 13.4], [11.6, 2.6], [13.4, 4.4]] as const) {
        p.ellipse(x, y, 1.7, 1.7, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ffffff' : nx + ny > 0.6 ? '#cfc6ae' : '#f0eadc'));
      }
      p.line(6, 9, 9, 6, '#fffcf0', 0.5);
      break;
    }
    case 'feather': {
      p.ellipse(8.6, 7, 3.2, 6, (_x, _y, nx, ny, fx, fy) => {
        if (Math.abs(nx * 0.85 + ny * 0.5) < 0.08) return null; // a notch in the vane
        const barb = Math.floor((fx * 1.2 + fy * 2) * 2) % 2 === 0;
        return nx < -0.05 ? (barb ? '#ffffff' : '#eeeef4') : barb ? '#dcdce8' : '#c8c8d8';
      });
      p.line(4, 14, 11.5, 1.5, '#b8a888', 0.6);
      p.line(3, 15, 5, 12, '#8a7a5e', 0.8);
      break;
    }
    case 'tail':
      p.line(3, 4, 6, 9, '#e0a0a0', 1.4); p.line(6, 9, 11, 10, '#e0a0a0', 1.2); p.line(11, 10, 13, 13, '#d89090', 1);
      p.line(3.2, 4, 6, 8.6, '#f4c8c8', 0.5);
      break;
    case 'logs': {
      const bark = a === 'oak' ? '#7a5a2e' : a === 'willow' ? '#85816a' : '#8a6444';
      const wood = a === 'oak' ? '#e0b47a' : a === 'willow' ? '#e0d4ac' : '#e8c48c';
      const log = (x: number, y: number) => {
        p.rect(x - 3.5, y - 2, 7, 4, bark);
        p.rect(x - 3.5, y - 2, 7, 1, shade(bark, 0.3));
        p.rect(x - 3.5, y + 1.5, 7, 0.5, shade(bark, -0.3));
        for (const [dx, dy] of [[-2.5, -0.5], [-1, 0.5], [0.5, -0.5], [2, 0.5]]) p.line(x + dx, y + dy, x + dx + 1, y + dy, shade(bark, -0.25), 0.5);
        p.ellipse(x + 3.5, y, 1.6, 2.05, shade(bark, -0.2));
        p.ellipse(x + 3.5, y, 1.25, 1.65, (_x, _y, nx, ny) => { const r = Math.hypot(nx, ny); return r > 0.55 && r < 0.75 ? shade(wood, -0.18) : wood; });
        p.dot(x + 3.5, y, shade(wood, -0.35));
      };
      log(4.5, 12); log(11, 12.5); log(8, 8);
      break;
    }
    case 'plank':
      p.rect(3, 5, 10, 7, '#aa794b');
      p.rect(3, 5, 10, 1, '#d6aa73');
      p.rect(3, 11, 10, 1, '#785336');
      p.line(4, 7, 12, 7, '#8a603e', 0.5);
      p.line(5, 9.5, 11, 9.5, '#d6aa73', 0.5);
      break;
    case 'spider_silk':
      for (const [x, y] of [[5, 6], [8, 4], [11, 6], [5, 10], [8, 12], [11, 10]]) p.ellipse(x, y, 2.7, 2, '#ddd6c4');
      p.ellipse(8, 8, 4, 3.5, '#f4eee0');
      p.line(5, 7, 11, 9, '#c6bda8', 0.5);
      p.line(6, 10, 10, 6, '#c6bda8', 0.5);
      break;
    case 'woodland_mushroom':
      p.rect(6.5, 8, 3, 5, '#e8d8ba');
      p.ellipse(8, 7, 5, 3.4, '#a58462');
      p.ellipse(6.5, 5.8, 2, 0.8, '#d7bd98');
      p.line(4, 8.5, 12, 8.5, '#e8d8ba', 0.6);
      break;
    case 'ore': {
      const ore = C.ore[a] ?? '#888';
      p.ellipse(8, 9.5, 6.4, 5.2, (x, y, nx, ny) => {
        const facet = (Math.floor(x / 3) + Math.floor(y / 3)) % 2;
        const l = -nx * 0.6 - ny * 0.8;
        return l > 0.55 ? C.rock[2] : l > -0.2 ? (facet ? C.rock[1] : shade(C.rock[1], 0.08)) : C.rock[0];
      });
      for (const [x, y, r] of [[5.5, 8, 1.3], [9.5, 11, 1.1], [10.5, 7, 1.4], [6.5, 12, 0.9], [12, 10, 0.8]] as const) {
        p.ellipse(x, y, r, r * 0.9, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(ore, 0.45) : nx + ny > 0.5 ? shade(ore, -0.3) : ore));
        p.dot(x - r * 0.4, y - r * 0.4, '#ffffff');
      }
      break;
    }
    case 'fish': {
      const raw = b === 'raw';
      if (a === 'shrimp') {
        const body = raw ? '#e8907e' : '#e8663a', hi = shade(body, 0.4), lo = shade(body, -0.22);
        // a curled body of shell segments
        const seg: [number, number, number][] = [[11, 6, 2.4], [12, 8.6, 2.3], [11.2, 11, 2.1], [9, 12.4, 1.9], [6.6, 12.6, 1.6]];
        for (const [x, y, r] of seg) p.ellipse(x, y, r, r, (_x, _y, nx, ny) => (nx + ny < -0.5 ? hi : nx + ny > 0.6 ? lo : body));
        for (let i = 0; i < seg.length - 1; i++) p.dot((seg[i][0] + seg[i + 1][0]) / 2, (seg[i][1] + seg[i + 1][1]) / 2, lo);
        p.tri(5.5, 12.6, 2.5, 10.5, 3, 14.5, lo); // tail fan
        p.line(9.5, 4.5, 4, 2, lo, 0.5); p.line(10.5, 4.2, 6, 1, lo, 0.5); // antennae
        for (const x of [9, 10.5, 12]) p.line(x, 13.2, x - 1, 15, lo, 0.5); // legs
        p.dot(11.5, 5.5, '#2a1e18');
      } else {
        // raw colours per species: sardine blue, herring silver, trout olive with a pink stripe
        const rawCol: Record<string, [string, string, string]> = {
          herring: ['#b4c4d0', '#4a6a8a', '#f2f6f8'], trout: ['#a8a070', '#6a6a3e', '#f0e0c8'], salmon: ['#c8b0a8', '#6a6a7a', '#f8e0d8'],
        };
        const [rb, rk, rl] = rawCol[a] ?? ['#8aa8c4', '#5a7a9a', '#e4ecf2'];
        const body = raw ? rb : '#c08a52', back = raw ? rk : '#8a5a30', belly = raw ? rl : '#e8c890';
        p.tri(11.5, 8, 15, 4.5, 15, 11.5, back); // tail
        p.line(13, 6, 14.5, 8, shade(back, 0.2), 0.5); p.line(13, 10, 14.5, 8.5, shade(back, 0.2), 0.5);
        p.tri(5, 5.4, 9.5, 5.2, 7, 3, back); // dorsal fin
        p.ellipse(7, 8, 5.6, 3.3, (_x, _y, _nx, ny, fx, fy) => {
          if (ny > 0.35) return belly;
          const scale = (Math.floor(fx * 2) + Math.floor(fy * 2)) % 2 === 0 && ny > -0.6;
          return ny < -0.45 ? back : scale ? shade(body, -0.08) : body;
        });
        p.line(4, 6.2, 4.6, 9.5, shade(body, -0.3), 0.5); // gill
        p.dot(2.5, 7, '#ffffff'); p.dot(3, 7, '#1e1814'); p.dot(3, 7.5, '#1e1814');
        if (a === 'salmon') p.ellipse(7, 8.4, 3.6, 1.4, raw ? '#f0a088' : '#e88a5a'); // pink flesh showing
        if (a === 'trout') p.line(3.5, 8.2, 11.5, 8.2, raw ? '#e89a9a' : '#e8a070', 0.7); // the pink stripe (golden once cooked)
        if (raw && a === 'trout') { for (const [x, y] of [[6, 6.4], [8.5, 6.8], [10, 6.2], [7.2, 5.8]] as const) p.dot(x, y, '#3a3a22'); }
        if (!raw) for (const x of [6, 8.5]) p.line(x, 5.5, x + 1.6, 10, '#6a3a1a', 0.5); // grill marks
      }
      break;
    }
    case 'lobster': {
      const sh = a === 'raw' ? '#4a6a8a' : '#d8503a', hi = shade(sh, 0.4), lo = shade(sh, -0.3);
      const part = (x: number, y: number, rx: number, ry: number) => p.ellipse(x, y, rx, ry, (_x, _y, nx, ny) => (nx + ny < -0.5 ? hi : nx + ny > 0.6 ? lo : sh));
      for (const [x, y] of [[9, 10.5], [10.5, 12], [12, 13.2]] as const) part(x, y, 1.8, 1.5); // tail segments
      p.tri(12.5, 13.5, 15.5, 12.5, 14.5, 15.5, lo); // tail fan
      part(7, 8, 3, 2.4); // body
      part(3.2, 4, 2, 1.4); part(6.5, 2.8, 1.4, 2); // claws
      p.line(4.5, 6, 5.5, 7, lo, 0.8); p.line(6.5, 4.5, 6.8, 6, lo, 0.8);
      p.line(6, 6.5, 1, 9, lo, 0.4); p.line(7, 6.2, 2, 11, lo, 0.4); // feelers
      p.dot(6, 7, '#1e1612');
      break;
    }
    case 'rod':
      p.line(2, 14.5, 13, 2, '#8a6444', 0.9); p.line(2, 14.5, 5, 11, '#4a3424', 1.4); // rod and grip
      p.ellipse(5.5, 11.5, 1.3, 1.3, '#a8acb4'); // reel
      for (let t = 0; t <= 1; t += 0.02) p.dot(13 + t * 1.5, 2 + t * 10 + Math.sin(t * 3) * 0.6, '#e8e4d8'); // line
      if (a === 'fly') { p.line(14, 12, 15.5, 11, '#e8d070', 0.8); p.line(14, 12, 15.5, 13.2, '#c84a3a', 0.8); } // the feather fly
      else { p.ellipse(14.5, 12.5, 0.9, 1.1, '#d8503e'); p.dot(14.5, 11.9, '#ffffff'); } // float
      break;
    case 'bread':
      p.ellipse(8, 10, 6.5, 4, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#f0c880' : ny > 0.5 ? '#a8682e' : '#d89a50'));
      for (const x of [5, 8, 11]) p.line(x - 1, 8, x + 1, 9.5, '#f4dca0', 0.6);
      break;
    case 'egg':
      if (a === 'fried') {
        p.ellipse(8, 9, 6.5, 4.6, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#ffffff' : '#f2ece0'));
        p.ellipse(7.5, 8.5, 2.4, 2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ffe070' : '#f0b020'));
      } else p.ellipse(8, 9, 4.2, 5.4, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#f2d6b0' : ny > 0.5 ? '#a8704a' : '#d0a074'));
      break;
    case 'milk':
      p.rect(4.5, 5, 7, 9.5, '#e8e4dc'); p.rect(4.5, 5, 7, 2.5, '#fbfaf6'); p.rect(10, 5, 1.5, 9.5, '#c8c4bc');
      p.ellipse(8, 5, 3.5, 1.2, '#ffffff'); p.tri(4.5, 5, 3, 4, 4.5, 6.5, '#e8e4dc'); // lip
      p.line(11.5, 7, 13.5, 8.5, '#a8a49c', 0.7); p.line(13.5, 8.5, 11.5, 12, '#a8a49c', 0.7); // handle
      p.rect(4.5, 9, 5.5, 1, '#6a8ab0'); // a blue band
      break;
    case 'cake':
      p.rect(3, 8, 10, 6, '#e8b060'); p.rect(3, 8, 10, 1.5, '#fff0c8'); p.rect(3, 11, 10, 0.8, '#f0d890');
      p.ellipse(8, 8, 5, 1.6, '#ffe8b0'); p.ellipse(8, 6.5, 1.2, 1, '#d8402e'); p.dot(7.7, 6.2, '#ffffff');
      for (const x of [4, 7, 10]) p.line(x, 9, x + 0.5, 11, '#d89a2e', 0.6); // honey drips
      break;
    case 'grain': {
      const gold = a === 'gold';
      if (gold) p.ellipse(8, 7, 7, 7, '#ffe8a040');
      for (let i = 0; i < 5; i++) {
        const x = 5 + i * 1.6;
        p.line(8, 15, x, 4, gold ? '#e8b848' : '#c8a050', 0.5);
        p.ellipse(x, 4.5, 0.9, 2.2, (_x, _y, nx) => (nx < 0 ? (gold ? '#fff0a0' : '#f6d878') : gold ? '#f0b830' : '#d8a840'));
      }
      p.rect(6.5, 10, 3, 1.2, gold ? '#c8402c' : '#8a5a2e');
      if (gold) for (const [x, y] of [[3, 3], [13, 5], [12, 1.5]] as const) p.dot(x, y, '#fffbe0');
      break;
    }
    case 'flour': // a little tied sack, dusted white
      p.ellipse(8, 10.5, 5.2, 4.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#fbf6ea' : nx > 0.5 || ny > 0.6 ? '#cfc3a8' : '#ece4d0'));
      p.rect(6.4, 4.5, 3.2, 2.5, '#e6dcc6'); p.ellipse(8, 4.2, 2.4, 1.1, '#f4eee0');
      p.rect(6, 6.3, 4, 0.9, '#a8784a'); // the tie
      for (const [x, y] of [[4, 14.5], [12.5, 14.2], [3, 13.6]] as const) p.dot(x, y, '#fbf8f0');
      break;
    case 'pie': { // raw: pale crust; whole: golden with vents; half: a cut wedge showing the beef
      const raw = a === 'raw', half = a === 'half';
      const crust = raw ? '#ead6a8' : '#d89a4a', crustL = raw ? '#f6ead0' : '#f0c47a', crustD = raw ? '#c8b080' : '#a8682e';
      p.ellipse(8, 11.5, 6.6, 3, '#b8b8c0'); // the tin
      p.ellipse(8, 10, 6.2, 3.6, (x, _y, nx, ny) => {
        if (half && x > 8) return null;
        return nx + ny < -0.55 ? crustL : ny > 0.55 ? crustD : crust;
      });
      if (half) { p.rect(8, 7, 1.2, 5.8, '#8a4a2a'); p.rect(8, 7, 1.2, 1, crustL); p.dot(8.6, 9.5, '#b8683a'); }
      else for (const [x, y] of [[6, 9], [8.5, 8.4], [10.5, 9.6]] as const) p.line(x - 0.7, y, x + 0.7, y - 0.4, crustD, 0.5);
      for (let t = 0; t < Math.PI * 2; t += 0.45) { // crimped edge
        const x = 8 + Math.cos(t) * 6, y = 10 + Math.sin(t) * 3.4;
        if (!half || x <= 8.5) p.dot(x, y, crustL);
      }
      break;
    }
    case 'stalk': // a wheat stalk gone grey with rot
      p.line(8, 15, 9, 4, '#8a8a7e', 0.7);
      p.ellipse(9.2, 4.5, 1.2, 2.6, (_x, _y, nx) => (nx < 0 ? '#b8b6a8' : '#86847a'));
      p.line(8.5, 9, 11.5, 7, '#8a8a7e', 0.5); p.line(8.2, 11, 5.5, 9.5, '#8a8a7e', 0.5);
      for (const [x, y] of [[7.6, 13.5], [8.6, 12], [7.8, 15]] as const) p.ellipse(x, y, 1, 0.8, '#5a6a4a'); // mould
      break;
    case 'charm': // feathers bound to a bone with red thread, on a loop of cord
      for (let t = 0; t <= 1; t += 0.03) p.dot(8 + Math.sin(t * Math.PI * 2) * 4, 1.5 + t * 4 - Math.sin(t * Math.PI) * 1, '#8a6444');
      p.line(6, 7, 10, 12, '#f4ecd8', 1.4); p.ellipse(5.6, 6.6, 1.1, 1.1, '#fcf8ee'); p.ellipse(10.4, 12.4, 1.1, 1.1, '#fcf8ee');
      p.ellipse(5.5, 11, 1.3, 3.2, (_x, _y, nx) => (nx < 0 ? '#c88a4a' : '#9a6232'));
      p.ellipse(11, 7.5, 1.2, 3, (_x, _y, nx) => (nx < 0 ? '#f4ead8' : '#c8bca8'));
      p.rect(7.4, 8.6, 1.6, 1.2, '#d8402e');
      break;
    case 'mask': { // the chicken mask: white feathers, red comb and wattle, a yellow beak
      p.ellipse(8, 9, 5.8, 5.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : nx > 0.5 || ny > 0.6 ? '#d8d0c0' : '#f4eee2'));
      for (const x of [5.5, 8, 10.5]) p.ellipse(x, 3.6, 1.5, 1.9, '#e0503a');
      p.ellipse(8, 10.2, 1.8, 1.2, '#f0b430'); p.tri(6.4, 10, 9.6, 10, 8, 12.4, '#e09a20');
      p.ellipse(8, 13.2, 1, 1.3, '#d8402e');
      p.ellipse(5.6, 8, 0.9, 0.9, '#2a2420'); p.ellipse(10.4, 8, 0.9, 0.9, '#2a2420');
      p.dot(5.3, 7.7, '#ffffff'); p.dot(10.1, 7.7, '#ffffff');
      break;
    }
    case 'crown': // Grisk's crown: a bent drain cover, polished gold at the points
      p.ellipse(8, 12, 6, 2.6, (_x, _y, nx) => (nx < -0.3 ? '#a8a8a0' : nx > 0.4 ? '#6a6a64' : '#8a8a82'));
      for (const [x, h] of [[3.5, 5], [6, 7.5], [8.5, 8.5], [11, 7.5], [13, 5]] as const) {
        p.tri(x - 1.4, 11.5, x + 1.4, 11.5, x, 11.5 - h, (_x, _y) => (_x < x ? '#b8b8ae' : '#7a7a72'));
        p.ellipse(x, 11.6 - h, 0.9, 0.9, '#e8c048');
      }
      for (let x = 4; x <= 12; x += 2) p.rect(x, 11.4, 0.7, 1.8, '#5a5a54'); // the drain slots
      p.ellipse(8, 12.4, 1, 0.8, '#c84a3a');
      break;
    case 'miners_lamp':
      p.line(5, 5, 5, 2.5, '#6a5a46', 0.8); p.line(5, 2.5, 11, 2.5, '#6a5a46', 0.8); p.line(11, 2.5, 11, 5, '#6a5a46', 0.8);
      p.rect(4, 5, 8, 8, '#806b4e'); p.rect(5, 6, 6, 6, '#f4d57a'); p.rect(7.5, 7, 1, 4, '#e8903a');
      p.rect(4, 12, 8, 2, '#5a4a38'); p.line(8, 5, 8, 12, '#a08a60', 0.5);
      break;
    case 'lamp': { // an XP lamp: a little oil lamp with a spout, a handle and a flame
      const body = a === 'silver' ? '#b8c4d0' : '#d8a848';
      const flame = a === 'silver' ? '#8ad0ff' : '#ffb840';
      p.ellipse(7.5, 11, 5, 2.8, (_x, _y, nx, ny) => (nx + ny < -0.6 ? shade(body, 0.4) : ny > 0.45 ? shade(body, -0.35) : body));
      p.tri(11, 9.6, 11.5, 12, 15, 9, shade(body, -0.1)); // spout
      for (let t = 0; t <= 1; t += 0.05) p.dot(2.6 - Math.sin(t * Math.PI) * 2, 9.4 + t * 3, shade(body, -0.3)); // handle
      p.ellipse(7.5, 8.6, 2.2, 0.9, shade(body, 0.2)); p.rect(7, 7, 1, 1.6, shade(body, -0.2)); // lid and knob
      p.ellipse(14.6, 7.2, 0.9, 1.6, flame); p.dot(14.6, 7.6, '#fff8e0');
      p.rect(3.5, 13.6, 8, 0.8, shade(body, -0.45)); // foot
      break;
    }
    case 'tinderbox':
      p.rect(3, 6, 10, 7, '#8a6444'); p.rect(3, 6, 10, 1.5, '#a8805a'); p.rect(4, 8, 8, 4, '#5a4030');
      p.rect(9, 3, 4, 2, '#a8acb4'); p.dot(8, 4, '#f8d060'); p.dot(7, 3, '#f8a040');
      break;
    case 'bucket':
      p.rect(3.5, 6, 9, 8.5, '#a8784a'); p.rect(3.5, 6, 2, 8.5, '#c8986a'); p.rect(10.5, 6, 2, 8.5, '#8a5a32');
      for (const y of [7.5, 12.5]) p.rect(3.5, y, 9, 0.8, '#6a6a72');
      for (let t = 0; t <= 1; t += 0.04) p.dot(3.5 + t * 9, 6 - Math.sin(t * Math.PI) * 4, '#6a6a72');
      break;
    case 'jug':
      p.ellipse(8, 10, 5, 5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#e8a878' : nx + ny > 0.6 ? '#9a5a36' : '#c8784a'));
      p.rect(6, 2.5, 4, 3.5, '#c8784a'); p.rect(6, 2.5, 4, 1, '#e8a878');
      p.line(12.5, 6, 14, 8, '#9a5a36', 1); p.line(14, 8, 12.5, 12, '#9a5a36', 1);
      break;
    case 'silk':
      p.ellipse(8, 9, 6, 4.5, (_x, _y, nx, ny, fx) => (Math.sin(fx * 1.4) > 0.6 ? '#e8a8d8' : nx + ny < -0.5 ? '#f8d8f0' : '#c87ab8'));
      p.ellipse(8, 9, 1.6, 4.5, '#a85a98');
      break;
    case 'spice':
      p.tri(2, 13, 14, 13, 8, 4, '#e8dcc0'); p.tri(4, 13, 12, 13, 8, 7, '#d8502e');
      p.dot(7, 10, '#f0a040'); p.dot(9, 11, '#a83a1e'); p.line(8, 4, 8, 2, '#8a6a4a', 0.6);
      break;
    case 'gem': {
      const gem = a === 'emerald' ? '#3ac870' : '#4a6ae8';
      p.tri(4, 7, 12, 7, 8, 14, shade(gem, -0.25)); p.tri(5.5, 4, 10.5, 4, 8, 7, shade(gem, 0.3));
      p.tri(4, 7, 5.5, 4, 8, 7, gem); p.tri(12, 7, 10.5, 4, 8, 7, shade(gem, 0.1));
      p.dot(6.5, 5, '#ffffff');
      break;
    }
    case 'bait':
      p.ellipse(8, 11, 5.5, 3.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#b49870' : ny > 0.5 ? '#6a5236' : '#8a6e4a')); // tin of earth
      for (const [x0, y0, x1, y1] of [[4, 9, 8, 7], [8, 10, 12, 8.5], [6, 12, 10, 11]] as const) {
        p.line(x0, y0, (x0 + x1) / 2, y0 - 1.5, '#e89a8a', 0.9); p.line((x0 + x1) / 2, y0 - 1.5, x1, y1, '#e89a8a', 0.9);
      }
      break;
    case 'pot': {
      drawPot(p, 8, 9, 1.1);
      break;
    }
    case 'ale':
      p.rect(4, 4, 7, 10, '#8a5a32'); p.rect(4, 4, 2, 10, '#a8784a'); p.rect(10, 4, 1, 10, '#6a4224');
      for (const y of [6, 11]) p.rect(4, y, 7, 0.8, '#5a5a62');
      p.ellipse(7.5, 4, 3.6, 1.6, '#f4ead0'); p.ellipse(6, 3, 1.6, 1.2, '#fff8e8'); // foam
      p.line(11, 6, 13.5, 7, '#6a4224', 1); p.line(13.5, 7, 13.5, 11, '#6a4224', 1); p.line(13.5, 11, 11, 12, '#6a4224', 1); // handle
      break;
    case 'hunter_snare':
      p.line(3, 13, 12, 3, '#6a4a30', 1.4);
      p.ellipse(8, 9, 3.5, 4.5, '#d6c49c');
      p.ellipse(8, 9, 2.4, 3.4, '#6a7c54');
      p.line(11, 6, 13, 4, '#d6c49c', 0.8);
      break;
    case 'hunters_pouch':
      p.ellipse(8, 10, 4.5, 4.3, '#735239');
      p.ellipse(7.5, 9.5, 3.7, 3.6, '#a97c4e');
      p.rect(5, 4, 6, 3, '#6d7f4e');
      p.line(5, 6, 11, 6, '#d3b97d', 0.8);
      p.ellipse(8, 9, 1, 1, '#e4c978');
      break;
    case 'hare_pelt':
      p.ellipse(8, 9, 4.5, 5, '#947a60');
      p.ellipse(8, 8.5, 3.4, 4, '#c6ad89');
      p.line(5, 5, 3, 2, '#947a60', 1.5);
      p.line(10, 5, 13, 2, '#947a60', 1.5);
      p.line(5, 11, 3, 14, '#947a60', 1.5);
      p.line(11, 11, 13, 14, '#947a60', 1.5);
      break;
    case 'thread':
      p.rect(5, 3, 6, 1.5, '#a8784a'); p.rect(5, 12.5, 6, 1.5, '#a8784a');
      p.rect(5.5, 4.5, 5, 8, '#e8e0c8');
      for (let y = 5; y < 12.5; y += 1) p.line(5.5, y, 10.5, y + 0.5, '#c8bc9c', 0.4);
      for (let t = 0; t <= 1; t += 0.03) p.dot(10.5 + t * 4, 8 + Math.sin(t * 5) * 2, '#e8e0c8');
      break;
    case 'meat': {
      const raw = a === 'raw';
      const body = raw ? '#d8787a' : '#a8642e';
      p.line(10, 10, 14, 14, '#f0eadc', 1.5);
      for (const [x, y] of [[14.2, 13], [13, 14.6]] as const) p.ellipse(x, y, 1.2, 1.2, '#fcf8ee');
      p.ellipse(7, 7.5, 5.4, 4.6, (_x, _y, nx, ny, fx, fy) => {
        if (nx + ny < -0.75) return raw ? '#f6c0b8' : '#e8a858';
        if (raw && Math.abs(Math.sin(fx * 1.6 + fy * 0.6)) < 0.12) return '#f2d8cc'; // marbling
        return nx + ny > 0.7 ? shade(body, -0.25) : body;
      });
      if (!raw) { p.line(4, 6, 8, 3.5, '#6a3818', 0.5); p.line(5, 9, 10, 6, '#6a3818', 0.5); p.dot(5, 5, '#fff0c0'); }
      break;
    }
    case 'herb': {
      p.line(8, 15, 8, 6, '#3e7a32', 0.8);
      const leaf = (x: number, y: number, rx: number, ry: number) => {
        p.ellipse(x, y, rx, ry, (_x, _y, nx, ny) => (Math.abs(nx * 0.3 + ny) < 0.12 ? '#c8f098' : nx + ny < -0.3 ? '#8ad868' : nx + ny > 0.6 ? '#3e9a44' : '#5cbc52'));
      };
      leaf(4.5, 8.5, 3, 1.6); leaf(11.5, 7.5, 3, 1.6); leaf(8, 3.8, 1.8, 2.8); leaf(5.5, 12, 2.4, 1.3); leaf(10.5, 11.5, 2.4, 1.3);
      herbFlowers(p, a);
      break;
    }
    case 'berries': {
      p.line(8, 1.5, 9, 5, '#3e7a32', 0.6);
      p.ellipse(11, 3.5, 2.5, 1.2, '#5cbc52');
      for (const [x, y] of [[6, 9], [10.5, 9], [8.2, 12.5], [8.2, 6.2], [4.5, 12.5], [12, 12.5]] as const) {
        p.ellipse(x, y, 2.3, 2.3, (_x, _y, nx, ny) => (nx + ny < -0.8 ? '#ffd8e0' : nx + ny > 0.6 ? '#b01c3a' : '#e8304e'));
        p.dot(x - 0.8, y - 0.8, '#ffffff');
      }
      break;
    }
    case 'burnt':
      p.ellipse(8, 9, 5.5, 3.8, (_x, _y, nx, ny, fx, fy) => ((Math.floor(fx * 2) * 3 + Math.floor(fy * 2)) % 5 === 0 ? '#4a3a30' : nx + ny < -0.6 ? '#5a4a40' : '#2a2420'));
      for (const [x, y] of [[6, 8], [9.5, 10], [10, 7.5]] as const) p.dot(x, y, '#e8743a');
      p.line(7, 4.5, 6.5, 2.5, '#9a9aa0', 0.5); p.line(9.5, 4.5, 10, 2, '#b8b8c0', 0.5);
      break;
    case 'axe':
      handle(p, 3.5, 14.5, 10.5, 3.5);
      p.ellipse(11.5, 4.5, 3.6, 3.4, (_x, _y, nx, ny) => (nx < -0.35 ? null : nx > 0.62 ? shade(metal, 0.7) : nx + ny < -0.2 ? mL : ny > 0.3 ? mD : metal));
      p.rect(9.5, 3, 2, 3, mD);
      rivet(p, 10.2, 4, metal);
      break;
    case 'pickaxe':
      handle(p, 3.5, 14.5, 10, 4.5);
      p.line(3, 4.5, 6.5, 2.5, metal, 1.5); p.line(6.5, 2.5, 10, 2.5, metal, 1.6); p.line(10, 2.5, 14.5, 6.5, metal, 1.5);
      p.line(3, 4.2, 6.5, 2.2, mL, 0.5); p.line(6.5, 2.2, 10, 2.2, mL, 0.5); p.line(10, 2.2, 14, 6, mL, 0.5);
      p.dot(2.5, 5, shade(metal, 0.7)); p.dot(15, 7, shade(metal, 0.7));
      rivet(p, 9, 3, metal);
      break;
    case 'net':
      handle(p, 2.5, 14.5, 7, 9.5);
      p.ellipse(10, 6, 4.6, 4.6, (_x, _y, nx, ny, fx, fy) => {
        if (Math.hypot(nx, ny) > 0.82) return '#a87a4a';
        const u = (fx + fy) * 1.3, v = (fx - fy) * 1.3;
        return Math.abs(u - Math.round(u)) < 0.14 || Math.abs(v - Math.round(v)) < 0.14 ? '#e8e0c0' : null;
      });
      break;
    case 'dagger':
      blade(p, 6, 10, 13, 3, 2.4, metal);
      p.line(4, 8, 8, 12, '#6a4a2e', 1.2); // crossguard
      grip(p, 4.5, 11.5, 2.5, 13.5);
      p.ellipse(2, 14, 1.2, 1.2, '#b88a40');
      break;
    case 'sword':
      blade(p, 5, 11, 14, 2, 2.8, metal);
      if (trim) p.line(6.5, 9.5, 12, 4, trim, 0.5);
      p.line(2.5, 8.5, 7.5, 13.5, trim ?? '#8a6a3a', 1.3); // crossguard
      p.dot(2.5, 8.5, shade(trim ?? '#8a6a3a', 0.5));
      grip(p, 4, 12, 2.2, 13.8);
      p.ellipse(1.6, 14.4, 1.3, 1.3, (_x, _y, nx, ny) => (nx + ny < 0 ? '#e8c060' : '#a87a28'));
      break;
    case 'warhammer':
      handle(p, 2, 14.5, 10, 4, 1.5);
      p.line(7.5, 3.2, 11.6, 6.4, metal, 2.8);
      p.line(7.5, 2.6, 10.6, 5, mL, 0.6);
      p.tri(10.8, 4.7, 12.2, 5.9, 15, 5.5, metal);
      p.rect(6.6, 2.3, 2, 2, mD);
      break;
    case 'poleaxe':
      handle(p, 1, 15, 10, 4, 1.3);
      p.tri(9, 4.7, 12.8, 3.1, 13, 7.8, mL);
      p.tri(9, 4.7, 13, 7.8, 9.2, 7.4, metal);
      p.tri(9.4, 4.2, 10.5, 3.7, 12, 0.5, mL);
      p.line(8, 5.8, 6.5, 4.6, mD, 1.3);
      break;
    case 'flail': { // a threshing flail: a handstaff, a short chain, and a studded swingle hanging from it
      handle(p, 2, 14.5, 7.5, 6, 1.5);
      p.ellipse(7.6, 5.6, 0.9, 0.9, shade(metal, -0.2)); // the cap the chain hangs from
      for (const [x, y] of [[8.6, 4.6], [9.6, 3.9], [10.6, 3.6]] as const) p.ellipse(x, y, 0.6, 0.6, (_x, _y, nx) => (nx < 0 ? '#c8ccd4' : '#7a7c84')); // chain links
      // the swingle: a short club of wood, banded and studded with metal, swinging out to the right
      p.line(11.2, 3.8, 14.6, 8.6, '#7a5030', 2.6);
      p.line(11, 3.4, 14.4, 8.2, '#a87850', 0.8);
      for (const t of [0.15, 0.85]) p.line(11.2 + 3.4 * t - 1.1, 3.8 + 4.8 * t + 0.8, 11.2 + 3.4 * t + 1.1, 3.8 + 4.8 * t - 0.8, metal, 0.8); // bands
      for (const [x, y] of [[12.2, 5.6], [13.4, 7.2], [11.6, 6.6], [14.2, 5.8]] as const) { p.dot(x, y, shade(metal, 0.6)); p.dot(x + 0.5, y + 0.5, shade(metal, -0.3)); } // studs
      if (trim) p.line(3, 13.2, 4, 11.8, trim, 0.8);
      break;
    }
    case 'falchion': { // a short, broad single-edged blade that swells toward a clipped point
      // back edge straight, cutting edge bellying out: a lit back and a darker belly
      p.tri(5.5, 10.5, 13.5, 2.5, 7, 12, shade(metal, 0.38));
      p.tri(7, 12, 13.5, 2.5, 15, 4.8, shade(metal, -0.1));
      p.tri(7, 12, 15, 4.8, 13.6, 7.6, shade(metal, -0.2)); // the swell near the tip
      p.line(13.5, 2.5, 15, 4.8, shade(metal, 0.6), 0.6); // the clipped point
      p.line(6.4, 10.6, 12.6, 4.2, shade(metal, 0.75), 0.5); // glint along the back
      p.line(3.4, 9, 7.6, 13.2, trim ?? '#8a6a3a', 1.3); // crossguard
      p.dot(3.4, 9, shade(trim ?? '#8a6a3a', 0.5));
      grip(p, 4.6, 12.2, 2.6, 14);
      p.ellipse(2, 14.6, 1.2, 1.2, (_x, _y, nx, ny) => (nx + ny < 0 ? '#e8c060' : '#a87a28'));
      break;
    }
    case 'bill': // the hedger's billhook on a long haft: a forward hook, a top spike and a back spur
      handle(p, 1, 15, 9, 7, 1.3, '#b08a5a');
      p.dot(1.2, 14.8, shade('#b08a5a', -0.35));
      p.tri(8.4, 8.6, 10.8, 3.4, 12.4, 6.8, shade(metal, 0.3)); // the blade
      p.tri(8.4, 8.6, 12.4, 6.8, 10.6, 9.4, shade(metal, -0.12));
      p.ellipse(12.6, 8, 1.9, 1.9, (_x, _y, nx, ny) => (nx < -0.2 && ny < 0.3 ? null : ny < -0.3 ? null : shade(metal, -0.05))); // the hook curling forward
      p.tri(10.6, 3.6, 12, 3.2, 14.8, 0.6, shade(metal, 0.5)); // top spike
      p.tri(8.6, 7, 9.6, 6.2, 7.2, 4.8, shade(metal, 0.1)); // back spur
      p.line(8, 8.6, 9.6, 10, trim ?? '#c8503a', 0.8); // binding
      break;
    case 'fork': { // Grisk's drain-fork: a dark haft, three bent iron tines, a gold-wound grip
      handle(p, 1, 15, 9.5, 6.5, 1.3, '#5a3a2a');
      for (const t of [0.3, 0.4]) p.line(1 + 8.5 * t - 0.8, 15 - 8.5 * t - 0.8, 1 + 8.5 * t + 0.8, 15 - 8.5 * t + 0.8, '#d8b048', 0.6); // gold wrapping
      p.line(8.4, 8.6, 11.6, 5.4, '#7a7c84', 1.2); // the crossbar the tines grow from
      const tines: [number, number, number, number][] = [[8.6, 5.8, 10.4, 1.2], [10, 7, 14.4, 3.2], [11.4, 4.6, 14.6, 0.8]];
      for (const [x0, y0, x1, y1] of tines) { p.line(x0, y0, x1, y1, '#8a8c94', 0.9); p.line(x0 - 0.3, y0 - 0.3, x1 - 0.3, y1 - 0.3, '#c8ccd4', 0.4); }
      p.dot(14, 3.6, '#5a5c64'); // the bent tine's kink
      break;
    }
    case 'quarterstaff': { // six foot of ash, corner to corner, with caps (iron-shod: bands too)
      handle(p, 1.2, 14.8, 14.8, 1.2, 1.5, '#b08a5a');
      const cap = a === 'iron' ? metal : shade('#b08a5a', -0.35);
      p.ellipse(1.4, 14.6, 1.2, 1.2, cap); p.ellipse(14.6, 1.4, 1.2, 1.2, cap);
      if (a === 'iron') for (const t of [0.12, 0.88]) p.line(1.2 + 13.6 * t - 1, 14.8 - 13.6 * t - 1, 1.2 + 13.6 * t + 1, 14.8 - 13.6 * t + 1, metal, 0.8);
      for (const t of [0.44, 0.56]) p.line(1.2 + 13.6 * t - 0.9, 14.8 - 13.6 * t - 0.9, 1.2 + 13.6 * t + 0.9, 14.8 - 13.6 * t + 0.9, '#6a4428', 0.6); // a worn grip
      break;
    }
    case 'sling': // a leather pouch with a stone in it, on two cords that end in a loop
      for (let t = 0; t <= 1; t += 0.02) {
        p.dot(2 + 5 * t, 3 + 6 * t + Math.sin(t * Math.PI) * 1.4, '#d8c49a');
        p.dot(3.5 + 4.5 * t, 2 + 7.5 * t - Math.sin(t * Math.PI) * 1.2, '#c8b088');
      }
      p.ellipse(2.6, 2.4, 1.3, 1.3, (_x, _y, nx, ny) => (Math.hypot(nx, ny) < 0.5 ? null : '#d8c49a')); // finger loop
      p.ellipse(10.5, 10.5, 4.2, 3, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#b0784a' : ny > 0.4 ? '#6a4428' : '#8a5a34'));
      p.ellipse(10.8, 9.6, 2, 1.7, (_x, _y, nx, ny) => (nx + ny < -0.4 ? '#d8d4c8' : '#9a968c')); // the stone in the pouch
      for (const x of [7.5, 13.5]) p.dot(x, 10.5, '#e8d8b0'); // stitching
      break;
    case 'stones': // a little heap of smooth river stones
      for (const [x, y, rx, ry, c] of [[5, 11.5, 2.8, 2.2, '#a8a49a'], [10.5, 12, 3, 2.3, '#9a968e'], [7.8, 8.4, 2.6, 2.1, '#b8b4aa'], [12, 7.8, 2.2, 1.8, '#8e8a82'], [4, 7, 2, 1.7, '#c0bab0']] as const) {
        p.ellipse(x, y, rx, ry, (_x, _y, nx, ny) => (nx + ny < -0.6 ? shade(c, 0.4) : nx + ny > 0.6 ? shade(c, -0.3) : c));
      }
      break;
    case 'wand': // a rowan rod: red-brown bark, pale where it was whittled, a bead of red berries bound at the tip
      p.line(2.5, 14, 11.5, 5, '#7a3a2a', 1.4);
      p.line(2.3, 13.6, 11.3, 4.6, '#a85a40', 0.5);
      for (const t of [0.15, 0.24]) p.line(2.5 + 9 * t - 0.8, 14 - 9 * t - 0.8, 2.5 + 9 * t + 0.8, 14 - 9 * t + 0.8, '#e8d8b0', 0.5); // whittled rings
      p.line(10.6, 6, 12, 6.6, '#d8c49a', 0.5); // the thread that binds the berries
      for (const [x, y] of [[12.4, 3.6], [13.8, 4.4], [12.8, 5.2], [14, 2.8], [11.6, 2.6]] as const) p.ellipse(x, y, 1, 1, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ff8a6a' : '#d8342a'));
      p.line(13, 2, 14.6, 0.8, '#5a8a3a', 0.6); p.ellipse(15, 1, 0.8, 0.5, '#6a9a44'); // a leaf
      break;
    case 'shield':
      if (a === 'wood') {
        p.ellipse(8, 8, 6.6, 7, (_x, _y, nx, ny, fx) => {
          const r = Math.hypot(nx, ny);
          if (r > 0.86) return '#7a7c84'; // iron band
          const plank = Math.floor((fx - 1.4) / 2.6);
          const c = plank % 2 ? metal : shade(metal, -0.1);
          return Math.abs((fx - 1.4) / 2.6 - Math.round((fx - 1.4) / 2.6)) < 0.08 ? shade(metal, -0.35) : c;
        });
      } else {
        p.ellipse(8, 8, 6.6, 7, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.84 ? (trim ?? mD) : nx + ny < -0.3 ? mL : metal));
      }
      p.ellipse(8, 8, 2, 2, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#e0e0e8' : '#8a8a94'));
      for (const [x, y] of [[8, 2.2], [8, 13.5], [2.4, 8], [13.4, 8]] as const) rivet(p, x, y, '#a0a0a8');
      break;
    case 'helm': {
      if (a === 'leather') {
        p.ellipse(8, 9, 5.6, 5.4, (_x, _y, nx, ny) => (ny > 0.35 ? null : nx + ny < -0.5 ? shade(metal, 0.3) : metal));
        p.rect(2.5, 9.5, 2.4, 4.5, metal); p.rect(11.1, 9.5, 2.4, 4.5, mD); // ear flaps
        for (let x = 4; x <= 12; x += 1.5) p.dot(x, 9.6, shade(metal, 0.4)); // stitching
        p.line(8, 4, 8, 9, shade(metal, -0.3), 0.5);
        break;
      }
      p.ellipse(8, 9, 5.7, 5.6, (_x, _y, nx, ny) => (ny > 0.15 ? null : nx + ny < -0.6 ? shade(metal, 0.55) : nx + ny < -0.2 ? mL : nx > 0.5 ? mD : metal));
      p.rect(2.3, 9.5, 11.4, 1.5, trim ?? mD); // brow band
      p.rect(2.3, 11, 3, 3.5, metal); p.rect(10.7, 11, 3, 3.5, mD); // cheek guards
      p.rect(7.25, 9.5, 1.5, 4.5, shade(metal, -0.12)); // nose guard
      p.rect(5.3, 11, 1.95, 1, '#2a2420'); p.rect(8.75, 11, 1.95, 1, '#2a2420'); // eye slits
      for (const x of [3.5, 6, 10, 12.5]) rivet(p, x, 10, metal);
      p.line(5, 5, 7, 4, shade(metal, 0.75), 0.5);
      if (trim) { p.ellipse(8, 2.6, 1.3, 2, trim); p.line(8, 4, 8, 9.5, trim, 0.5); }
      break;
    }
    case 'body': {
      const leather = a === 'leather';
      // torso with rounded shoulders, a neck opening and a belt
      p.rect(4, 3, 8, 11, metal);
      p.ellipse(4, 5, 2.6, 2.4, leather ? metal : mL); p.ellipse(12, 5, 2.6, 2.4, leather ? mD : metal);
      p.rect(1.5, 5, 2.5, 5, shade(metal, -0.1)); p.rect(12, 5, 2.5, 5, mD); // arms
      p.ellipse(8, 2.8, 2, 1.4, null); // neckline
      if (leather) {
        p.rect(4, 11, 8, 1.2, shade(metal, -0.35)); p.rect(7.4, 11, 1.2, 1.2, '#c8a050'); // belt + buckle
        for (let y = 4; y < 11; y += 1.5) p.dot(8, y, shade(metal, 0.35)); // laces
        p.line(5, 4.5, 5, 10, shade(metal, 0.18), 0.5);
      } else {
        p.line(8, 4, 8, 13, shade(metal, -0.18), 0.5); // centre ridge
        p.rect(4.5, 4.5, 3, 4, mL); p.line(5, 5, 6.5, 5, shade(metal, 0.7), 0.5); // lit chest plate
        p.rect(4, 9.5, 8, 0.5, mD); p.rect(4, 11.5, 8, 0.5, mD); // lames
        for (const [x, y] of [[4.6, 9], [11, 9], [4.6, 11], [11, 11]] as const) rivet(p, x, y, metal);
        if (trim) { p.rect(1.5, 9, 2.5, 1, trim); p.rect(12, 9, 2.5, 1, trim); p.rect(4, 13, 8, 1, trim); p.ellipse(8, 7.5, 1.1, 1.1, trim); }
      }
      break;
    }
    case 'legs':
      p.rect(4, 2.5, 8, 3, metal); p.rect(4, 2.5, 8, 0.5, mL);
      p.rect(4, 5.5, 3.4, 9, metal); p.rect(8.6, 5.5, 3.4, 9, mD);
      p.rect(4, 5.5, 1, 9, mL);
      p.ellipse(5.7, 9, 1.5, 1.1, mL); p.ellipse(10.3, 9, 1.5, 1.1, metal); // knee plates
      p.rect(4, 13.5, 3.4, 1, shade(metal, -0.3)); p.rect(8.6, 13.5, 3.4, 1, shade(metal, -0.3));
      if (trim) p.rect(4, 5, 8, 0.8, trim); else p.rect(4, 5, 8, 0.5, mD);
      break;
    case 'cape':
      for (let y = 2; y < 15; y++) {
        const half = 3 + (y - 2) * 0.33;
        p.rect(8 - half, y, half * 2, 1, metal);
      }
      for (const [x, d] of [[5.5, -0.18], [8, 0.15], [10.5, -0.22]] as const) p.line(x, 4, x + (x - 8) * 0.4, 14.5, shade(metal, d), 1);
      p.rect(4.5, 2, 7, 1.2, shade(metal, -0.3)); // collar
      p.ellipse(8, 2.6, 1, 1, '#e8c060'); // clasp
      if (trim) { p.rect(3.5, 14, 9, 1, trim); p.ellipse(8, 8, 1.5, 1.5, trim); }
      break;
    case 'boots':
      for (const [ox, c] of [[1, metal], [8.5, mD]] as const) {
        p.rect(ox + 1, 5, 3.5, 7, c); // shaft
        p.ellipse(ox + 3.5, 12.5, 3.4, 1.8, c); // foot
        p.rect(ox + 0.5, 4.5, 4.5, 1.4, shade(c, 0.22)); // cuff
        p.rect(ox, 13.6, 6.8, 0.9, '#3a2a1e'); // sole
        p.dot(ox + 2.5, 8, shade(c, 0.4)); p.dot(ox + 2.5, 10, shade(c, 0.4)); // laces
      }
      break;
    case 'gloves':
      for (const [ox, c] of [[0.5, metal], [8, mD]] as const) {
        p.rect(ox + 1.5, 6, 5, 5.5, c);
        for (const fx of [1.5, 2.8, 4.1, 5.4]) p.rect(ox + fx, 3, 1.1, 3.5, c);
        p.ellipse(ox + 1, 8.5, 1, 2, c); // thumb
        p.rect(ox + 1.2, 11.5, 5.6, 2.5, shade(c, 0.18)); // cuff
        p.line(ox + 1.5, 12.5, ox + 6.5, 12.5, shade(c, -0.3), 0.5);
      }
      break;
    case 'hammer':
      handle(p, 4, 14.5, 9.5, 6);
      p.rect(6.5, 2, 7.5, 4.2, '#8a8c94');
      p.rect(6.5, 2, 7.5, 1, '#d0d2d8'); p.rect(13, 2, 1, 4.2, '#5a5c64'); p.rect(6.5, 2, 1, 4.2, '#a8aab0');
      rivet(p, 9.5, 4, '#8a8c94');
      break;
    case 'knife':
      grip(p, 3, 13, 6.5, 9.5);
      blade(p, 7, 9, 14, 2, 2.2, '#c8ccd4');
      p.line(6.5, 8.5, 8, 10, '#8a6a3a', 0.8);
      break;
    case 'needle':
      p.line(3, 13, 12.5, 3, '#d8dce4', 0.8);
      p.dot(12.5, 2.5, '#ffffff');
      p.ellipse(11.6, 4, 0.5, 0.5, null); // eye
      // a loop of red thread
      for (let t = 0; t <= 1; t += 0.02) {
        const x = 12 + Math.sin(t * Math.PI * 1.6) * 2.4, y = 4 + t * 9;
        p.dot(x, y, '#c8503a');
      }
      break;
    case 'bar': // a cast ingot: bright bevelled top, darker sides, a glint
      p.tri(1, 12, 4, 7, 4, 12, shade(metal, -0.25));
      p.tri(15, 12, 12, 7, 12, 12, shade(metal, -0.38));
      p.rect(4, 7, 8, 5, shade(metal, 0.3));
      p.rect(4, 7, 8, 1, shade(metal, 0.62));
      p.rect(1, 12, 14, 2, shade(metal, -0.12));
      p.rect(1, 13.5, 14, 0.5, shade(metal, -0.35));
      p.line(5, 9, 10, 9, shade(metal, 0.5), 0.5);
      p.dot(5.5, 7.5, '#fffbe8'); p.dot(6, 7.5, '#fffbe8');
      break;
    case 'tips':
      for (const [x, y] of [[3, 10], [8.5, 6], [11.5, 11], [6.5, 13.5]] as const) {
        p.tri(x, y + 2, x + 2, y - 2.5, x + 4, y + 2, metal);
        p.tri(x, y + 2, x + 2, y - 2.5, x + 2, y + 2, mL);
        p.dot(x + 2, y - 1.5, shade(metal, 0.7));
      }
      break;
    case 'shaft':
      for (const dy of [0, 3, 6]) { p.line(2, 8 + dy, 13, 2 + dy, '#c8a070', 1); p.line(2, 7.6 + dy, 13, 1.6 + dy, '#e8c898', 0.5); }
      break;
    case 'arrow':
      for (const dy of [0, 4.5]) {
        p.line(2, 9 + dy, 11.5, 3.5 + dy, '#b08050', 0.9);
        // fletching
        p.tri(1, 8 + dy, 3.5, 7.5 + dy, 2.5, 10.5 + dy, '#f4f0e0');
        p.tri(1.5, 10 + dy, 3.5, 8.5 + dy, 4, 10.5 + dy, '#e05a4a');
        if (a !== 'headless') { p.tri(10.5, 3 + dy, 14.5, 1.5 + dy, 12.5, 5.5 + dy, metal); p.dot(13.5, 2 + dy, shade(metal, 0.6)); }
      }
      break;
    case 'bolt':
      for (const dy of [0, 4.5]) {
        p.line(3, 10 + dy, 10.5, 5 + dy, '#9a6a42', 1.2);
        p.tri(2, 9 + dy, 4.5, 8 + dy, 3.5, 11 + dy, '#e8e0c8');
        p.tri(10, 4 + dy, 14, 3 + dy, 11.5, 7 + dy, metal);
      }
      break;
    case 'crossbow':
      handle(p, 2, 14, 12.5, 3.5, 2.1);
      p.line(4, 4, 7.5, 6.4, metal, 1.2); p.line(7.5, 6.4, 10, 10.5, metal, 1.2);
      p.line(4, 4, 10, 10.5, '#f0ecdc', 0.5);
      p.line(6, 10, 11, 5, '#c8ccd4', 0.7);
      p.rect(3, 12, 2, 2, '#5a3a1e');
      break;
    case 'longbow': {
      const wood = a === 'oak' ? '#805438' : a === 'willow' ? '#969056' : WOOD;
      for (let y = 0.8; y <= 15; y += 0.25) {
        const t = (y - 7.9) / 7.1, x = 3 + 4.5 * (1 - t * t);
        p.dot(x, y, shade(wood, -0.25)); p.dot(x + 0.5, y, wood);
      }
      p.line(3, 1, 3, 14.8, '#f4f0e0', 0.5);
      p.line(7, 6.5, 7, 9.2, '#5a3a1e', 1.6);
      break;
    }
    case 'bow': {
      const bowDark = a === 'oak' ? '#4a3022' : a === 'willow' ? '#6a6a38' : WOOD_D;
      const bowMid = a === 'oak' ? '#805438' : a === 'willow' ? '#969056' : WOOD;
      const bowLight = a === 'oak' ? '#b8845a' : a === 'willow' ? '#c2b878' : WOOD_L;
      for (let y = 1; y <= 14.5; y += 0.25) {
        const t = (y - 7.75) / 6.75;
        const x = 3.6 + 6 * (1 - t * t);
        p.dot(x, y, bowDark); p.dot(x + 0.5, y, bowMid); p.dot(x + 1, y, bowLight);
      }
      p.line(4, 1.2, 4, 14.4, '#f4f0e0', 0.5);
      p.rect(8.6, 6.5, 2.2, 2.6, '#5a3a1e'); p.line(8.6, 7.2, 10.8, 7.2, '#8a5a32', 0.5); p.line(8.6, 8.4, 10.8, 8.4, '#8a5a32', 0.5);
      p.ellipse(4.2, 1.4, 0.8, 0.8, bowLight); p.ellipse(4.2, 14.3, 0.8, 0.8, bowLight);
      break;
    }
    case 'staff':
      handle(p, 3, 14.5, 11, 4.5, 1.5, '#8a6a48');
      p.ellipse(4.5, 12.5, 1.2, 0.8, '#7ab04a'); // a sprig of leaves
      p.ellipse(12, 3.2, 3.6, 3.6, '#7ac0e8' + '40'); // glow
      p.ellipse(12, 3.2, 2.3, 2.3, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : nx + ny < 0 ? '#bfe6ff' : '#5aa8e0'));
      p.line(9.8, 5.5, 10.6, 3, '#6a4c30', 0.6); p.line(13.8, 5.6, 12.6, 4.6, '#6a4c30', 0.6); // claw holding the orb
      break;
    case 'glyph': {
      const ink = a === 'tide' ? '#4aa0f0' : a === 'stone' ? '#c89a5a' : a === 'ember' ? '#f07a3a' : '#7ae0c8';
      p.ellipse(8, 8.5, 6, 6, (_x, _y, nx, ny, fx, fy) => {
        if ((Math.floor(fx * 2) * 7 + Math.floor(fy * 2) * 3) % 11 === 0) return '#9a988e';
        return nx + ny < -0.5 ? '#c4c0b2' : nx + ny > 0.6 ? '#7a786e' : '#a8a498';
      });
      const glow = shade(ink, 0.5);
      if (a === 'tide') {
        for (let x = 4; x <= 12; x += 0.25) p.dot(x, 7.5 + Math.sin(x * 1.3) * 1.2, ink);
        for (let x = 5; x <= 11; x += 0.25) p.dot(x, 10.5 + Math.sin(x * 1.3 + 1) * 0.8, ink);
      } else if (a === 'stone') { // a crack splitting into two
        p.line(8, 3.5, 7.4, 8, ink, 0.7); p.line(7.4, 8, 4.8, 12, ink, 0.6); p.line(7.4, 8, 10.6, 12.5, ink, 0.6); p.line(9.3, 10.5, 11.5, 9.5, ink, 0.5);
      } else if (a === 'ember') { // a curl of flame
        for (let t = 0; t <= 1; t += 0.02) { const r = 4 * (1 - t), ang = t * Math.PI * 3; p.dot(8 + Math.cos(ang) * r, 9 + Math.sin(ang) * r * 0.9, ink); }
        p.ellipse(8, 9, 0.9, 0.9, '#ffd080');
      } else {
        p.line(4, 6, 10.5, 6, ink, 0.6); p.line(5, 8.8, 12, 8.8, ink, 0.6); p.line(4, 11.5, 9.5, 11.5, ink, 0.6);
        p.ellipse(11.5, 5.5, 0.9, 0.9, ink); p.ellipse(12.5, 11, 0.8, 0.8, ink);
      }
      p.dot(5, 4.5, glow); p.dot(11, 13, glow);
      break;
    }
    case 'wax': { // a cake of wax: pale tallow or golden beeswax with a honeycomb stamp
      const c = a === 'bees' ? '#e8b040' : '#ece2c4';
      p.rect(3, 6, 10, 7, c); p.rect(3, 6, 10, 1.4, shade(c, 0.35)); p.rect(11.5, 6, 1.5, 7, shade(c, -0.2)); p.rect(3, 12, 10, 1, shade(c, -0.3));
      if (a === 'bees') for (const [x, y] of [[6, 9], [8, 10], [10, 9], [8, 8]] as const) p.ellipse(x, y, 0.9, 0.8, shade(c, -0.18));
      else { p.line(5, 9, 9, 9, shade(c, -0.12), 0.5); p.dot(10, 10.5, shade(c, -0.15)); }
      break;
    }
    case 'wick': { // a coil of wick, white or brine-grey with salt crystals
      const c = a === 'salted' ? '#b8c4c8' : '#f0ead8';
      for (let t = 0; t <= 1; t += 0.008) { const r = 1 + t * 4.6, ang = t * Math.PI * 6; p.dot(8 + Math.cos(ang) * r, 8.5 + Math.sin(ang) * r * 0.8, t > 0.5 ? c : shade(c, -0.15)); }
      p.line(12.5, 8.5, 15, 4, c, 0.6);
      if (a === 'salted') for (const [x, y] of [[5, 6], [10.5, 11], [7, 12], [11, 6]] as const) p.dot(x, y, '#ffffff');
      break;
    }
    case 'candle': {
      const cols: Record<string, string> = { red: '#c8463a', white: '#f2ecdc', green: '#5aa87a', sputter: '#a89a7a', lumpy: '#b89a7a', hesper: '#f2ecdc', gold: '#f2ecdc' };
      const c = cols[a] ?? '#f2ecdc';
      const flame: Record<string, string> = { red: '#ff7040', white: '#fff4c8', green: '#7af0b0', sputter: '#c8a060', gold: '#ffd040' };
      if (a === 'gold') p.ellipse(8, 3.5, 4.5, 4.5, '#ffd04050');
      if (a === 'lumpy') p.ellipse(8, 10.5, 3.6, 4, (_x, _y, nx, ny) => (Math.sin(nx * 7 + ny * 4) > 0.4 ? shade(c, -0.15) : c));
      else {
        p.rect(5.5, 5.5, 5, 9, c); p.rect(5.5, 5.5, 1.4, 9, shade(c, 0.3)); p.rect(9.4, 5.5, 1.1, 9, shade(c, -0.2));
        p.ellipse(8, 5.6, 2.5, 0.8, shade(c, 0.2));
        if (a === 'hesper' || a === 'gold') { p.rect(5.5, 8, 5, 1.2, '#c8463a'); p.rect(7.2, 9.6, 1.6, 4.9, '#5aa87a'); }
        p.line(9.5, 6, 9.8, 8.5, shade(c, 0.15), 0.6); // a drip
      }
      p.rect(4, 14, 8, 1.2, '#8a6a48');
      p.line(8, 5.5, 8, 4, '#3a2a20', 0.4);
      if (flame[a]) { p.ellipse(8, 2.7, 1, 1.6, flame[a]); p.dot(8, 3.2, '#ffffff'); }
      if (a === 'sputter') for (const [x, y] of [[5.5, 2], [10.5, 1.5], [10, 3.5]] as const) p.dot(x, y, '#e8c080');
      break;
    }
    case 'mould': // a dented tin candle mould
      p.rect(5, 3, 6, 11, '#a8acb4'); p.rect(5, 3, 1.5, 11, '#d0d4dc'); p.rect(9.8, 3, 1.2, 11, '#7a7e86');
      p.ellipse(8, 3, 3, 1, '#5a5e66'); p.rect(4, 13.5, 8, 1.2, '#8a8e96');
      p.line(6.8, 9, 8, 7.4, '#5a5e66', 0.5); p.line(8, 7.4, 9.2, 9, '#5a5e66', 0.5); p.line(7.3, 8.3, 8.7, 8.3, '#5a5e66', 0.4);
      p.dot(9.5, 11, '#8a8e96');
      break;
    case 'frog': // Wil, a frog in a tiny scarf
      p.ellipse(8, 10.5, 5.5, 4, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#9ad868' : ny > 0.5 ? '#4a8a3a' : '#6ab84a'));
      p.ellipse(8, 12, 3.4, 2, '#d8e8a0');
      for (const x of [5, 11]) { p.ellipse(x, 6.5, 1.8, 1.8, '#6ab84a'); p.ellipse(x, 6.4, 1.1, 1.1, '#fcf8ee'); p.ellipse(x + 0.2, 6.5, 0.6, 0.7, '#2a2420'); }
      p.line(6, 10, 10, 10, '#3a6a2a', 0.5);
      p.rect(4.5, 12.6, 7, 1.3, '#c8463a'); p.rect(9.5, 13, 1.3, 2.5, '#c8463a');
      break;
    case 'pouch':
      p.ellipse(8, 10.5, 4.8, 4.2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#b08a62' : ny > 0.5 ? '#6a4a30' : '#8e6a48'));
      p.rect(6, 5, 4, 2.4, '#7a5838'); p.line(5.5, 6.8, 10.5, 6.8, '#c8a060', 0.7);
      p.line(5, 10, 7, 13, '#6a4a30', 0.4); p.dot(10, 9, '#a88a62');
      break;
    case 'token': // a disc of green glass stamped with a hand
      p.ellipse(8, 8.5, 5.5, 5.5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#b8f0c8' : nx + ny > 0.6 ? '#2a7a4a' : '#4ab870'));
      p.ellipse(8, 9.5, 1.8, 1.6, '#2a7a4a');
      for (const x of [6.4, 7.4, 8.6, 9.6]) p.line(x, 8.4, x + (x - 8) * 0.15, 5.6, '#2a7a4a', 0.5);
      p.dot(5.5, 5.5, '#ffffff');
      break;
    case 'linen': // a folded length of linen
      for (const [y, c] of [[4, '#f4eedc'], [7.5, '#ece4cc'], [11, '#e2d8bc']] as const) { p.rect(3, y, 10, 3, c); p.rect(3, y, 10, 0.6, '#fffaf0'); }
      p.line(3, 14, 13, 14, '#b8ac90', 0.5);
      break;
    case 'bandage': { // a rolled bandage; comfrey ones have a green leaf tucked in
      p.ellipse(7, 9, 4.6, 4.6, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ffffff' : nx + ny > 0.6 ? '#d8d0bc' : '#f0eadc'));
      for (let t = 0; t <= 1; t += 0.02) { const r = 0.6 + t * 3.4, ang = t * Math.PI * 5; p.dot(7 + Math.cos(ang) * r, 9 + Math.sin(ang) * r, '#d0c8b0'); }
      p.tri(10, 11, 15, 13, 11, 14, '#f0eadc');
      if (a === 'comfrey') p.ellipse(11.5, 5, 2.6, 1.3, (_x, _y, nx) => (Math.abs(nx) < 0.15 ? '#c8f098' : '#5cbc52'));
      break;
    }
    case 'ribbon': // a red ribbon tied in a bow
      p.tri(8, 7, 2.5, 4, 2.5, 10, '#d84a3a'); p.tri(8, 7, 13.5, 4, 13.5, 10, '#c03a2e');
      p.line(7.5, 8, 5, 14, '#d84a3a', 1.1); p.line(8.5, 8, 11, 14, '#c03a2e', 1.1);
      p.ellipse(8, 7, 1.3, 1.3, '#a83026'); p.dot(4, 5.5, '#f88a7a');
      break;
    case 'letter': { // a folded letter: a wax seal, or (the Give rhyme) a sprig of wheat
      p.rect(2, 4, 12, 9, '#f2e8cc'); p.rect(2, 4, 12, 1, '#fbf4e0'); p.rect(13, 4, 1, 9, '#d8c8a0');
      p.line(2.5, 4.5, 8, 9, '#d8c8a0', 0.5); p.line(13.5, 4.5, 8, 9, '#d8c8a0', 0.5);
      for (const y of [10.5, 12]) p.line(4, y, 11, y, '#a8987a', 0.4);
      if (a === 'rhyme') { p.line(8, 6, 8, 12, '#c89a3a', 0.6); for (const y of [6.5, 8, 9.5]) { p.ellipse(7.2, y, 0.8, 0.5, '#e8b848'); p.ellipse(8.8, y, 0.8, 0.5, '#e8b848'); } }
      else { p.ellipse(8, 9, 1.6, 1.6, '#c8402c'); p.dot(7.6, 8.5, '#e87060'); }
      break;
    }
    case 'parcel': // an oilcloth parcel, tied, with a burning candle-stub seal
      p.rect(2.5, 6, 11, 8, '#8a7a5a'); p.rect(2.5, 6, 11, 1.2, '#a8987a'); p.rect(12.4, 6, 1.1, 8, '#6a5a40');
      p.rect(7.4, 6, 1.2, 8, '#c8a060'); p.rect(2.5, 9.4, 11, 1.2, '#c8a060');
      p.rect(7, 3.5, 2, 2.6, '#f2ecdc'); p.ellipse(8, 2.4, 0.8, 1.2, '#ffb040'); p.ellipse(8, 9.9, 1.4, 1.2, '#c8402c');
      break;
    case 'chip': // the humming chip: a shard of pale glass with rings of sound around it
      for (const r of [5.5, 6.8]) for (let t = -0.9; t <= 0.9; t += 0.05) { p.dot(8 + Math.cos(t) * r, 8.5 + Math.sin(t) * r, '#bfe6ff'); p.dot(8 - Math.cos(t) * r, 8.5 + Math.sin(t) * r, '#bfe6ff'); }
      p.tri(6, 13, 10.5, 12, 8.5, 3.5, (_x, _y) => (_x < 8 ? '#e8f8ff' : '#9ad0e8'));
      p.dot(7.5, 7, '#ffffff');
      break;
    case 'sliver': // a thin sliver of the same glass
      p.tri(5, 14, 7.5, 13.5, 11, 2.5, (_x) => (_x < 7.8 ? '#e8f8ff' : '#9ad0e8'));
      p.dot(8.5, 7, '#ffffff'); p.dot(12, 5, '#bfe6ff'); p.dot(3.5, 10, '#bfe6ff');
      break;
    case 'hide':
    case 'leather': {
      const cow = a === 'cow';
      const base = kind === 'hide' ? (cow ? '#f0ece4' : '#e2d6be') : '#a87048', spot = kind === 'hide' ? (cow ? '#5a3a26' : '#c8b89a') : '#8a5636';
      const hi = shade(base, 0.25);
      p.ellipse(8, 8, 5.8, 5.4, (_x, _y, nx, ny, fx, fy) => (nx + ny < -0.7 ? hi : Math.sin(fx * 2.1) * Math.cos(fy * 1.7) > 0.75 ? spot : base));
      for (const [x, y] of [[2.6, 3.4], [13.4, 3.4], [2.6, 12.6], [13.4, 12.6]] as const) p.ellipse(x, y, 1.6, 1.4, base); // legs of the pelt
      p.ellipse(8, 2.2, 1.6, 1.2, base);
      if (kind === 'leather') { p.line(4.5, 6, 11, 6, '#d8a876', 0.5); p.line(4.5, 10.5, 11.5, 10.5, '#7a4a2a', 0.5); for (let x = 4; x <= 12; x += 1.5) p.dot(x, 13.5, '#e8c890'); }
      break;
    }
    case 'tab':
      if (a === 'bag') {
        p.ellipse(8, 10, 5.6, 4.8, (_x, _y, nx, ny, fx, fy) => ((Math.floor(fx * 2) + Math.floor(fy * 2)) % 4 === 0 ? '#9a6a3e' : nx + ny < -0.5 ? '#c08c58' : '#a8784a'));
        p.rect(5.5, 3.5, 5, 2.5, '#8a5a32'); p.ellipse(8, 3.5, 2.5, 1, '#9a6a3e');
        p.line(4.5, 6, 11.5, 6, '#e8c060', 0.8); // drawstring
        p.ellipse(11.5, 6.5, 0.8, 0.8, '#e8c060');
        p.line(6, 9, 6, 13, '#c89a68', 0.5); // stitched patch
      } else if (a === 'skills') {
        for (const [x, h, c] of [[2, 5, '#5aa84c'], [6.2, 8, '#e8b030'], [10.4, 11, '#d05050']] as const) {
          p.rect(x, 14 - h, 3.4, h, c); p.rect(x, 14 - h, 1, h, shade(c, 0.35)); p.rect(x, 14 - h, 3.4, 0.5, shade(c, 0.5));
        }
        p.rect(1, 14, 14, 1, '#8a6a48');
      } else if (a === 'quests') {
        p.rect(4, 3, 8, 10, '#f0e4bc');
        p.ellipse(4, 3, 1.4, 1.4, '#c8b07c'); p.rect(3, 1.8, 10, 2, '#d8c490'); p.ellipse(13, 2.8, 1, 1, '#b89a68');
        p.rect(3, 12.4, 10, 2, '#d8c490'); p.ellipse(3, 13.4, 1, 1, '#b89a68'); p.ellipse(13, 13.4, 1, 1, '#b89a68');
        for (let y = 5; y < 11.5; y += 1.5) p.line(5.5, y, y > 9 ? 9 : 10.5, y, '#8a7a5a', 0.5);
        p.ellipse(10.5, 10.5, 1.2, 1.2, '#c8402c'); // wax seal
      } else if (a === 'compendium') {
        p.tri(1.5, 4, 7.5, 5, 7.5, 14, '#e8d8ae');
        p.tri(14.5, 4, 8.5, 5, 8.5, 14, '#f5e9c9');
        p.line(7.5, 5, 7.5, 14, '#7a5634', 0.9); p.line(8.5, 5, 8.5, 14, '#7a5634', 0.9);
        p.line(2.5, 5.5, 6, 6, '#a78a5e', 0.5); p.line(2.5, 8, 6, 8.5, '#a78a5e', 0.5);
        p.line(10, 6, 13.5, 5.5, '#a78a5e', 0.5); p.line(10, 8.5, 13.5, 8, '#a78a5e', 0.5);
        p.line(1.5, 4, 1.5, 13, '#c8a060', 0.8); p.line(14.5, 4, 14.5, 13, '#c8a060', 0.8);
      } else if (a === 'settings') {
        p.ellipse(8, 8, 5.4, 5.4, (_x, _y, nx, ny) => (nx + ny < -0.4 ? '#c8c8d0' : '#9a9aa4'));
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const x = 8 + Math.cos(ang) * 6, y = 8 + Math.sin(ang) * 6;
          p.ellipse(x, y, 1.5, 1.5, i < 4 ? '#9a9aa4' : '#b4b4bc');
        }
        p.ellipse(8, 8, 2, 2, null);
        p.ellipse(8, 8, 3, 3, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.66 ? '#7a7a84' : null));
      }
      break;
    case 'spell':
      if (a === 'gale_bolt') { // a gust curling into a spiral, with speed streaks behind it
        for (let t = 0; t < Math.PI * 3.2; t += 0.04) {
          const r = 0.6 + t * 0.62;
          const x = 9.5 + Math.cos(t) * r, y = 7.5 + Math.sin(t) * r * 0.82;
          p.ellipse(x, y, 0.75, 0.75, mix('#ffffff', '#7ab8e0', t / (Math.PI * 3.2)));
        }
        p.line(1, 11.5, 5.5, 11.5, '#b8dcf2', 0.7); p.line(2, 13.5, 7, 13.5, '#d8eefa', 0.6); p.line(1.5, 4, 4.5, 4, '#d8eefa', 0.5);
      } else if (a === 'tide_bolt') { // a curling wave with a foam crest
        p.ellipse(7.5, 8, 6, 6, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#9ad8fa' : nx + ny > 0.5 ? '#2a6ab0' : '#4a9ee0'));
        p.ellipse(9.6, 10.2, 3.6, 3.4, null); // carve the hollow so the crest curls over it
        p.rect(1, 12.4, 14, 2.8, '#3a8ad0'); p.rect(1, 12.4, 14, 0.8, '#7ac4f0'); // the sea it rises from
        for (let t = Math.PI * 1.05; t < Math.PI * 2.15; t += 0.12) p.ellipse(7.5 + Math.cos(t) * 5.6, 8 + Math.sin(t) * 5.6, 0.9, 0.9, '#f4fbff'); // foam along the crest
        p.ellipse(12.8, 8.6, 1, 1, '#f4fbff'); p.dot(11.5, 11, '#ffffff'); p.dot(3, 14, '#f4fbff');
      } else if (a === 'stone_bolt') { // a jagged chunk of rock flying, with grit trailing behind
        p.ellipse(9.5, 7.5, 4.6, 4, (_x, _y, nx, ny) => (Math.abs(nx * 3 + ny * 2) % 1.4 < 0.12 ? '#6a5a48' : nx + ny < -0.5 ? '#d8ccb0' : nx + ny > 0.6 ? '#7a6a54' : '#a8987a'));
        p.tri(5, 5, 7.5, 3, 6.5, 7.5, '#a8987a'); p.tri(13, 10, 14.6, 7, 11.5, 11, '#7a6a54');
        p.line(6.5, 5.5, 10, 7.5, '#6a5a48', 0.5); p.line(10, 7.5, 12.5, 6, '#6a5a48', 0.5);
        for (const [x, y, r] of [[3.4, 11, 1], [1.6, 13, 0.7], [5.2, 13.4, 0.8], [2.6, 8.6, 0.6]] as const) p.ellipse(x, y, r, r, '#b8a888');
      } else if (a === 'ember_bolt') { // a ball of flame with a flickering tail
        p.ellipse(9.5, 8.5, 4.4, 4.4, (_x, _y, nx, ny) => (Math.hypot(nx, ny) < 0.4 ? '#fff4c0' : nx + ny < -0.2 ? '#ffc04a' : '#f0782a'));
        p.tri(6, 6, 1.5, 3.5, 6.5, 10, '#f0782a'); p.tri(6, 9, 1, 11, 7, 12, '#e0582a'); p.tri(7, 5.5, 4, 1.5, 9, 4.5, '#ffa040');
        p.ellipse(10.5, 7.5, 1.3, 1.3, '#ffffff');
      } else if (a === 'home') { // Lantern's Return: a little lantern glowing over a cottage roof
        p.ellipse(8, 8, 7, 7, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.6 ? null : '#fff2c0'));
        p.tri(2.5, 11, 13.5, 11, 8, 6.5, '#c8604a'); p.rect(4, 11, 8, 4, '#e8d8b0'); p.rect(7, 12.3, 2, 2.7, '#8a5a3a');
        p.rect(7, 1.5, 2, 1, '#5a4434'); p.rect(6.2, 2.5, 3.6, 4, '#f4c040'); p.rect(7, 3.2, 2, 2.6, '#fff8d8');
        p.rect(6, 6.4, 4, 0.8, '#5a4434');
      } else { // any spell without its own picture: a softly glowing orb
        p.ellipse(8, 8, 5, 5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : Math.hypot(nx, ny) > 0.7 ? '#7a9ac0' : '#b8d0ea'));
      }
      break;
    default:
      p.rect(4, 4, 8, 8, '#ff00ff');
  }
  return finish(p);
}

/** Blessing pictures: most reuse the skill they boost; Clear Eye gets its own. */
function blessIcon(id: string): HiCanvas {
  const reuse: Record<string, string> = { thick_skin: 'skill:defence', burst_strength: 'skill:strength', rapid_recovery: 'skill:vitality', protect_item: 'tab:bag' };
  if (reuse[id]) return draw(reuse[id]);
  const p = new Px(16, 16, K);
  if (id === 'clear_eye') { // an open eye with rays above it
    p.ellipse(8, 9, 6.6, 3.6, (_x, _y, _nx, ny) => (ny < -0.3 ? '#ffffff' : '#ece6d8'));
    p.ellipse(8, 9, 2.8, 2.8, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#7ac0e8' : '#3a7ab0'));
    p.ellipse(8, 9, 1.2, 1.2, '#1e2a3a');
    p.dot(7, 8, '#ffffff');
    p.line(1.6, 9, 8, 5.2, '#6a4a32', 0.5); p.line(8, 5.2, 14.4, 9, '#6a4a32', 0.5); // upper lid
    for (const [x1, y1, x2, y2] of [[8, 1, 8, 3], [3.5, 2.4, 4.6, 4.2], [12.5, 2.4, 11.4, 4.2]] as const) p.line(x1, y1, x2, y2, '#f2c84a', 0.7);
  } else {
    p.ellipse(8, 8, 5, 5, '#f2c84a');
  }
  return finish(p);
}

// ───────────────────────────── skill icons ─────────────────────────────

/** A picture for each skill (several reuse the matching item icon). */
function skillIcon(s: string): HiCanvas {
  const reuse: Record<string, string> = {
    attack: 'sword:steel', mining: 'pickaxe:iron', fishing: 'fish:sardine:raw', woodcutting: 'axe:iron', foraging: 'herb:green',
  };
  if (reuse[s]) return draw(reuse[s]);
  const p = new Px(16, 16, K);
  switch (s) {
    case 'strength': { // clenched fist
      const sk = '#eebc94', hi = '#fbdcc0', lo = '#c8906a';
      p.rect(5, 12.5, 7, 3.5, '#c8503a'); p.rect(5, 12.5, 7, 1, '#e87a5a'); // sleeve
      p.ellipse(8.5, 8.5, 5.2, 4.4, (_x, _y, nx, ny) => (nx + ny < -0.5 ? hi : nx + ny > 0.7 ? lo : sk));
      for (const x of [6.5, 9, 11.5]) p.line(x, 4.6, x, 7.6, lo, 0.5); // knuckle creases
      for (const x of [5.3, 7.8, 10.3, 12.6]) p.dot(x, 5, hi);
      p.ellipse(4.2, 10, 2.4, 1.6, (_x, _y, _nx, ny) => (ny < -0.2 ? hi : sk)); // thumb
      p.line(3, 10.6, 6, 10.6, lo, 0.5);
      break;
    }
    case 'defence': { // kite shield with a cross
      const col = (x: number) => (x < 8 ? '#6a94dc' : '#4a74c4');
      p.ellipse(8, 6, 6, 4.5, (x) => col(x));
      p.tri(2, 6, 14, 6, 8, 15.5, (x) => col(x));
      p.rect(7.2, 2, 1.6, 11, '#eef2fa'); p.rect(3.5, 5.7, 9, 1.6, '#eef2fa');
      p.rect(8.3, 2, 0.5, 11, '#b8c4dc');
      p.line(3.5, 3.5, 6, 2.2, '#a8c4f0', 0.5);
      break;
    }
    case 'vitality': // heart
      p.ellipse(5.4, 6, 3.6, 3.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ff8a96' : '#e04a5a'));
      p.ellipse(10.6, 6, 3.6, 3.6, '#d43c4e');
      p.tri(1.9, 7, 14.1, 7, 8, 14.5, (x) => (x < 8 ? '#e04a5a' : '#c8344a'));
      p.ellipse(4.6, 4.8, 1.2, 0.8, '#ffd0d6'); p.dot(6.5, 4, '#ffffff');
      break;
    case 'ranged': // bow and arrow
      for (let y = 1; y <= 14.5; y += 0.25) {
        const t = (y - 7.75) / 6.75, x = 3.4 + 5 * (1 - t * t);
        p.dot(x, y, WOOD_D); p.dot(x + 0.5, y, WOOD); p.dot(x + 1, y, WOOD_L);
      }
      p.line(4, 1.2, 4, 14.4, '#f4f0e0', 0.5);
      p.line(2, 8, 13, 8, '#c8a878', 0.8);
      p.tri(12, 6.3, 12, 9.7, 15.5, 8, '#c8d0d8'); p.tri(12, 6.3, 12, 8, 15.5, 8, '#eef2f6');
      p.tri(0.8, 6.6, 3, 8, 0.8, 9.4, '#e05a4a');
      break;
    case 'magic': // staff with a glowing orb
      handle(p, 3, 14.5, 9.5, 7, 1.5, '#8a5e3c');
      p.ellipse(11.5, 4.5, 4.4, 4.4, '#6aa8ec40');
      p.ellipse(11.5, 4.5, 3.3, 3.3, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#ffffff' : nx + ny < 0 ? '#bfe0ff' : '#5a98e0'));
      for (const [x, y] of [[14.5, 1], [8, 1.5], [15, 7]] as const) { p.dot(x, y, '#ffffff'); p.dot(x - 0.5, y, '#c8e4ff'); p.dot(x + 0.5, y, '#c8e4ff'); }
      break;
    case 'devotion': // radiant star
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 4.5 : 7.4;
        const w = i % 2 ? 0.9 : 1.6;
        const x = 8 + Math.cos(ang) * r, y = 8 + Math.sin(ang) * r;
        const pa = ang + Math.PI / 2;
        p.tri(8 + Math.cos(pa) * w, 8 + Math.sin(pa) * w, 8 - Math.cos(pa) * w, 8 - Math.sin(pa) * w, x, y, i % 2 ? '#f6dc8a' : '#f2c84a');
      }
      p.ellipse(8, 8, 2.8, 2.8, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#ffffff' : '#fff2c0'));
      break;
    case 'hunting': // paw print
      p.ellipse(8, 10.8, 3.8, 3.1, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#a87850' : '#8a5e3c'));
      for (const [x, y] of [[3.5, 7], [6.4, 3.9], [9.6, 3.9], [12.5, 7]] as const) p.ellipse(x, y, 1.7, 2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#a87850' : '#8a5e3c'));
      break;
    case 'smithing': // anvil and hammer
      p.rect(3, 7, 10, 3, '#6a6a74'); p.tri(0, 7, 3, 7, 3, 9.5, '#6a6a74'); p.rect(3, 7, 10, 1, '#a8a8b2'); p.dot(0.5, 7, '#a8a8b2');
      p.rect(6, 10, 4, 3, '#55555e'); p.rect(4, 13, 8, 2, '#6a6a74'); p.rect(4, 13, 8, 0.5, '#8a8a94');
      handle(p, 9, 1, 13.5, 5.5, 1, '#8a5e3c');
      p.rect(6.5, 0.6, 3.5, 2.2, '#9a9ca4'); p.rect(6.5, 0.6, 3.5, 0.5, '#d0d2d8');
      for (const [x, y] of [[12, 6], [13.5, 4.5], [11, 4]] as const) p.dot(x, y, '#ffc040'); // sparks
      break;
    case 'cooking': // stew pot with steam
      p.ellipse(8, 10.5, 5.6, 4.2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#8a8a94' : nx > 0.4 ? '#3e3e46' : '#5a5a64'));
      p.rect(1.8, 7, 12.4, 1.2, '#9a9aa4'); p.rect(0.8, 8, 2, 2, '#4a4a52'); p.rect(13.2, 8, 2, 2, '#4a4a52');
      p.ellipse(8, 7.4, 5, 0.9, '#e8904a'); p.dot(6, 7.2, '#f8c070'); p.dot(9.5, 7.4, '#b8602a');
      for (const x of [5, 8, 11]) for (let y = 1; y <= 5.5; y += 0.25) p.dot(x + Math.sin(y * 1.8 + x) * 0.8, y, '#eef0f6');
      break;
    case 'fletching': // arrow
      p.line(3, 13, 12, 4, '#b08050', 0.9);
      p.tri(10.5, 2, 14.5, 1.5, 14, 5.5, '#c8d0d8'); p.tri(10.5, 2, 14.5, 1.5, 12, 3.8, '#eef2f6');
      p.tri(0.8, 11.5, 3.6, 11.4, 2.6, 14.8, '#f4f0e0');
      p.tri(1.2, 13.4, 3.4, 12.6, 4.4, 15.2, '#e05a4a');
      break;
    case 'crafting': // spool of thread and needle
      p.rect(3.5, 2.6, 9, 1.4, '#a8784a'); p.rect(3.5, 12.6, 9, 1.4, '#a8784a');
      p.rect(4.6, 4, 6.8, 8.6, '#c8503a');
      for (let y = 4.5; y < 12.5; y += 1) p.line(4.6, y, 11.4, y + 0.5, y % 2 < 1 ? '#e87a5a' : '#b03e2c', 0.5);
      p.rect(4.6, 4, 1, 8.6, '#e8907a');
      p.line(12.5, 1.5, 15, 14.5, '#d8dce4', 0.6); p.dot(12.6, 2, '#ffffff');
      break;
    case 'alchemy': // potion flask
      p.rect(6.8, 0.8, 2.4, 1.8, '#a8784a');
      p.rect(7, 2.6, 2, 3, '#d8eef0');
      p.ellipse(8, 10.5, 5, 4.6, (_x, y, nx, ny) => (y >= 9 ? (nx + ny < -0.2 ? '#8ae08a' : '#4ab05a') : '#e2f2f4'));
      p.ellipse(8, 9, 4.6, 0.6, '#a8f0a0');
      p.line(5, 8, 5.5, 6.5, '#ffffff', 0.5); p.dot(9, 12, '#d8ffd0'); p.dot(10.5, 11, '#d8ffd0');
      break;
    case 'inscription': // glyph stone
      p.ellipse(8, 8.5, 6, 6.6, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#c4c0b2' : nx + ny > 0.6 ? '#7a786e' : '#a8a498'));
      p.line(6, 4, 6, 12.5, '#9a6aec', 0.8); p.line(6, 8.2, 10.5, 4.8, '#9a6aec', 0.8); p.line(6, 8.2, 10.5, 12.2, '#9a6aec', 0.8);
      p.dot(10.5, 4.5, '#e0c8ff'); p.dot(10.5, 12, '#e0c8ff');
      break;
    case 'agility': // winged boot
      p.rect(6, 3, 4, 8, '#8a5e3c'); p.ellipse(10, 11.5, 4.4, 2, '#8a5e3c'); p.rect(5.5, 13, 9.5, 1, '#4a3424');
      p.rect(5.5, 2.5, 5, 1.4, '#b08458');
      for (const [y, c] of [[4.5, '#ffffff'], [6.5, '#f0ecdc'], [8.5, '#dcd6c4']] as const) p.tri(0.5, y - 1, 6, y, 6, y + 2, c);
      break;
    case 'thieving': // domino mask
      p.ellipse(8, 8, 7, 3.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#5a5260' : '#3a3440'));
      p.ellipse(5, 8, 1.7, 1.1, null); p.ellipse(11, 8, 1.7, 1.1, null);
      p.line(0, 7, 1.5, 7.5, '#3a3440', 0.6); p.line(14.5, 7.5, 16, 7, '#3a3440', 0.6);
      break;
    case 'slaying': // skull
      p.ellipse(8, 7, 5.6, 5.2, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : '#f0ead8'));
      p.rect(5, 10, 6, 4, '#e2dcc8');
      p.ellipse(5.8, 7.5, 1.4, 1.6, '#3a3026'); p.ellipse(10.2, 7.5, 1.4, 1.6, '#3a3026');
      p.tri(7.4, 11, 8.6, 11, 8, 9.6, '#3a3026');
      for (const x of [6, 7.5, 9, 10.5]) p.line(x, 12.5, x, 14, '#8a8274', 0.5);
      break;
    case 'farming': // sprout in soil
      p.ellipse(8, 13.6, 6.2, 2.4, (_x, _y, nx, ny) => (nx + ny < -0.4 ? '#a87850' : '#7a5236'));
      p.line(8, 12.5, 8, 6, '#4a8a3a', 0.8);
      p.ellipse(5, 6, 3, 1.7, (_x, _y, nx, ny) => (Math.abs(ny) < 0.15 ? '#b8f088' : nx + ny < 0 ? '#8ad868' : '#5cb04a'));
      p.ellipse(11, 4.5, 3, 1.7, (_x, _y, nx, ny) => (Math.abs(ny) < 0.15 ? '#c8f898' : nx + ny < 0 ? '#9ae070' : '#6cbc52'));
      break;
    default:
      p.rect(4, 4, 8, 8, '#ff00ff');
  }
  return finish(p);
}

// ───────────────────────────── empty equipment slots ─────────────────────────────

/** Faded silhouette of what goes in an equipment slot (shown while the slot is empty). */
function slotIcon(slot: string): HiCanvas {
  const reuse: Record<string, string> = {
    head: 'helm:iron', cape: 'cape:iron', weapon: 'sword:iron', body: 'body:iron', shield: 'shield:iron', legs: 'legs:iron', feet: 'boots:iron',
    hands: 'gloves:iron', ammo: 'arrow:iron',
  };
  let src: HTMLCanvasElement;
  if (reuse[slot]) src = draw(reuse[slot]);
  else {
    const p = new Px(16, 16, K);
    const c = '#888888';
    if (slot === 'neck') {
      p.ellipse(8, 6, 5, 5, c); p.ellipse(8, 6, 4, 4, null);
      p.ellipse(8, 12, 2.4, 2.8, c);
    } else if (slot === 'ring') {
      p.ellipse(8, 9.5, 5, 5, c); p.ellipse(8, 9.5, 3.6, 3.6, null);
      p.ellipse(8, 4, 2.2, 1.8, c);
    }
    src = p.done();
  }
  const out: HiCanvas = document.createElement('canvas');
  out.width = out.height = 16 * K;
  out.k = K;
  const ctx = out.getContext('2d')!;
  // tint to one parchment-brown tone but let a little of the shading show, so it reads as a shape
  ctx.filter = 'grayscale(1)';
  ctx.drawImage(src, 0, 0);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = '#9a8460';
  ctx.fillRect(0, 0, out.width, out.height);
  return out;
}

// ───────────────────────────── map badges ─────────────────────────────

/** Round 22x22 badge for a map landmark: a coloured ring by category around a small picture. */
function mapIcon(kind: string): HiCanvas {
  const pic: Record<string, string> = {
    bank: 'coins', cooking: 'skill:cooking', shrine: 'skill:devotion', fishing: 'skill:fishing', dock: 'skill:fishing',
    mining: 'skill:mining', woodcutting: 'skill:woodcutting', chickens: 'feather', combat: 'skill:attack',
    agility: 'skill:agility', forage: 'skill:foraging',
    smithing: 'skill:smithing', crafting: 'skill:crafting', goats: 'hide', archery: 'skill:ranged', shop: 'tab:bag',
    general: 'tab:bag', arms: 'sword:iron', woodshop: 'axe:iron', ore: 'ore:iron', fishmonger: 'fish:herring:raw', gems: 'gem:sapphire', silk: 'silk', spice: 'spice',
    bakery: 'bread', chandler: 'candle:white', farm: 'egg', tavern: 'ale', glyphs: 'glyph:gale', herbs: 'herb:green', pottery: 'pot', maps: 'letter',
  };
  const SHOP = '#d8a040'; // shops wear a gold ring, services (bank, inn range, altar) blue
  const ring: Record<string, string> = {
    bank: '#5aa0cc', cooking: '#5aa0cc', shrine: '#5aa0cc', lighthouse: '#5aa0cc', tavern: '#5aa0cc',
    shop: SHOP, general: SHOP, arms: SHOP, woodshop: SHOP, ore: SHOP, fishmonger: SHOP, gems: SHOP, silk: SHOP, spice: SHOP, bakery: SHOP,
    chandler: SHOP, farm: SHOP, glyphs: SHOP, herbs: SHOP, pottery: SHOP, maps: SHOP,
    combat: '#c8503a', quest: '#c8962a', quest_new: '#c8962a', wreck: '#8a6440',
  };
  const p = new Px(22, 22, K);
  const r = ring[kind] ?? '#6c9a4a';
  p.ellipse(11, 11, 10.6, 10.6, (_x, _y, nx, ny) => (nx + ny < -0.9 ? shade(r, 0.35) : nx + ny > 0.9 ? shade(r, -0.25) : r));
  p.ellipse(11, 11, 8.6, 8.6, kind === 'quest' ? '#2e4a72' : (_x, _y, _nx, ny) => mix('#fbf6e6', '#e8dcbc', (ny + 1) / 2));
  if (kind === 'quest') {
    p.rect(9.5, 4, 3, 9, '#f2c84a'); p.rect(9.5, 4, 1, 9, '#ffe48a');
    p.ellipse(11, 16, 1.7, 1.7, '#f2c84a');
  } else if (kind === 'quest_new') {
    // a quest you could start: the same "!" in amber on cream, quieter than a tracked quest's
    p.rect(9.5, 4, 3, 9, '#c8862a'); p.rect(9.5, 4, 1, 9, '#e8a84a');
    p.ellipse(11, 16, 1.7, 1.7, '#c8862a');
  } else if (kind === 'lighthouse') {
    for (let y = 7; y < 18; y++) p.rect(9, y, 4, 1, Math.floor((y - 7) / 3) % 2 ? '#c4503c' : '#f6f1e6');
    p.rect(9, 5, 4, 2, '#ffe08a'); p.rect(8, 4, 6, 1, '#783428'); p.rect(10, 3, 2, 1, '#783428');
    p.line(13.5, 6, 17, 4.5, '#ffe08a', 0.5); p.line(8.5, 6, 5, 4.5, '#ffe08a', 0.5);
  } else if (kind === 'wreck') {
    p.rect(10, 4, 2, 12, '#5a5a64'); p.rect(7, 7, 8, 1.5, '#5a5a64'); p.ellipse(11, 4, 2, 1.6, null);
    p.ellipse(11, 4, 1.8, 1.8, '#5a5a64'); p.ellipse(11, 4, 0.9, 0.9, null);
    for (let t = 0; t <= Math.PI; t += 0.05) p.dot(11 - Math.cos(t) * 5.5, 13 + Math.sin(t) * 3.5, '#5a5a64');
  }
  p.softOutline(0.5);
  const c = p.done();
  if (pic[kind]) c.getContext('2d')!.drawImage(draw(pic[kind]), 3 * K, 3 * K);
  return c;
}

const canvasCache = new Map<string, HiCanvas>();
const urlCache = new Map<string, string>();

export function iconCanvas(key: string): HiCanvas {
  let c = canvasCache.get(key);
  if (!c) { c = draw(key); canvasCache.set(key, c); }
  return c;
}

export function iconUrl(key: string): string {
  let u = urlCache.get(key);
  if (!u) { u = iconCanvas(key).toDataURL(); urlCache.set(key, u); }
  return u;
}

/**
 * How an equipped item looks on the character: its material colour, plus trim and sparkle for
 * higher tiers, and a shape style. Item defs can override any of it (boss uniques).
 */
export function armourLook(def: ItemDef): ArmourLook {
  const [kind, mat] = def.icon.split(':');
  const style: ArmourStyle | undefined =
    mat === 'leather' ? 'leather'
    : kind === 'helm' ? (mat === 'cobalt' || mat === 'verdite' ? 'plumed' : mat === 'orichalcum' ? 'crowned' : mat === 'duskiron' || mat === 'emberforged' ? 'horned' : 'plate')
    : 'plate';
  return { color: C.metal[mat] ?? C.metal.bronze, trim: C.trim[mat], glow: C.glow[mat], style, ...def.equip?.look };
}

/** Colour + kind for drawing a held weapon on the character. */
export function weaponLook(icon: string): { color: string; kind: string } {
  const [kind, mat] = icon.split(':');
  if (kind === 'longbow') return { color: mat === 'oak' ? '#805438' : mat === 'willow' ? '#969056' : WOOD, kind };
  return { color: C.metal[mat] ?? C.metal.bronze, kind };
}
