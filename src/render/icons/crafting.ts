import { shade } from '../px';
import { WOOD, WOOD_D, WOOD_L, blade, handle, grip, rivet, type IconCtx, registerIconDrawer } from './shared';

export function drawCrafting(c: IconCtx): boolean {
  const { p, kind, a, metal, mL } = c;
  switch (kind) {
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
      const tint: Record<string, [string, string, string]> = {
        oak: ['#4a3022', '#805438', '#b8845a'], willow: ['#6a6a38', '#969056', '#c2b878'],
        rotwood: ['#3a2430', '#74465a', '#a8788a'], ironbark: ['#4a4e50', '#80868a', '#b4bcc0'], greenheart: ['#2e5a34', '#58963e', '#a2d070'],
      };
      const [bowDark, bowMid, bowLight] = tint[a ?? ''] ?? [WOOD_D, WOOD, WOOD_L];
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
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawCrafting);
