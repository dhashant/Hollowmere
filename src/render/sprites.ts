import { hash2 } from '../core/rng';
import { Px } from './px';
import { K, SCENERY, VARIANTS, cached } from './sprites/shared';

// Each category file in ./sprites registers its own scenery (self-registration): a new file there
// joins the game by being imported here, with no table to edit.
import.meta.glob('./sprites/*.ts', { eager: true });

/** Creatures moved to creatures.ts; re-exported so importers keep working. */
export { CREATURE_KINDS, creature, creatureSize, creatureTop } from './creatures';
export { CLUMP_KINDS } from './sprites/scenery';
import { doorSprite } from './sprites/scenery';
export { drawPot } from './sprites/furniture';
export { shieldOverlay, weaponOverlay } from './sprites/held';

/** The sprite for scenery `id` standing on tile (x, y): one of its variants, mirrored on some tiles. */
export function sceneryAt(id: string, x: number, y: number): HTMLCanvasElement | null {
  const n = VARIANTS[id];
  if (!n) return scenery(id);
  const v = Math.floor(hash2(x, y, 77) * n);
  return scenery(v ? `${id}#${v}` : id);
}

/** Scenery that moves (docs/10 §4.2): frames and milliseconds a frame. Each one keeps its own phase. */
const ANIMATED: Record<string, [number, number]> = { windmill: [8, 260], washing_line: [2, 480] };
export function isAnimated(id: string): boolean { return id in ANIMATED; }
export function animatedScenery(id: string, x: number, y: number, now: number): HTMLCanvasElement | null {
  const [n, ms] = ANIMATED[id];
  // the washing flaps in uneven gusts, not on a beat
  const t = id === 'washing_line' ? now / ms + Math.sin(now / 1700 + x) * 1.3 : now / ms;
  const f = Math.floor(t + hash2(x, y, 78) * n) % n;
  return scenery(f ? `${id}@${f}` : id);
}

export function scenery(id: string): HTMLCanvasElement | null {
  const make = SCENERY[id];
  return make ? cached(`sc|${id}`, make) : null;
}

/** What a townsperson carries in their arms on a routine (docs/10 §4.3): a crate or a sack of flour. */
export function carried(kind: 'crate' | 'sack'): HTMLCanvasElement {
  return cached(`carry|${kind}`, () => {
    const p = new Px(10, 9, K);
    if (kind === 'crate') {
      p.rect(1, 2, 8, 6.5, '#b07a44');
      p.rect(1, 2, 8, 1, '#cc9660'); // the lit top edge
      for (const y of [4.2, 6.3]) p.rect(1, y, 8, 0.5, '#8a5a30'); // planks
      for (const x of [1, 8.2]) p.rect(x, 2, 0.8, 6.5, '#7a4e2a'); // corner posts
      p.line(1.6, 7.8, 8.2, 2.6, '#9a6838', 0.4); // the brace
    } else {
      p.ellipse(5, 5.6, 3.8, 3.2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#f6eedc' : ny > 0.45 ? '#c8b894' : '#e6dac0'));
      p.ellipse(5, 2.4, 1.8, 1.2, '#e6dac0'); // the gathered neck
      p.rect(3.6, 2.6, 2.8, 0.6, '#a8885a'); // the tie
      p.rect(3.4, 5, 3.2, 1.4, '#b8c8d8'); // a miller's mark
    }
    p.softOutline(0.55);
    return p.done();
  });
}

export function door(orient: 'h' | 'v', open: boolean): HTMLCanvasElement {
  return cached(`door|${orient}|${open}`, () => doorSprite(orient, open));
}

