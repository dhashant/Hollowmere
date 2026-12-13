// Generates the PWA / home-screen icons as PNGs from a 16x16 pixel grid (no dependencies).
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PAL = {
  '.': [20, 16, 28], o: [10, 8, 14], s: [196, 204, 214], S: [236, 240, 246], h: [120, 72, 40],
  g: [228, 180, 60], r: [150, 40, 50], R: [196, 64, 70],
};
// A sword over a shield.
const GRID = [
  '................',
  '.............oo.',
  '............oSo.',
  '...oooooo..oSo..',
  '..oRRRRRRooSo...',
  '..oRRggRoSSo....',
  '..oRgRRoSSo.....',
  '..oRgRoSSoR.....',
  '..oRRoSsoRo.....',
  '..ohgoSoRRo.....',
  '...ogho.RRo.....',
  '..ohoorRRo......',
  '..oho.oRo.......',
  '..oo...o........',
  '................',
  '................',
];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size) {
  const scale = size / 16;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const ch = GRID[Math.floor(y / scale)][Math.floor(x / scale)] ?? '.';
      const [r, g, b] = PAL[ch] ?? PAL['.'];
      const i = y * (size * 3 + 1) + 1 + x * 3;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(out, { recursive: true });
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 176]]) {
  writeFileSync(join(out, name), png(size));
}
console.log('icons written to', out);
