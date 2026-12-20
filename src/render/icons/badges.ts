import { Px, mix, shade, type HiCanvas } from '../px';
import { K, registerIconPrefix } from './shared';
import { iconCanvas } from '../icons';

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
  if (pic[kind]) c.getContext('2d')!.drawImage(iconCanvas(pic[kind]), 3 * K, 3 * K);
  return c;
}

registerIconPrefix('map', mapIcon);
