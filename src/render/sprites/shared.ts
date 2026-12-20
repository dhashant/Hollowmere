/** Sprites are drawn at double resolution: smooth curves, finer outlines and half-pixel detail. */
export const K = 2;

const cache = new Map<string, HTMLCanvasElement>();
export function cached(key: string, make: () => HTMLCanvasElement) {
  let c = cache.get(key);
  if (!c) { c = make(); cache.set(key, c); }
  return c;
}

/** Every scenery sprite by object id. Each category file in this folder registers its own. */
export const SCENERY: Record<string, () => HTMLCanvasElement> = {};
/** How many looks a piece of scenery has; each object picks one by where it stands. */
export const VARIANTS: Record<string, number> = {};

export function registerScenery(sprites: Record<string, () => HTMLCanvasElement>, variants: Record<string, number> = {}) {
  Object.assign(SCENERY, sprites);
  Object.assign(VARIANTS, variants);
}
