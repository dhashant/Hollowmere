import { C } from '../palette';
import { Px, mirror, shade } from '../px';
import { K, cached } from './shared';

/** Two-tone blade (lit upper face, shaded lower face) coming to a point. */
export function bladeShape(p: Px, gx: number, gy: number, tx: number, ty: number, w: number, color: string) {
  const L = Math.hypot(tx - gx, ty - gy);
  let nx = -(ty - gy) / L, ny = (tx - gx) / L;
  if (nx + ny > 0) { nx = -nx; ny = -ny; }
  p.tri(gx + nx * w / 2, gy + ny * w / 2, gx, gy, tx, ty, shade(color, 0.4));
  p.tri(gx, gy, gx - nx * w / 2, gy - ny * w / 2, tx, ty, shade(color, -0.08));
}

/**
 * Weapon in hand, 9x11. The grip is at the bottom-left (about x=2, y=10) and the head points up
 * and to the right, away from a right-facing character. Pass `flip` for the mirror image (grip at
 * bottom-right, pointing left). Every shape stays a pixel inside the canvas so its outline isn't
 * clipped.
 */
export function weaponOverlay(color: string, kind: string, flip = false, forward = false): HTMLCanvasElement {
  return cached(`wpn|${color}|${kind}|${flip}|${forward}`, () => {
    let p: Px;
    if (forward) {
      // Held out in front (side views), 13x9: grip at (1.5, 7), head pointing forward and a little up.
      p = new Px(13, 9, K);
      if (kind === 'bow' || kind === 'longbow') {
        for (let y = 1; y <= 8; y += 0.25) { const t = (y - 4.5) / 3.5; p.dot(3.2 + 2.2 * (1 - t * t), y, color); p.dot(3.7 + 2.2 * (1 - t * t), y, shade(color, 0.2)); }
        p.line(3.2, 1, 3.2, 8, '#f0ecdc', 0.5);
      } else if (kind === 'crossbow') {
        p.line(1, 8, 10, 2, '#9a6a42', 1.3);
        p.line(4, 1, 6, 4, color, 0.8); p.line(6, 4, 7, 7, color, 0.8);
        p.line(4, 1, 7, 7, '#f0ecdc', 0.5);
      } else if (kind === 'warhammer' || kind === 'poleaxe') {
        p.line(1, 8, 9, 2.5, '#a87850', 1);
        if (kind === 'warhammer') p.line(7.8, 1.1, 10.3, 3.8, color, 2);
        else { p.tri(8.4, 2.8, 11, 1, 11.5, 4.3, color); p.line(9.3, 1.8, 10.8, 0.4, color, 0.8); }
      } else if (kind === 'staff') {
        p.line(1, 8, 9, 2, color, 1);
        p.ellipse(10, 1.8, 1.4, 1.4, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#ffffff' : '#9ad0f0'));
      } else if (kind === 'flail') {
        p.line(1, 8, 6.6, 2.2, '#a87850', 0.9); // handstaff, raised
        p.dot(7.2, 1.8, '#c8ccd4'); p.dot(7.9, 2.1, '#8a8c94'); // chain over the top
        p.line(8.4, 2.6, 10.6, 7.6, '#6a4428', 1.6); // the swingle hanging down from it
        for (const y of [3.8, 6.6]) p.line(8.6 + (y - 2.6) * 0.44 - 0.8, y, 8.6 + (y - 2.6) * 0.44 + 0.8, y, color, 0.6); // bands
        p.dot(9.8, 5, shade(color, 0.5)); p.dot(10.6, 7, shade(color, 0.5));
      } else if (kind === 'falchion') {
        p.tri(2.6, 6.2, 10.6, 1.6, 3.4, 7.8, shade(color, 0.38));
        p.tri(3.4, 7.8, 10.6, 1.6, 12.2, 3.4, shade(color, -0.1)); // the swell toward the clipped tip
        p.line(1.8, 4.9, 2.8, 7.9, '#7a5a34', 0.8); // crossguard
        p.line(1, 7.4, 2, 7, '#5a3a1e', 0.8); // grip
      } else if (kind === 'bill') {
        p.line(0, 8.6, 8.4, 3.6, '#c8a878', 0.8);
        p.tri(7.6, 4.2, 10, 1.2, 11, 4.2, shade(color, 0.3));
        p.tri(7.6, 4.2, 11, 4.2, 9.6, 5.4, shade(color, -0.1));
        p.ellipse(11.2, 4.6, 1.2, 1.2, (_x, _y, nx, ny) => (nx < -0.2 && ny < 0.3 ? null : ny < -0.3 ? null : color)); // hook
        p.tri(10, 1.4, 10.8, 1.2, 12.8, 0, shade(color, 0.5)); // spike
        p.line(7.2, 4.2, 7.8, 4.8, '#c8503a', 0.7);
      } else if (kind === 'fork') {
        p.line(0, 8.6, 8.8, 3.4, '#5a3a2a', 0.8);
        p.line(8.2, 2.4, 9.4, 4.4, '#7a7c84', 0.8); // crossbar
        for (const [x0, y0, x1, y1] of [[8.4, 2.6, 11.6, 0.4], [9, 3.4, 12.6, 1.8], [9.4, 4.2, 12.4, 3.6]] as const) p.line(x0, y0, x1, y1, '#9a9ca4', 0.6);
      } else if (kind === 'quarterstaff') {
        p.line(0, 8.4, 12.6, 0.6, '#b08a5a', 0.9);
        const cap = color === C.metal.iron ? color : '#7a5a3a';
        p.ellipse(12.4, 0.8, 0.7, 0.7, cap);
      } else if (kind === 'wand') {
        p.line(1, 8, 7, 4.4, '#7a3a2a', 0.7);
        for (const [x, y] of [[7.6, 3.8], [8.4, 4.4], [8.2, 3.2]] as const) p.ellipse(x, y, 0.6, 0.6, '#d8342a');
      } else if (kind === 'sling') {
        for (let t = 0; t <= 1; t += 0.05) { p.dot(1.5 + 2 * t, 7 + 1.2 * t, '#d8c49a'); p.dot(1.5 + 2.6 * t, 7 + 0.6 * t, '#c8b088'); }
        p.ellipse(4.6, 8, 1.2, 0.9, '#8a5a34');
      } else if (kind === 'axe' || kind === 'pickaxe') {
        p.line(1, 8, 8, 3.5, C.trunk, 1);
        if (kind === 'axe') p.ellipse(8.6, 2.6, 1.8, 1.8, (_x, _y, nx) => (nx < -0.3 ? null : nx > 0.5 ? shade(color, 0.5) : color));
        else { p.line(6.5, 1, 8.5, 2.6, color, 0.8); p.line(8.5, 2.6, 10, 5.5, color, 0.8); }
      } else {
        const tip = kind === 'dagger' ? [7.5, 4.6] : [11.6, 2.4];
        bladeShape(p, 2.6, 6.4, tip[0], tip[1], 2.1, color);
        p.line(1.8, 4.9, 2.8, 7.9, '#7a5a34', 0.8); // crossguard
        p.line(1, 7.4, 2, 7, '#5a3a1e', 0.8); // grip
      }
    } else {
      p = new Px(9, 11, K);
      if (kind === 'bow' || kind === 'longbow') {
        for (let y = 1; y <= 10; y += 0.25) { const t = (y - 5.5) / 4.5; p.dot(2.2 + 3 * (1 - t * t), y, color); p.dot(2.7 + 3 * (1 - t * t), y, shade(color, 0.2)); }
        p.line(2.2, 1, 2.2, 10, '#f0ecdc', 0.5);
      } else if (kind === 'crossbow') {
        p.line(1.5, 10, 6.8, 2, '#9a6a42', 1.3);
        p.line(2.2, 3.2, 4.8, 4.5, color, 0.8); p.line(4.8, 4.5, 7.2, 6.2, color, 0.8);
        p.line(2.2, 3.2, 7.2, 6.2, '#f0ecdc', 0.5);
      } else if (kind === 'warhammer' || kind === 'poleaxe') {
        p.line(1.5, 10, 5.3, 2.5, '#a87850', 0.9);
        if (kind === 'warhammer') p.line(3.5, 1.9, 7, 3.1, color, 1.8);
        else { p.tri(4.5, 2.8, 7, 1.2, 7.3, 4.5, color); p.line(5.1, 1.9, 5.8, 0.3, color, 0.8); }
      } else if (kind === 'staff') {
        p.line(1.5, 10, 5.5, 2.5, color, 1);
        p.ellipse(6, 2, 1.4, 1.4, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#ffffff' : '#9ad0f0'));
      } else if (kind === 'flail') {
        p.line(1.5, 10, 4, 2.2, '#a87850', 0.9); // handstaff, raised
        p.dot(4.6, 1.6, '#c8ccd4'); p.dot(5.4, 1.8, '#8a8c94'); // chain over the top
        p.line(6, 2.4, 7.4, 7, '#6a4428', 1.6); // the swingle hanging down
        for (const y of [3.6, 6]) p.line(6.2 + (y - 2.4) * 0.3 - 0.8, y, 6.2 + (y - 2.4) * 0.3 + 0.8, y, color, 0.6);
        p.dot(7, 4.8, shade(color, 0.5));
      } else if (kind === 'falchion') {
        p.tri(2.2, 9, 5.4, 0.6, 3.6, 9, shade(color, 0.38));
        p.tri(3.6, 9, 5.4, 0.6, 7, 2.6, shade(color, -0.1));
        p.line(1, 9, 4.4, 9, '#7a5a34', 0.8); // crossguard
        p.line(2.3, 9.6, 2.1, 10.2, '#5a3a1e', 0.8); // grip
      } else if (kind === 'bill') {
        p.line(1.6, 11, 4.8, 3.6, '#c8a878', 0.8);
        p.tri(4.2, 4.4, 5.2, 0.6, 6.8, 3.6, shade(color, 0.3));
        p.tri(4.2, 4.4, 6.8, 3.6, 5.8, 5.4, shade(color, -0.1));
        p.ellipse(7, 4.6, 1.2, 1.2, (_x, _y, nx, ny) => (nx < -0.2 && ny < 0.3 ? null : ny < -0.3 ? null : color)); // hook
        p.line(4, 4.6, 4.8, 5, '#c8503a', 0.7);
      } else if (kind === 'fork') {
        p.line(1.6, 11, 4.8, 3.6, '#5a3a2a', 0.8);
        p.line(3.6, 3.4, 6.2, 3.8, '#7a7c84', 0.8); // crossbar
        for (const [x0, y0, x1, y1] of [[3.8, 3.4, 3.6, 0.2], [4.9, 3.6, 5.4, 0], [6, 3.8, 7.2, 0.8]] as const) p.line(x0, y0, x1, y1, '#9a9ca4', 0.6);
      } else if (kind === 'quarterstaff') {
        p.line(1.4, 11, 6.2, 0, '#b08a5a', 0.9);
        p.ellipse(6, 0.4, 0.7, 0.7, color === C.metal.iron ? color : '#7a5a3a');
      } else if (kind === 'wand') {
        p.line(2, 10, 4.6, 4.6, '#7a3a2a', 0.7);
        for (const [x, y] of [[4.8, 3.8], [5.6, 4.4], [5.4, 3.2]] as const) p.ellipse(x, y, 0.6, 0.6, '#d8342a');
      } else if (kind === 'sling') {
        for (let t = 0; t <= 1; t += 0.05) { p.dot(2.3 + 0.8 * t, 9.4 + 1 * t, '#d8c49a'); p.dot(2.3 + 1.6 * t, 9.4 + 0.6 * t, '#c8b088'); }
        p.ellipse(4, 10.2, 1, 0.7, '#8a5a34');
      } else if (kind === 'axe' || kind === 'pickaxe') {
        p.line(1.5, 10, 5.5, 3, C.trunk, 1);
        if (kind === 'axe') p.ellipse(6, 2.4, 1.8, 1.8, (_x, _y, nx) => (nx < -0.3 ? null : nx > 0.5 ? shade(color, 0.5) : color));
        else { p.line(2.5, 2, 5.5, 2.5, color, 0.8); p.line(5.5, 2.5, 7.5, 4.5, color, 0.8); }
      } else {
        const tip = kind === 'dagger' ? [5, 4.5] : [6.6, 1.2];
        bladeShape(p, 2.6, 9, tip[0], tip[1], 1.7, color);
        p.line(1, 9, 4.4, 9, '#7a5a34', 0.8); // crossguard
        p.line(2.3, 9.6, 2.1, 10.2, '#5a3a1e', 0.8); // grip
      }
    }
    p.softOutline(0.6);
    const c = p.done();
    return flip ? mirror(c) : c;
  });
}

export function shieldOverlay(color: string): HTMLCanvasElement {
  return cached(`shd|${color}`, () => {
    const p = new Px(7, 8, K);
    p.ellipse(3.5, 4, 3, 3.6, (x) => (x < 3 ? shade(color, 0.3) : color));
    p.set(3, 4, shade(color, -0.4));
    p.softOutline(0.6);
    return p.done();
  });
}
