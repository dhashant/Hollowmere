import { C } from '../palette';
import { drawPot } from '../sprites';
import { shade } from '../px';
import { herbFlowers, type IconCtx, registerIconDrawer } from './shared';

export function drawBasics(c: IconCtx): boolean {
  const { p, kind, a, b } = c;
  switch (kind) {
    case 'coins': {
      const coin = (x: number, y: number) => {
        p.ellipse(x, y + 0.6, 3.2, 1.9, '#b07c1e'); // rim / edge
        p.ellipse(x, y, 3.2, 1.8, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#fff0a8' : Math.hypot(nx, ny) > 0.72 ? '#e0a832' : '#f4cc58'));
        p.ellipse(x, y, 1.4, 0.7, '#dca43a');
      };
      for (const [x, y] of [[5, 13], [5, 11.6], [5, 10.2], [11, 13], [11, 11.6]] as const) coin(x, y);
      // one coin standing face-on, with an embossed star
      p.ellipse(10, 6.5, 3.6, 3.6, '#c8902a');
      p.ellipse(9.8, 6.3, 3.2, 3.2, (_x, _y, nx, ny) => (nx + ny < -0.8 ? '#fff4b8' : Math.hypot(nx, ny) > 0.78 ? '#e0a832' : '#f6d264'));
      p.line(9.8, 4.6, 9.8, 7.8, '#d09a30', 0.5); p.line(8.3, 6.2, 11.3, 6.2, '#d09a30', 0.5);
      p.dot(8.5, 4.5, '#ffffff');
      break;
    }
    case 'bones': {
      p.line(4, 12, 12, 4, '#e8e2cc', 2);
      p.line(4.6, 12.4, 12.4, 4.6, '#c8c0a8', 0.6);
      for (const [x, y] of [[2.6, 11.6], [4.4, 13.4], [11.6, 2.6], [13.4, 4.4]] as const) {
        p.ellipse(x, y, 1.7, 1.7, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ffffff' : nx + ny > 0.6 ? '#cfc6ae' : '#f0eadc'));
      }
      p.line(6, 9, 9, 6, '#fffcf0', 0.5);
      break;
    }
    case 'feather': {
      p.ellipse(8.6, 7, 3.2, 6, (_x, _y, nx, ny, fx, fy) => {
        if (Math.abs(nx * 0.85 + ny * 0.5) < 0.08) return null; // a notch in the vane
        const barb = Math.floor((fx * 1.2 + fy * 2) * 2) % 2 === 0;
        return nx < -0.05 ? (barb ? '#ffffff' : '#eeeef4') : barb ? '#dcdce8' : '#c8c8d8';
      });
      p.line(4, 14, 11.5, 1.5, '#b8a888', 0.6);
      p.line(3, 15, 5, 12, '#8a7a5e', 0.8);
      break;
    }
    case 'tail':
      p.line(3, 4, 6, 9, '#e0a0a0', 1.4); p.line(6, 9, 11, 10, '#e0a0a0', 1.2); p.line(11, 10, 13, 13, '#d89090', 1);
      p.line(3.2, 4, 6, 8.6, '#f4c8c8', 0.5);
      break;
    case 'logs': {
      const bark = a === 'oak' ? '#7a5a2e' : a === 'willow' ? '#85816a' : '#8a6444';
      const wood = a === 'oak' ? '#e0b47a' : a === 'willow' ? '#e0d4ac' : '#e8c48c';
      const log = (x: number, y: number) => {
        p.rect(x - 3.5, y - 2, 7, 4, bark);
        p.rect(x - 3.5, y - 2, 7, 1, shade(bark, 0.3));
        p.rect(x - 3.5, y + 1.5, 7, 0.5, shade(bark, -0.3));
        for (const [dx, dy] of [[-2.5, -0.5], [-1, 0.5], [0.5, -0.5], [2, 0.5]]) p.line(x + dx, y + dy, x + dx + 1, y + dy, shade(bark, -0.25), 0.5);
        p.ellipse(x + 3.5, y, 1.6, 2.05, shade(bark, -0.2));
        p.ellipse(x + 3.5, y, 1.25, 1.65, (_x, _y, nx, ny) => { const r = Math.hypot(nx, ny); return r > 0.55 && r < 0.75 ? shade(wood, -0.18) : wood; });
        p.dot(x + 3.5, y, shade(wood, -0.35));
      };
      log(4.5, 12); log(11, 12.5); log(8, 8);
      break;
    }
    case 'plank':
      p.rect(3, 5, 10, 7, '#aa794b');
      p.rect(3, 5, 10, 1, '#d6aa73');
      p.rect(3, 11, 10, 1, '#785336');
      p.line(4, 7, 12, 7, '#8a603e', 0.5);
      p.line(5, 9.5, 11, 9.5, '#d6aa73', 0.5);
      break;
    case 'spider_silk':
      for (const [x, y] of [[5, 6], [8, 4], [11, 6], [5, 10], [8, 12], [11, 10]]) p.ellipse(x, y, 2.7, 2, '#ddd6c4');
      p.ellipse(8, 8, 4, 3.5, '#f4eee0');
      p.line(5, 7, 11, 9, '#c6bda8', 0.5);
      p.line(6, 10, 10, 6, '#c6bda8', 0.5);
      break;
    case 'woodland_mushroom':
      p.rect(6.5, 8, 3, 5, '#e8d8ba');
      p.ellipse(8, 7, 5, 3.4, '#a58462');
      p.ellipse(6.5, 5.8, 2, 0.8, '#d7bd98');
      p.line(4, 8.5, 12, 8.5, '#e8d8ba', 0.6);
      break;
    case 'ore': {
      const ore = C.ore[a] ?? '#888';
      p.ellipse(8, 9.5, 6.4, 5.2, (x, y, nx, ny) => {
        const facet = (Math.floor(x / 3) + Math.floor(y / 3)) % 2;
        const l = -nx * 0.6 - ny * 0.8;
        return l > 0.55 ? C.rock[2] : l > -0.2 ? (facet ? C.rock[1] : shade(C.rock[1], 0.08)) : C.rock[0];
      });
      for (const [x, y, r] of [[5.5, 8, 1.3], [9.5, 11, 1.1], [10.5, 7, 1.4], [6.5, 12, 0.9], [12, 10, 0.8]] as const) {
        p.ellipse(x, y, r, r * 0.9, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(ore, 0.45) : nx + ny > 0.5 ? shade(ore, -0.3) : ore));
        p.dot(x - r * 0.4, y - r * 0.4, '#ffffff');
      }
      break;
    }
    case 'fish': {
      const raw = b === 'raw';
      if (a === 'shrimp') {
        const body = raw ? '#e8907e' : '#e8663a', hi = shade(body, 0.4), lo = shade(body, -0.22);
        // a curled body of shell segments
        const seg: [number, number, number][] = [[11, 6, 2.4], [12, 8.6, 2.3], [11.2, 11, 2.1], [9, 12.4, 1.9], [6.6, 12.6, 1.6]];
        for (const [x, y, r] of seg) p.ellipse(x, y, r, r, (_x, _y, nx, ny) => (nx + ny < -0.5 ? hi : nx + ny > 0.6 ? lo : body));
        for (let i = 0; i < seg.length - 1; i++) p.dot((seg[i][0] + seg[i + 1][0]) / 2, (seg[i][1] + seg[i + 1][1]) / 2, lo);
        p.tri(5.5, 12.6, 2.5, 10.5, 3, 14.5, lo); // tail fan
        p.line(9.5, 4.5, 4, 2, lo, 0.5); p.line(10.5, 4.2, 6, 1, lo, 0.5); // antennae
        for (const x of [9, 10.5, 12]) p.line(x, 13.2, x - 1, 15, lo, 0.5); // legs
        p.dot(11.5, 5.5, '#2a1e18');
      } else {
        // raw colours per species: sardine blue, herring silver, trout olive with a pink stripe
        const rawCol: Record<string, [string, string, string]> = {
          herring: ['#b4c4d0', '#4a6a8a', '#f2f6f8'], trout: ['#a8a070', '#6a6a3e', '#f0e0c8'], salmon: ['#c8b0a8', '#6a6a7a', '#f8e0d8'],
        };
        const [rb, rk, rl] = rawCol[a] ?? ['#8aa8c4', '#5a7a9a', '#e4ecf2'];
        const body = raw ? rb : '#c08a52', back = raw ? rk : '#8a5a30', belly = raw ? rl : '#e8c890';
        p.tri(11.5, 8, 15, 4.5, 15, 11.5, back); // tail
        p.line(13, 6, 14.5, 8, shade(back, 0.2), 0.5); p.line(13, 10, 14.5, 8.5, shade(back, 0.2), 0.5);
        p.tri(5, 5.4, 9.5, 5.2, 7, 3, back); // dorsal fin
        p.ellipse(7, 8, 5.6, 3.3, (_x, _y, _nx, ny, fx, fy) => {
          if (ny > 0.35) return belly;
          const scale = (Math.floor(fx * 2) + Math.floor(fy * 2)) % 2 === 0 && ny > -0.6;
          return ny < -0.45 ? back : scale ? shade(body, -0.08) : body;
        });
        p.line(4, 6.2, 4.6, 9.5, shade(body, -0.3), 0.5); // gill
        p.dot(2.5, 7, '#ffffff'); p.dot(3, 7, '#1e1814'); p.dot(3, 7.5, '#1e1814');
        if (a === 'salmon') p.ellipse(7, 8.4, 3.6, 1.4, raw ? '#f0a088' : '#e88a5a'); // pink flesh showing
        if (a === 'trout') p.line(3.5, 8.2, 11.5, 8.2, raw ? '#e89a9a' : '#e8a070', 0.7); // the pink stripe (golden once cooked)
        if (raw && a === 'trout') { for (const [x, y] of [[6, 6.4], [8.5, 6.8], [10, 6.2], [7.2, 5.8]] as const) p.dot(x, y, '#3a3a22'); }
        if (!raw) for (const x of [6, 8.5]) p.line(x, 5.5, x + 1.6, 10, '#6a3a1a', 0.5); // grill marks
      }
      break;
    }
    case 'lobster': {
      const sh = a === 'raw' ? '#4a6a8a' : '#d8503a', hi = shade(sh, 0.4), lo = shade(sh, -0.3);
      const part = (x: number, y: number, rx: number, ry: number) => p.ellipse(x, y, rx, ry, (_x, _y, nx, ny) => (nx + ny < -0.5 ? hi : nx + ny > 0.6 ? lo : sh));
      for (const [x, y] of [[9, 10.5], [10.5, 12], [12, 13.2]] as const) part(x, y, 1.8, 1.5); // tail segments
      p.tri(12.5, 13.5, 15.5, 12.5, 14.5, 15.5, lo); // tail fan
      part(7, 8, 3, 2.4); // body
      part(3.2, 4, 2, 1.4); part(6.5, 2.8, 1.4, 2); // claws
      p.line(4.5, 6, 5.5, 7, lo, 0.8); p.line(6.5, 4.5, 6.8, 6, lo, 0.8);
      p.line(6, 6.5, 1, 9, lo, 0.4); p.line(7, 6.2, 2, 11, lo, 0.4); // feelers
      p.dot(6, 7, '#1e1612');
      break;
    }
    case 'rod':
      p.line(2, 14.5, 13, 2, '#8a6444', 0.9); p.line(2, 14.5, 5, 11, '#4a3424', 1.4); // rod and grip
      p.ellipse(5.5, 11.5, 1.3, 1.3, '#a8acb4'); // reel
      for (let t = 0; t <= 1; t += 0.02) p.dot(13 + t * 1.5, 2 + t * 10 + Math.sin(t * 3) * 0.6, '#e8e4d8'); // line
      if (a === 'fly') { p.line(14, 12, 15.5, 11, '#e8d070', 0.8); p.line(14, 12, 15.5, 13.2, '#c84a3a', 0.8); } // the feather fly
      else { p.ellipse(14.5, 12.5, 0.9, 1.1, '#d8503e'); p.dot(14.5, 11.9, '#ffffff'); } // float
      break;
    case 'bread':
      p.ellipse(8, 10, 6.5, 4, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#f0c880' : ny > 0.5 ? '#a8682e' : '#d89a50'));
      for (const x of [5, 8, 11]) p.line(x - 1, 8, x + 1, 9.5, '#f4dca0', 0.6);
      break;
    case 'egg':
      if (a === 'fried') {
        p.ellipse(8, 9, 6.5, 4.6, (_x, _y, nx, ny) => (nx + ny < -0.7 ? '#ffffff' : '#f2ece0'));
        p.ellipse(7.5, 8.5, 2.4, 2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ffe070' : '#f0b020'));
      } else p.ellipse(8, 9, 4.2, 5.4, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#f2d6b0' : ny > 0.5 ? '#a8704a' : '#d0a074'));
      break;
    case 'milk':
      p.rect(4.5, 5, 7, 9.5, '#e8e4dc'); p.rect(4.5, 5, 7, 2.5, '#fbfaf6'); p.rect(10, 5, 1.5, 9.5, '#c8c4bc');
      p.ellipse(8, 5, 3.5, 1.2, '#ffffff'); p.tri(4.5, 5, 3, 4, 4.5, 6.5, '#e8e4dc'); // lip
      p.line(11.5, 7, 13.5, 8.5, '#a8a49c', 0.7); p.line(13.5, 8.5, 11.5, 12, '#a8a49c', 0.7); // handle
      p.rect(4.5, 9, 5.5, 1, '#6a8ab0'); // a blue band
      break;
    case 'cake':
      p.rect(3, 8, 10, 6, '#e8b060'); p.rect(3, 8, 10, 1.5, '#fff0c8'); p.rect(3, 11, 10, 0.8, '#f0d890');
      p.ellipse(8, 8, 5, 1.6, '#ffe8b0'); p.ellipse(8, 6.5, 1.2, 1, '#d8402e'); p.dot(7.7, 6.2, '#ffffff');
      for (const x of [4, 7, 10]) p.line(x, 9, x + 0.5, 11, '#d89a2e', 0.6); // honey drips
      break;
    case 'grain': {
      const gold = a === 'gold';
      if (gold) p.ellipse(8, 7, 7, 7, '#ffe8a040');
      for (let i = 0; i < 5; i++) {
        const x = 5 + i * 1.6;
        p.line(8, 15, x, 4, gold ? '#e8b848' : '#c8a050', 0.5);
        p.ellipse(x, 4.5, 0.9, 2.2, (_x, _y, nx) => (nx < 0 ? (gold ? '#fff0a0' : '#f6d878') : gold ? '#f0b830' : '#d8a840'));
      }
      p.rect(6.5, 10, 3, 1.2, gold ? '#c8402c' : '#8a5a2e');
      if (gold) for (const [x, y] of [[3, 3], [13, 5], [12, 1.5]] as const) p.dot(x, y, '#fffbe0');
      break;
    }
    case 'flour': // a little tied sack, dusted white
      p.ellipse(8, 10.5, 5.2, 4.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#fbf6ea' : nx > 0.5 || ny > 0.6 ? '#cfc3a8' : '#ece4d0'));
      p.rect(6.4, 4.5, 3.2, 2.5, '#e6dcc6'); p.ellipse(8, 4.2, 2.4, 1.1, '#f4eee0');
      p.rect(6, 6.3, 4, 0.9, '#a8784a'); // the tie
      for (const [x, y] of [[4, 14.5], [12.5, 14.2], [3, 13.6]] as const) p.dot(x, y, '#fbf8f0');
      break;
    case 'pie': { // raw: pale crust; whole: golden with vents; half: a cut wedge showing the beef
      const raw = a === 'raw', half = a === 'half';
      const crust = raw ? '#ead6a8' : '#d89a4a', crustL = raw ? '#f6ead0' : '#f0c47a', crustD = raw ? '#c8b080' : '#a8682e';
      p.ellipse(8, 11.5, 6.6, 3, '#b8b8c0'); // the tin
      p.ellipse(8, 10, 6.2, 3.6, (x, _y, nx, ny) => {
        if (half && x > 8) return null;
        return nx + ny < -0.55 ? crustL : ny > 0.55 ? crustD : crust;
      });
      if (half) { p.rect(8, 7, 1.2, 5.8, '#8a4a2a'); p.rect(8, 7, 1.2, 1, crustL); p.dot(8.6, 9.5, '#b8683a'); }
      else for (const [x, y] of [[6, 9], [8.5, 8.4], [10.5, 9.6]] as const) p.line(x - 0.7, y, x + 0.7, y - 0.4, crustD, 0.5);
      for (let t = 0; t < Math.PI * 2; t += 0.45) { // crimped edge
        const x = 8 + Math.cos(t) * 6, y = 10 + Math.sin(t) * 3.4;
        if (!half || x <= 8.5) p.dot(x, y, crustL);
      }
      break;
    }
    case 'stalk': // a wheat stalk gone grey with rot
      p.line(8, 15, 9, 4, '#8a8a7e', 0.7);
      p.ellipse(9.2, 4.5, 1.2, 2.6, (_x, _y, nx) => (nx < 0 ? '#b8b6a8' : '#86847a'));
      p.line(8.5, 9, 11.5, 7, '#8a8a7e', 0.5); p.line(8.2, 11, 5.5, 9.5, '#8a8a7e', 0.5);
      for (const [x, y] of [[7.6, 13.5], [8.6, 12], [7.8, 15]] as const) p.ellipse(x, y, 1, 0.8, '#5a6a4a'); // mould
      break;
    case 'charm': // feathers bound to a bone with red thread, on a loop of cord
      for (let t = 0; t <= 1; t += 0.03) p.dot(8 + Math.sin(t * Math.PI * 2) * 4, 1.5 + t * 4 - Math.sin(t * Math.PI) * 1, '#8a6444');
      p.line(6, 7, 10, 12, '#f4ecd8', 1.4); p.ellipse(5.6, 6.6, 1.1, 1.1, '#fcf8ee'); p.ellipse(10.4, 12.4, 1.1, 1.1, '#fcf8ee');
      p.ellipse(5.5, 11, 1.3, 3.2, (_x, _y, nx) => (nx < 0 ? '#c88a4a' : '#9a6232'));
      p.ellipse(11, 7.5, 1.2, 3, (_x, _y, nx) => (nx < 0 ? '#f4ead8' : '#c8bca8'));
      p.rect(7.4, 8.6, 1.6, 1.2, '#d8402e');
      break;
    case 'mask': { // the chicken mask: white feathers, red comb and wattle, a yellow beak
      p.ellipse(8, 9, 5.8, 5.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : nx > 0.5 || ny > 0.6 ? '#d8d0c0' : '#f4eee2'));
      for (const x of [5.5, 8, 10.5]) p.ellipse(x, 3.6, 1.5, 1.9, '#e0503a');
      p.ellipse(8, 10.2, 1.8, 1.2, '#f0b430'); p.tri(6.4, 10, 9.6, 10, 8, 12.4, '#e09a20');
      p.ellipse(8, 13.2, 1, 1.3, '#d8402e');
      p.ellipse(5.6, 8, 0.9, 0.9, '#2a2420'); p.ellipse(10.4, 8, 0.9, 0.9, '#2a2420');
      p.dot(5.3, 7.7, '#ffffff'); p.dot(10.1, 7.7, '#ffffff');
      break;
    }
    case 'crown': // Grisk's crown: a bent drain cover, polished gold at the points
      p.ellipse(8, 12, 6, 2.6, (_x, _y, nx) => (nx < -0.3 ? '#a8a8a0' : nx > 0.4 ? '#6a6a64' : '#8a8a82'));
      for (const [x, h] of [[3.5, 5], [6, 7.5], [8.5, 8.5], [11, 7.5], [13, 5]] as const) {
        p.tri(x - 1.4, 11.5, x + 1.4, 11.5, x, 11.5 - h, (_x, _y) => (_x < x ? '#b8b8ae' : '#7a7a72'));
        p.ellipse(x, 11.6 - h, 0.9, 0.9, '#e8c048');
      }
      for (let x = 4; x <= 12; x += 2) p.rect(x, 11.4, 0.7, 1.8, '#5a5a54'); // the drain slots
      p.ellipse(8, 12.4, 1, 0.8, '#c84a3a');
      break;
    case 'ore_box':
      p.rect(2.5, 5, 11, 8, '#7a5a3a'); p.rect(2.5, 5, 11, 1.6, '#a07a4c'); p.rect(2.5, 11.6, 11, 1.4, '#5a3e26');
      p.rect(2.5, 8, 11, 1, '#4a4a48'); p.rect(7, 7, 2, 3, '#c8a040'); p.dot(8, 8.5, '#2c2a28');
      p.line(4, 5, 5, 2.5, '#6a5a46', 0.7); p.line(5, 2.5, 11, 2.5, '#6a5a46', 0.7); p.line(11, 2.5, 12, 5, '#6a5a46', 0.7);
      p.ellipse(5, 6.2, 1, 0.6, '#b8643e'); p.ellipse(10.5, 6.2, 1, 0.6, '#4a74c4'); // a little ore showing
      break;
    case 'miners_lamp':
      p.line(5, 5, 5, 2.5, '#6a5a46', 0.8); p.line(5, 2.5, 11, 2.5, '#6a5a46', 0.8); p.line(11, 2.5, 11, 5, '#6a5a46', 0.8);
      p.rect(4, 5, 8, 8, '#806b4e'); p.rect(5, 6, 6, 6, '#f4d57a'); p.rect(7.5, 7, 1, 4, '#e8903a');
      p.rect(4, 12, 8, 2, '#5a4a38'); p.line(8, 5, 8, 12, '#a08a60', 0.5);
      break;
    case 'lamp': { // an XP lamp: a little oil lamp with a spout, a handle and a flame
      const body = a === 'silver' ? '#b8c4d0' : '#d8a848';
      const flame = a === 'silver' ? '#8ad0ff' : '#ffb840';
      p.ellipse(7.5, 11, 5, 2.8, (_x, _y, nx, ny) => (nx + ny < -0.6 ? shade(body, 0.4) : ny > 0.45 ? shade(body, -0.35) : body));
      p.tri(11, 9.6, 11.5, 12, 15, 9, shade(body, -0.1)); // spout
      for (let t = 0; t <= 1; t += 0.05) p.dot(2.6 - Math.sin(t * Math.PI) * 2, 9.4 + t * 3, shade(body, -0.3)); // handle
      p.ellipse(7.5, 8.6, 2.2, 0.9, shade(body, 0.2)); p.rect(7, 7, 1, 1.6, shade(body, -0.2)); // lid and knob
      p.ellipse(14.6, 7.2, 0.9, 1.6, flame); p.dot(14.6, 7.6, '#fff8e0');
      p.rect(3.5, 13.6, 8, 0.8, shade(body, -0.45)); // foot
      break;
    }
    case 'tinderbox':
      p.rect(3, 6, 10, 7, '#8a6444'); p.rect(3, 6, 10, 1.5, '#a8805a'); p.rect(4, 8, 8, 4, '#5a4030');
      p.rect(9, 3, 4, 2, '#a8acb4'); p.dot(8, 4, '#f8d060'); p.dot(7, 3, '#f8a040');
      break;
    case 'bucket':
      p.rect(3.5, 6, 9, 8.5, '#a8784a'); p.rect(3.5, 6, 2, 8.5, '#c8986a'); p.rect(10.5, 6, 2, 8.5, '#8a5a32');
      for (const y of [7.5, 12.5]) p.rect(3.5, y, 9, 0.8, '#6a6a72');
      for (let t = 0; t <= 1; t += 0.04) p.dot(3.5 + t * 9, 6 - Math.sin(t * Math.PI) * 4, '#6a6a72');
      break;
    case 'jug':
      p.ellipse(8, 10, 5, 5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#e8a878' : nx + ny > 0.6 ? '#9a5a36' : '#c8784a'));
      p.rect(6, 2.5, 4, 3.5, '#c8784a'); p.rect(6, 2.5, 4, 1, '#e8a878');
      p.line(12.5, 6, 14, 8, '#9a5a36', 1); p.line(14, 8, 12.5, 12, '#9a5a36', 1);
      break;
    case 'silk':
      p.ellipse(8, 9, 6, 4.5, (_x, _y, nx, ny, fx) => (Math.sin(fx * 1.4) > 0.6 ? '#e8a8d8' : nx + ny < -0.5 ? '#f8d8f0' : '#c87ab8'));
      p.ellipse(8, 9, 1.6, 4.5, '#a85a98');
      break;
    case 'spice':
      p.tri(2, 13, 14, 13, 8, 4, '#e8dcc0'); p.tri(4, 13, 12, 13, 8, 7, '#d8502e');
      p.dot(7, 10, '#f0a040'); p.dot(9, 11, '#a83a1e'); p.line(8, 4, 8, 2, '#8a6a4a', 0.6);
      break;
    case 'gem': {
      const gem = a === 'emerald' ? '#3ac870' : '#4a6ae8';
      p.tri(4, 7, 12, 7, 8, 14, shade(gem, -0.25)); p.tri(5.5, 4, 10.5, 4, 8, 7, shade(gem, 0.3));
      p.tri(4, 7, 5.5, 4, 8, 7, gem); p.tri(12, 7, 10.5, 4, 8, 7, shade(gem, 0.1));
      p.dot(6.5, 5, '#ffffff');
      break;
    }
    case 'bait':
      p.ellipse(8, 11, 5.5, 3.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#b49870' : ny > 0.5 ? '#6a5236' : '#8a6e4a')); // tin of earth
      for (const [x0, y0, x1, y1] of [[4, 9, 8, 7], [8, 10, 12, 8.5], [6, 12, 10, 11]] as const) {
        p.line(x0, y0, (x0 + x1) / 2, y0 - 1.5, '#e89a8a', 0.9); p.line((x0 + x1) / 2, y0 - 1.5, x1, y1, '#e89a8a', 0.9);
      }
      break;
    case 'pot': {
      drawPot(p, 8, 9, 1.1);
      break;
    }
    case 'ale':
      p.rect(4, 4, 7, 10, '#8a5a32'); p.rect(4, 4, 2, 10, '#a8784a'); p.rect(10, 4, 1, 10, '#6a4224');
      for (const y of [6, 11]) p.rect(4, y, 7, 0.8, '#5a5a62');
      p.ellipse(7.5, 4, 3.6, 1.6, '#f4ead0'); p.ellipse(6, 3, 1.6, 1.2, '#fff8e8'); // foam
      p.line(11, 6, 13.5, 7, '#6a4224', 1); p.line(13.5, 7, 13.5, 11, '#6a4224', 1); p.line(13.5, 11, 11, 12, '#6a4224', 1); // handle
      break;
    case 'hunter_snare':
      p.line(3, 13, 12, 3, '#6a4a30', 1.4);
      p.ellipse(8, 9, 3.5, 4.5, '#d6c49c');
      p.ellipse(8, 9, 2.4, 3.4, '#6a7c54');
      p.line(11, 6, 13, 4, '#d6c49c', 0.8);
      break;
    case 'hunters_pouch':
      p.ellipse(8, 10, 4.5, 4.3, '#735239');
      p.ellipse(7.5, 9.5, 3.7, 3.6, '#a97c4e');
      p.rect(5, 4, 6, 3, '#6d7f4e');
      p.line(5, 6, 11, 6, '#d3b97d', 0.8);
      p.ellipse(8, 9, 1, 1, '#e4c978');
      break;
    case 'hare_pelt':
      p.ellipse(8, 9, 4.5, 5, '#947a60');
      p.ellipse(8, 8.5, 3.4, 4, '#c6ad89');
      p.line(5, 5, 3, 2, '#947a60', 1.5);
      p.line(10, 5, 13, 2, '#947a60', 1.5);
      p.line(5, 11, 3, 14, '#947a60', 1.5);
      p.line(11, 11, 13, 14, '#947a60', 1.5);
      break;
    case 'thread':
      p.rect(5, 3, 6, 1.5, '#a8784a'); p.rect(5, 12.5, 6, 1.5, '#a8784a');
      p.rect(5.5, 4.5, 5, 8, '#e8e0c8');
      for (let y = 5; y < 12.5; y += 1) p.line(5.5, y, 10.5, y + 0.5, '#c8bc9c', 0.4);
      for (let t = 0; t <= 1; t += 0.03) p.dot(10.5 + t * 4, 8 + Math.sin(t * 5) * 2, '#e8e0c8');
      break;
    case 'meat': {
      const raw = a === 'raw';
      const body = raw ? '#d8787a' : '#a8642e';
      p.line(10, 10, 14, 14, '#f0eadc', 1.5);
      for (const [x, y] of [[14.2, 13], [13, 14.6]] as const) p.ellipse(x, y, 1.2, 1.2, '#fcf8ee');
      p.ellipse(7, 7.5, 5.4, 4.6, (_x, _y, nx, ny, fx, fy) => {
        if (nx + ny < -0.75) return raw ? '#f6c0b8' : '#e8a858';
        if (raw && Math.abs(Math.sin(fx * 1.6 + fy * 0.6)) < 0.12) return '#f2d8cc'; // marbling
        return nx + ny > 0.7 ? shade(body, -0.25) : body;
      });
      if (!raw) { p.line(4, 6, 8, 3.5, '#6a3818', 0.5); p.line(5, 9, 10, 6, '#6a3818', 0.5); p.dot(5, 5, '#fff0c0'); }
      break;
    }
    case 'herb': {
      p.line(8, 15, 8, 6, '#3e7a32', 0.8);
      const leaf = (x: number, y: number, rx: number, ry: number) => {
        p.ellipse(x, y, rx, ry, (_x, _y, nx, ny) => (Math.abs(nx * 0.3 + ny) < 0.12 ? '#c8f098' : nx + ny < -0.3 ? '#8ad868' : nx + ny > 0.6 ? '#3e9a44' : '#5cbc52'));
      };
      leaf(4.5, 8.5, 3, 1.6); leaf(11.5, 7.5, 3, 1.6); leaf(8, 3.8, 1.8, 2.8); leaf(5.5, 12, 2.4, 1.3); leaf(10.5, 11.5, 2.4, 1.3);
      herbFlowers(p, a);
      break;
    }
    case 'berries': {
      p.line(8, 1.5, 9, 5, '#3e7a32', 0.6);
      p.ellipse(11, 3.5, 2.5, 1.2, '#5cbc52');
      for (const [x, y] of [[6, 9], [10.5, 9], [8.2, 12.5], [8.2, 6.2], [4.5, 12.5], [12, 12.5]] as const) {
        p.ellipse(x, y, 2.3, 2.3, (_x, _y, nx, ny) => (nx + ny < -0.8 ? '#ffd8e0' : nx + ny > 0.6 ? '#b01c3a' : '#e8304e'));
        p.dot(x - 0.8, y - 0.8, '#ffffff');
      }
      break;
    }
    case 'burnt':
      p.ellipse(8, 9, 5.5, 3.8, (_x, _y, nx, ny, fx, fy) => ((Math.floor(fx * 2) * 3 + Math.floor(fy * 2)) % 5 === 0 ? '#4a3a30' : nx + ny < -0.6 ? '#5a4a40' : '#2a2420'));
      for (const [x, y] of [[6, 8], [9.5, 10], [10, 7.5]] as const) p.dot(x, y, '#e8743a');
      p.line(7, 4.5, 6.5, 2.5, '#9a9aa0', 0.5); p.line(9.5, 4.5, 10, 2, '#b8b8c0', 0.5);
      break;
    default:
      return false;
  }
  return true;
}

registerIconDrawer(drawBasics);
