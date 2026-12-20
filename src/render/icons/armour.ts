import { shade } from '../px';
import { rivet, type IconCtx, registerIconDrawer } from './shared';

export function drawArmour(c: IconCtx): boolean {
  const { p, kind, a, metal, trim, mL, mD } = c;
  switch (kind) {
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
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawArmour);
