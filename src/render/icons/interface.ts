import { mix, shade } from '../px';
import { type IconCtx, registerIconDrawer } from './shared';

export function drawInterface(c: IconCtx): boolean {
  const { p, kind, a } = c;
  switch (kind) {
    case 'tab':
      if (a === 'bag') {
        p.ellipse(8, 10, 5.6, 4.8, (_x, _y, nx, ny, fx, fy) => ((Math.floor(fx * 2) + Math.floor(fy * 2)) % 4 === 0 ? '#9a6a3e' : nx + ny < -0.5 ? '#c08c58' : '#a8784a'));
        p.rect(5.5, 3.5, 5, 2.5, '#8a5a32'); p.ellipse(8, 3.5, 2.5, 1, '#9a6a3e');
        p.line(4.5, 6, 11.5, 6, '#e8c060', 0.8); // drawstring
        p.ellipse(11.5, 6.5, 0.8, 0.8, '#e8c060');
        p.line(6, 9, 6, 13, '#c89a68', 0.5); // stitched patch
      } else if (a === 'skills') {
        for (const [x, h, c] of [[2, 5, '#5aa84c'], [6.2, 8, '#e8b030'], [10.4, 11, '#d05050']] as const) {
          p.rect(x, 14 - h, 3.4, h, c); p.rect(x, 14 - h, 1, h, shade(c, 0.35)); p.rect(x, 14 - h, 3.4, 0.5, shade(c, 0.5));
        }
        p.rect(1, 14, 14, 1, '#8a6a48');
      } else if (a === 'quests') {
        p.rect(4, 3, 8, 10, '#f0e4bc');
        p.ellipse(4, 3, 1.4, 1.4, '#c8b07c'); p.rect(3, 1.8, 10, 2, '#d8c490'); p.ellipse(13, 2.8, 1, 1, '#b89a68');
        p.rect(3, 12.4, 10, 2, '#d8c490'); p.ellipse(3, 13.4, 1, 1, '#b89a68'); p.ellipse(13, 13.4, 1, 1, '#b89a68');
        for (let y = 5; y < 11.5; y += 1.5) p.line(5.5, y, y > 9 ? 9 : 10.5, y, '#8a7a5a', 0.5);
        p.ellipse(10.5, 10.5, 1.2, 1.2, '#c8402c'); // wax seal
      } else if (a === 'compendium') { // an open book: brown cover, two cream pages, a red ribbon
        p.rect(0.8, 3.6, 14.4, 10.4, '#7a5634'); p.rect(0.8, 3.6, 14.4, 1, '#9a7448'); // the cover showing round the pages
        p.rect(1.8, 2.6, 6, 10.2, '#f2e6c4'); p.rect(8.2, 2.6, 6, 10.2, '#fbf2d6'); // left and right pages
        p.rect(1.8, 2.6, 6, 0.8, '#fffaea'); p.rect(8.2, 2.6, 6, 0.8, '#fffaea'); // lit top edges
        p.rect(7.7, 2.2, 0.6, 11, '#8a6a42'); // the gutter
        for (const y of [5, 7, 9, 11]) { p.line(2.8, y, 6.8, y, '#a78a5e', 0.5); p.line(9.2, y, y === 11 ? 11.5 : 13.2, y, '#a78a5e', 0.5); } // lines of writing
        p.rect(11, 12.6, 1.2, 2.6, '#c8402c'); p.tri(11, 15.2, 12.2, 15.2, 11.6, 14.2, '#f2e6c4'); // the ribbon
      } else if (a === 'settings') {
        p.ellipse(8, 8, 5.4, 5.4, (_x, _y, nx, ny) => (nx + ny < -0.4 ? '#c8c8d0' : '#9a9aa4'));
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const x = 8 + Math.cos(ang) * 6, y = 8 + Math.sin(ang) * 6;
          p.ellipse(x, y, 1.5, 1.5, i < 4 ? '#9a9aa4' : '#b4b4bc');
        }
        p.ellipse(8, 8, 2, 2, null);
        p.ellipse(8, 8, 3, 3, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.66 ? '#7a7a84' : null));
      }
      break;
    case 'spell':
      if (a === 'gale_bolt') { // a gust curling into a spiral, with speed streaks behind it
        for (let t = 0; t < Math.PI * 3.2; t += 0.04) {
          const r = 0.6 + t * 0.62;
          const x = 9.5 + Math.cos(t) * r, y = 7.5 + Math.sin(t) * r * 0.82;
          p.ellipse(x, y, 0.75, 0.75, mix('#ffffff', '#7ab8e0', t / (Math.PI * 3.2)));
        }
        p.line(1, 11.5, 5.5, 11.5, '#b8dcf2', 0.7); p.line(2, 13.5, 7, 13.5, '#d8eefa', 0.6); p.line(1.5, 4, 4.5, 4, '#d8eefa', 0.5);
      } else if (a === 'tide_bolt') { // a curling wave with a foam crest
        p.ellipse(7.5, 8, 6, 6, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#9ad8fa' : nx + ny > 0.5 ? '#2a6ab0' : '#4a9ee0'));
        p.ellipse(9.6, 10.2, 3.6, 3.4, null); // carve the hollow so the crest curls over it
        p.rect(1, 12.4, 14, 2.8, '#3a8ad0'); p.rect(1, 12.4, 14, 0.8, '#7ac4f0'); // the sea it rises from
        for (let t = Math.PI * 1.05; t < Math.PI * 2.15; t += 0.12) p.ellipse(7.5 + Math.cos(t) * 5.6, 8 + Math.sin(t) * 5.6, 0.9, 0.9, '#f4fbff'); // foam along the crest
        p.ellipse(12.8, 8.6, 1, 1, '#f4fbff'); p.dot(11.5, 11, '#ffffff'); p.dot(3, 14, '#f4fbff');
      } else if (a === 'stone_bolt') { // a jagged chunk of rock flying, with grit trailing behind
        p.ellipse(9.5, 7.5, 4.6, 4, (_x, _y, nx, ny) => (Math.abs(nx * 3 + ny * 2) % 1.4 < 0.12 ? '#6a5a48' : nx + ny < -0.5 ? '#d8ccb0' : nx + ny > 0.6 ? '#7a6a54' : '#a8987a'));
        p.tri(5, 5, 7.5, 3, 6.5, 7.5, '#a8987a'); p.tri(13, 10, 14.6, 7, 11.5, 11, '#7a6a54');
        p.line(6.5, 5.5, 10, 7.5, '#6a5a48', 0.5); p.line(10, 7.5, 12.5, 6, '#6a5a48', 0.5);
        for (const [x, y, r] of [[3.4, 11, 1], [1.6, 13, 0.7], [5.2, 13.4, 0.8], [2.6, 8.6, 0.6]] as const) p.ellipse(x, y, r, r, '#b8a888');
      } else if (a === 'ember_bolt') { // a ball of flame with a flickering tail
        p.ellipse(9.5, 8.5, 4.4, 4.4, (_x, _y, nx, ny) => (Math.hypot(nx, ny) < 0.4 ? '#fff4c0' : nx + ny < -0.2 ? '#ffc04a' : '#f0782a'));
        p.tri(6, 6, 1.5, 3.5, 6.5, 10, '#f0782a'); p.tri(6, 9, 1, 11, 7, 12, '#e0582a'); p.tri(7, 5.5, 4, 1.5, 9, 4.5, '#ffa040');
        p.ellipse(10.5, 7.5, 1.3, 1.3, '#ffffff');
      } else if (a === 'home') { // Lantern's Return: a little lantern glowing over a cottage roof
        p.ellipse(8, 8, 7, 7, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.6 ? null : '#fff2c0'));
        p.tri(2.5, 11, 13.5, 11, 8, 6.5, '#c8604a'); p.rect(4, 11, 8, 4, '#e8d8b0'); p.rect(7, 12.3, 2, 2.7, '#8a5a3a');
        p.rect(7, 1.5, 2, 1, '#5a4434'); p.rect(6.2, 2.5, 3.6, 4, '#f4c040'); p.rect(7, 3.2, 2, 2.6, '#fff8d8');
        p.rect(6, 6.4, 4, 0.8, '#5a4434');
      } else { // any spell without its own picture: a softly glowing orb
        p.ellipse(8, 8, 5, 5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : Math.hypot(nx, ny) > 0.7 ? '#7a9ac0' : '#b8d0ea'));
      }
      break;
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawInterface);
