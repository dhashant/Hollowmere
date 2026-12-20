import { shade } from '../px';
import { type IconCtx, registerIconDrawer } from './shared';

/** Item icons for the Testing Meadow: `tuft` (hare fur) and `tonic` (a herbal drink). */
export function drawRehearsal(c: IconCtx): boolean {
  const { p, kind } = c;
  switch (kind) {
    case 'tuft': {
      const fur = '#9a8570';
      // soft strands fanning out from a pinched base, each tapering to a point
      const strands: [number, number, number][] = [[2.4, 4.4, 0], [4.2, 2.4, 0], [6.2, 1.4, 0], [8, 1, 0], [9.8, 1.4, 0], [11.8, 2.4, 0], [13.6, 4.4, 0], [3.4, 7, 1], [12.6, 7, 1], [5.4, 4.2, 1], [10.6, 4.2, 1]];
      for (const [tx, ty, back] of strands) {
        const col = back ? shade(fur, -0.22) : fur;
        p.tri(tx - 1.1, ty + 4.6, tx + 1.1, ty + 4.6, tx, ty, col);
        p.tri(8, 13.6, tx - 1.4, ty + 4.2, tx + 1.4, ty + 4.2, col);
        p.line(tx, ty + 0.8, 8 + (tx - 8) * 0.3, 12, shade(col, back ? 0.1 : 0.35), 0.4);
      }
      p.ellipse(8, 13, 2.4, 1.5, shade(fur, -0.35)); // the pinched base
      p.line(6.6, 12.6, 9.4, 12.6, '#6a5a48', 0.5);
      break;
    }
    case 'tonic': {
      const glass = '#cfe6dc', drink = '#5faa4a';
      p.rect(6.5, 1.5, 3, 2.5, '#b8844e'); // cork
      p.rect(6.5, 1.5, 3, 0.6, '#d8a870');
      p.rect(6.5, 4, 3, 2.5, glass); // neck
      p.ellipse(8, 10.4, 4.6, 4.4, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#eaf6f0' : glass)); // belly of the bottle
      p.ellipse(8, 11.4, 3.8, 3.4, (_x, _y, nx, ny) => (ny < -0.55 ? shade(drink, 0.3) : nx + ny > 0.6 ? shade(drink, -0.25) : drink)); // the drink
      p.rect(6.5, 5.6, 3, 0.9, drink);
      p.dot(6, 9, '#ffffff'); p.dot(6.5, 8.4, '#ffffff'); // glint
      p.ellipse(10.4, 11.6, 0.7, 0.7, '#a8dc8a'); // a floating leaf fleck
      p.line(6.5, 6.4, 9.5, 6.4, '#7a5a38', 0.6); // twine at the neck
      break;
    }
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawRehearsal);
