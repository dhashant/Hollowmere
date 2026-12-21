import { shade } from '../px';
import { type IconCtx, registerIconDrawer } from './shared';

export function drawQuest(c: IconCtx): boolean {
  const { p, kind, a } = c;
  switch (kind) {
    case 'wax': { // a cake of wax: pale tallow or golden beeswax with a honeycomb stamp
      const c = a === 'bees' ? '#e8b040' : '#ece2c4';
      p.rect(3, 6, 10, 7, c); p.rect(3, 6, 10, 1.4, shade(c, 0.35)); p.rect(11.5, 6, 1.5, 7, shade(c, -0.2)); p.rect(3, 12, 10, 1, shade(c, -0.3));
      if (a === 'bees') for (const [x, y] of [[6, 9], [8, 10], [10, 9], [8, 8]] as const) p.ellipse(x, y, 0.9, 0.8, shade(c, -0.18));
      else { p.line(5, 9, 9, 9, shade(c, -0.12), 0.5); p.dot(10, 10.5, shade(c, -0.15)); }
      break;
    }
    case 'horn': { // a curled ram's horn banded in iron, with a cord
      for (let t = 0; t <= 1; t += 0.02) {
        const ang = 2.6 - t * 3.7, r = 5.2 - t * 1.6, w = 3 - t * 2.2;
        p.ellipse(7.4 + Math.cos(ang) * r, 8.6 + Math.sin(ang) * r * 0.85, w * 0.5, w * 0.5, (_x, _y, _nx, ny) => (ny < 0 ? '#e8dcc0' : '#b8a888'));
      }
      p.rect(9.4, 11.5, 1.6, 2.6, '#6a6e78'); p.rect(9.4, 11.5, 1.6, 0.7, '#9a9ea8');
      p.line(4, 4.6, 8, 2.4, '#8a5a3a', 0.5);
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
    case 'shard': // Shard I: a hand-sized plate of the Choirglass, green at the heart, ringed with sound
      for (const r of [6, 7.3]) for (let t = -0.8; t <= 0.8; t += 0.05) { p.dot(8 + Math.cos(t) * r, 8.5 + Math.sin(t) * r, '#cdeec0'); p.dot(8 - Math.cos(t) * r, 8.5 + Math.sin(t) * r, '#cdeec0'); }
      p.tri(4, 12.5, 12.5, 13, 7.6, 1.8, (x) => (x < 7.8 ? '#e8fbe4' : '#8fd0a8'));
      p.tri(6.4, 11, 10, 11.4, 8, 5.4, '#5fa878');
      p.dot(6.6, 8, '#ffffff'); p.dot(7.4, 5.4, '#ffffff');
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
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawQuest);
