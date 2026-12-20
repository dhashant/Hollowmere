import { shade } from '../px';
import { blade, handle, grip, rivet, type IconCtx, registerIconDrawer } from './shared';

export function drawWeapons(c: IconCtx): boolean {
  const { p, kind, a, metal, trim, mL, mD } = c;
  switch (kind) {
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
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawWeapons);
