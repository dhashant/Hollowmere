import { shade } from '../px';
import { type IconCtx, registerIconDrawer } from './shared';

export function drawMagic(c: IconCtx): boolean {
  const { p, kind, a } = c;
  switch (kind) {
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
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawMagic);
