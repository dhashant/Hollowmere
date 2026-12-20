import { hash2 } from '../../core/rng';
import { C } from '../palette';
import { Px, shade } from '../px';
import { K, registerScenery } from './shared';

// ───────────────────────────── interiors (S11 polish) ─────────────────────────────

/** A back bar: a shelf of bottles and a cask over a wooden counter. */
export function backBarSprite(seed: number, w = 16): HTMLCanvasElement {
  const p = new Px(w, 22, K);
  p.rect(1, 1, w - 2, 10, C.plank[1]); p.rect(1, 5, w - 2, 1, C.plank[2]); p.rect(1, 10, w - 2, 1, C.plank[2]);
  const glass = ['#4a8a5a', '#8a3a2e', '#c8a040', '#5a6aa8', '#e8e0d0'];
  for (let i = 0; i < Math.floor((w - 3) / 2.6); i++) {
    const x = 2.2 + i * 2.6, c = glass[Math.floor(hash2(i, 0, seed) * glass.length)];
    p.rect(x, 2.2, 1.6, 2.8, c); p.rect(x + 0.4, 1.4, 0.8, 1, shade(c, -0.2)); p.dot(x + 0.3, 2.8, '#ffffff');
    if (i % 2 === 0) p.ellipse(x + 1, 8.2, 1, 1.4, '#c8b070'); // mugs on the lower shelf
  }
  p.rect(0, 12, w, 9, C.plank[0]); p.rect(0, 12, w, 2, C.plank[2]); p.rect(0, 19, w, 2, C.plank[1]);
  for (let x = 5; x < w - 2; x += 5) p.rect(x, 14, 0.6, 5, C.plank[1]);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A small round stool. */
export function stoolSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  for (const x of [5, 10]) p.rect(x, 7, 1.2, 6, C.plank[1]);
  p.ellipse(8, 6.5, 4.5, 2, (_x, _y, _nx, ny) => (ny < 0 ? C.plank[2] : C.plank[0]));
  p.softOutline(0.45);
  return p.done();
}

/** A chapel pew: a long bench with a back, seen from behind. */
export function pewSprite(w = 16): HTMLCanvasElement {
  const p = new Px(w, 16, K);
  p.rect(0, 3, w, 7, C.plank[1]); p.rect(0, 3, w, 1.5, C.plank[2]); // back
  p.rect(0, 10, w, 2, C.plank[0]); // seat
  for (const x of w > 16 ? [1, w / 2 - 0.7, w - 2] : [1, 14]) p.rect(x, 12, 1.4, 3, C.trunkDark);
  p.line(0, 6.5, w, 6.5, shade(C.plank[1], -0.15), 0.4);
  p.light(0.12, 0.14);
  p.softOutline(0.45);
  return p.done();
}

/** A tall iron candle stand with three lit candles. */
export function candlesSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  p.ellipse(8, 9, 6, 6, '#ffe8a018');
  p.rect(7.4, 8, 1.2, 12, '#4a4038'); p.ellipse(8, 20.5, 3, 1, '#4a4038');
  p.rect(3, 8, 10, 1, '#4a4038');
  for (const x of [3.5, 8, 12.5]) {
    p.rect(x - 0.7, 4.5, 1.4, 3.5, '#f6eed8');
    p.ellipse(x, 3.4, 0.6, 1.1, '#ffd060'); p.dot(x, 3.6, '#fff8e0');
  }
  p.softOutline(0.4);
  return p.done();
}

/** A stone fireplace with a crackling fire and a kettle on the hook. */
export function fireplaceSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  p.rect(1, 2, 14, 17, C.stone[0]); p.rect(1, 2, 14, 2, C.stone[2]); p.rect(13, 2, 2, 17, C.stone[3]);
  for (let y = 5; y < 18; y += 3) for (let x = 1 + ((y / 3) % 2) * 2; x < 14; x += 4) p.rect(x, y, 0.5, 2.5, C.stone[1]);
  p.rect(3.5, 8, 9, 10, '#2a1e18'); p.ellipse(8, 8, 4.5, 2.2, '#2a1e18');
  p.ellipse(8, 15.5, 3.6, 2.6, '#e86a2a'); p.ellipse(8, 15.8, 2.2, 1.8, '#ffc040'); p.ellipse(8, 16.4, 1, 0.9, '#fff0b0');
  p.rect(4, 17, 8, 1, '#6a4a2e');
  p.ellipse(8, 11, 1.6, 1.3, '#3a3a40'); p.line(8, 8, 8, 9.8, '#3a3a40', 0.4); // kettle
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Shop shelves stocked with goods: jars and sacks, bolts of cloth, or pots. */
export function shelfSprite(goods: string[], w = 16): HTMLCanvasElement {
  const p = new Px(w, 22, K);
  p.rect(1, 1, w - 2, 20, C.plank[1]); p.rect(2, 2, w - 4, 18, shade(C.plank[1], -0.25));
  for (const y of [7, 13, 19]) p.rect(1, y, w - 2, 1.2, C.plank[2]);
  if (w > 16) p.rect(w / 2 - 0.5, 2, 1, 18, C.plank[1]); // the upright between the two bays
  for (let row = 0; row < 3; row++) for (let i = 0; i < (w > 16 ? 7 : 3); i++) {
    if (w > 16 && i === 3) continue;
    const c = goods[(row * 3 + i) % goods.length], x = 3.5 + i * 4, y = 4.5 + row * 6;
    p.ellipse(x, y, 1.5, 2, (_x, _y, nx) => (nx < -0.2 ? shade(c, 0.3) : c));
  }
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A wooden rack of swords, a spear and an axe. */
export function weaponRackSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  p.rect(1, 6, 14, 1.4, C.plank[0]); p.rect(1, 16, 14, 1.4, C.plank[0]);
  for (const x of [1, 14]) p.rect(x, 4, 1.4, 17, C.plank[1]);
  for (const x of [4, 7]) { p.rect(x, 2, 1.2, 15, '#c8ccd4'); p.rect(x - 1, 14, 3.2, 1, '#8a6a3a'); p.rect(x, 15, 1.2, 3, '#5a3e2a'); }
  p.line(10.5, 1, 10.5, 19, '#8a6444', 0.8); p.tri(9.5, 3, 11.5, 3, 10.5, 0, '#c8ccd4'); // spear
  p.rect(12, 8, 1, 10, '#8a6444'); p.ellipse(12, 8.5, 1.8, 1.8, '#a8acb4'); // axe
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A wooden stand wearing a suit of mail and a helm. */
export function armourStandSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.rect(7.4, 14, 1.2, 8, C.plank[1]); p.rect(4, 22, 8, 1.4, C.plank[1]);
  p.rect(4, 8, 8, 8, '#9aa0a8'); p.rect(2.6, 8, 2, 3, '#b4bac2'); p.rect(11.4, 8, 2, 3, '#7a8088');
  for (let y = 9; y < 16; y += 1.5) p.line(4, y, 12, y, '#80868e', 0.3);
  p.rect(4, 14, 8, 1, '#8a5a3a');
  p.ellipse(8, 5, 3, 3, (_x, _y, nx) => (nx < 0 ? '#b4bac2' : '#7a8088')); p.rect(5, 5, 6, 0.8, '#5a6068');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A table spread with a half-drawn map, a compass and a candle. */
export function mapTableSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(3, 9, 2, 6, C.plank[1]); p.rect(11, 9, 2, 6, C.plank[1]);
  p.rect(1, 5, 14, 5, C.plank[0]); p.rect(1, 5, 14, 1, C.plank[2]);
  p.rect(2.5, 4, 9, 5, '#efe2c0'); p.line(3.5, 7.5, 6, 5.5, '#6a8ab0', 0.4); p.line(6, 5.5, 10, 7, '#8a6a3a', 0.4); p.dot(8, 6.2, '#c8402e');
  p.ellipse(13, 6.5, 1.3, 1.1, '#c8a040'); p.dot(13, 6.5, '#2a2018');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Bunches of herbs hung upside down to dry from a rack. */
export function herbRackSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  for (const x of [1, 14]) p.rect(x, 2, 1.4, 17, C.plank[1]);
  p.rect(1, 3, 14, 1.2, C.plank[0]);
  const herbs = ['#6a9a4a', '#8a7aa8', '#a8b85a', '#5a8a6a'];
  herbs.forEach((c, i) => { const x = 4 + i * 2.6; p.line(x, 4, x, 6, '#c8b088', 0.3); p.tri(x - 1.2, 6, x + 1.2, 6, x, 11, c); p.dot(x, 7, shade(c, 0.3)); });
  p.rect(2, 15, 12, 3, '#a8784a'); p.ellipse(5, 15, 1.6, 1, '#6a9a4a'); p.ellipse(10, 15, 1.6, 1, '#c8a058'); // baskets
  p.softOutline(0.45);
  return p.done();
}

/** A black iron cauldron bubbling green over a small fire. */
export function cauldronSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 14, 4, 1.5, '#e8702a'); p.ellipse(8, 14.2, 2, 0.8, '#ffd060');
  p.ellipse(8, 9.5, 6, 4.5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#5a5a62' : '#2e2e34'));
  p.ellipse(8, 6, 5.5, 1.6, '#6ae08a'); p.ellipse(8, 6, 4, 1, '#9af0a8');
  for (const [x, y] of [[6, 4], [9.5, 3], [11, 4.6]] as const) p.ellipse(x, y, 0.8, 0.8, '#c8f8c8');
  p.softOutline(0.5);
  return p.done();
}

registerScenery({
  back_bar: () => backBarSprite(3),
  'back_bar#1': () => backBarSprite(8),
  stool: stoolSprite,
  pew: () => pewSprite(),
  candles: candlesSprite,
  fireplace: fireplaceSprite,
  shelf_goods: () => shelfSprite(['#c8a050', '#8a5a3a', '#e8e0c8', '#6a8a4a', '#c8402e']),
  shelf_goods_long: () => shelfSprite(['#c8a050', '#8a5a3a', '#e8e0c8', '#6a8a4a', '#c8402e'], 32),
  pew_long: () => pewSprite(32),
  back_bar_long: () => backBarSprite(5, 32),
  shelf_cloth: () => shelfSprite(['#c84a8a', '#4a7ac8', '#e8c848', '#4aa88a', '#f0e8d8']),
  shelf_pots: () => shelfSprite(['#c87a5a', '#a8603e', '#d8a070', '#8aa8a0']),
  shelf_candles: () => shelfSprite(['#f6eed8', '#e8c848', '#c8402e', '#6ae87a']),
  weapon_rack: weaponRackSprite,
  armour_stand: armourStandSprite,
  map_table: mapTableSprite,
  herb_rack: herbRackSprite,
  cauldron: cauldronSprite,
}, { back_bar: 2 });
