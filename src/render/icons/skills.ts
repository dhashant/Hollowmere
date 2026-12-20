import { Px, type HiCanvas } from '../px';
import { K, WOOD, WOOD_D, WOOD_L, finish, handle, registerIconPrefix } from './shared';
import { iconCanvas } from '../icons';

/** Blessing pictures: most reuse the skill they boost; Clear Eye gets its own. */
function blessIcon(id: string): HiCanvas {
  const reuse: Record<string, string> = { thick_skin: 'skill:defence', burst_strength: 'skill:strength', rapid_recovery: 'skill:vitality', protect_item: 'tab:bag' };
  if (reuse[id]) return iconCanvas(reuse[id]);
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


/** A picture for each skill (several reuse the matching item icon). */
function skillIcon(s: string): HiCanvas {
  const reuse: Record<string, string> = {
    attack: 'sword:steel', mining: 'pickaxe:iron', fishing: 'fish:sardine:raw', woodcutting: 'axe:iron', foraging: 'herb:green',
  };
  if (reuse[s]) return iconCanvas(reuse[s]);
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

registerIconPrefix('skill', skillIcon);
registerIconPrefix('bless', blessIcon);
