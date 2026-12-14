import { hash2, mulberry32 } from '../../core/rng';

/**
 * Tile codes:
 *  ~ water   . grass   , flowers   : sand   = dirt path   s stone ground
 *  # wall    _ wood floor/planks   x fence   D doorway (walkable; drawn as a door that opens)
 *  c cliff: the rock face where the ground steps up to higher land (blocking; S11 elevation)
 */
export type TileCode = '~' | '.' | ',' | ':' | '=' | 's' | '#' | '_' | 'x' | 'D' | 'c' | 'w';

export const BLOCKING_TILES = new Set<TileCode>(['~', '#', 'x', 'c', 'w']);

/** Look of a building's roof and walls when seen from outside. */
export type BuildingStyle = 'terracotta' | 'slate' | 'thatch' | 'moss' | 'lighthouse';

/**
 * What a building is, which decides its silhouette and details from outside: a chapel has a bell
 * tower and stained glass, a bank pilasters and a pediment, an inn a hanging sign and lit windows,
 * a shop awnings and a trade sign, a guard post banners, a tower its own crooked spire.
 * Left out, it's a cottage.
 */
export type BuildingKind = 'cottage' | 'chapel' | 'bank' | 'inn' | 'shop' | 'guard' | 'tower';
/** The picture on a hanging sign. */
export type SignKind = 'mug' | 'fish' | 'sword' | 'candle' | 'pot' | 'sack' | 'map' | 'herb';

/** A walled house: footprint in tiles, its (south-wall) door, and how it looks from outside. */
export interface Building {
  x: number; y: number; w: number; h: number;
  door: { x: number; y: number };
  style: BuildingStyle;
  chimney?: boolean;
  kind?: BuildingKind;
  sign?: SignKind;
}

/** Kinds of landmark shown with an icon on the minimap and world map. */
export type LandmarkKind =
  | 'bank' | 'cooking' | 'shrine' | 'lighthouse' | 'fishing' | 'mining' | 'woodcutting'
  | 'chickens' | 'combat' | 'agility' | 'wreck' | 'forage' | 'dock' | 'smithing' | 'crafting' | 'goats' | 'archery' | 'shop'
  // shops by what they trade (S11 polish), so the right merchant can be found from the map
  | 'general' | 'arms' | 'fishmonger' | 'gems' | 'silk' | 'spice' | 'bakery' | 'chandler' | 'farm' | 'tavern' | 'glyphs' | 'herbs' | 'pottery' | 'maps';
export interface Landmark { x: number; y: number; kind: LandmarkKind; label: string }

/**
 * A way to another map. `object` links fire when the player uses the object on that tile (a trapdoor,
 * a ladder); `step` links fire when the player walks onto the tile (a doorway, a cave mouth).
 * The player arrives at (tx, ty) on map `to`.
 */
export interface MapLink { x: number; y: number; to: string; tx: number; ty: number; kind: 'object' | 'step'; text?: string }

export interface MapData {
  id: string;
  name: string;
  width: number;
  height: number;
  tiles: TileCode[];
  objects: { x: number; y: number; id: string }[];
  spawns: { x: number; y: number; npc: string }[];
  buildings: Building[];
  landmarks: Landmark[];
  playerStart: { x: number; y: number };
  respawn: { x: number; y: number };
  links: MapLink[];
  /** Colour drawn beyond the map's edges (deep sea by default). */
  backdrop?: string;
  /** Underground: the renderer darkens everything away from the player. */
  dark?: boolean;
  /**
   * A town (Brindlewick): once the player walks into this rectangle, they respawn at this map's
   * `respawn` point instead of on the home map.
   */
  homeArea?: { x: number; y: number; w: number; h: number; name: string };
  /** The world map is fogged where the player hasn't been, until the map is charted (*The Unfinished Map*). */
  fog?: boolean;
  /**
   * Ground height per tile (row-major; 1 = about one cliff high). The ground painter shades slopes
   * from it, so hills and valleys read. Left out, the map is flat.
   */
  heights?: Float32Array;
}

export class MapBuilder {
  tiles: TileCode[];
  objects = new Map<number, string>();
  spawns: { x: number; y: number; npc: string }[] = [];
  buildings: Building[] = [];
  landmarks: Landmark[] = [];
  links: MapLink[] = [];
  /** Ground height per tile (see MapData.heights), in map coordinates; null until a map sets it. */
  heights: Float32Array | null = null;

  /**
   * Offset added to every coordinate passed to the builder's methods (see `shifted`). Methods that
   * call other methods pass their own (unshifted) coordinates on, so the shift applies once.
   */
  private ox = 0;
  private oy = 0;

  /** Runs `fn` with every coordinate shifted by (dx, dy): lays out a part of the map in its own coordinates. */
  shifted(dx: number, dy: number, fn: () => void) {
    const [ox, oy] = [this.ox, this.oy];
    this.ox += dx; this.oy += dy;
    try { fn(); } finally { this.ox = ox; this.oy = oy; }
  }

  /** A way to another map (see MapLink). The target (tx, ty) is on the other map, so it isn't shifted. */
  link(x: number, y: number, to: string, tx: number, ty: number, kind: MapLink['kind'] = 'object', text?: string) {
    this.links.push({ x: x + this.ox, y: y + this.oy, to, tx, ty, kind, text });
  }

  landmark(x: number, y: number, kind: LandmarkKind, label: string) { this.landmarks.push({ x: x + this.ox, y: y + this.oy, kind, label }); }

  constructor(public width: number, public height: number, fill: TileCode) {
    this.tiles = new Array(width * height).fill(fill);
  }

  inBounds = (x: number, y: number) => x + this.ox >= 0 && y + this.oy >= 0 && x + this.ox < this.width && y + this.oy < this.height;
  get(x: number, y: number): TileCode { return this.inBounds(x, y) ? this.tiles[(y + this.oy) * this.width + x + this.ox] : '~'; }
  set(x: number, y: number, t: TileCode) { if (this.inBounds(x, y)) this.tiles[(y + this.oy) * this.width + x + this.ox] = t; }

  /** Noisy ellipse, used for coastlines and terrain patches. */
  blob(cx: number, cy: number, rx: number, ry: number, t: TileCode, noise = 0.15, seed = 1, only?: TileCode[]) {
    for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++) {
      for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        const n = (hash2(x >> 1, y >> 1, seed) - 0.5) * 2 * noise + (hash2(x, y, seed + 7) - 0.5) * noise;
        if (d < 1 + n && (!only || only.includes(this.get(x, y)))) this.set(x, y, t);
      }
    }
  }

  rect(x: number, y: number, w: number, h: number, t: TileCode) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, t);
  }

  /**
   * Walled building with a wooden floor and one door tile. Doors go in the south wall: from
   * outside the house is drawn with a tall front and a roof, which fade away while you're inside.
   */
  house(x: number, y: number, w: number, h: number, doorX: number, style: BuildingStyle = 'terracotta', chimney = false,
    look: { kind?: BuildingKind; sign?: SignKind } = {}) {
    const door = { x: doorX, y: y + h - 1 };
    this.rect(x, y, w, h, '#');
    this.rect(x + 1, y + 1, w - 2, h - 2, '_');
    this.set(door.x, door.y, 'D');
    const { ox, oy } = this;
    this.buildings.push({ x: x + ox, y: y + oy, w, h, door: { x: door.x + ox, y: door.y + oy }, style, chimney, ...look });
  }

  fence(x: number, y: number, w: number, h: number, gates: { x: number; y: number }[]) {
    for (let i = x; i < x + w; i++) { this.set(i, y, 'x'); this.set(i, y + h - 1, 'x'); }
    for (let j = y; j < y + h; j++) { this.set(x, j, 'x'); this.set(x + w - 1, j, 'x'); }
    for (const g of gates) this.set(g.x, g.y, '.');
  }

  /** Thick line (path). */
  line(x0: number, y0: number, x1: number, y1: number, t: TileCode, width = 2, only?: TileCode[]) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    const stamp = (x: number, y: number) => {
      for (let j = 0; j < width; j++) for (let i = 0; i < width; i++) {
        if (!only || only.includes(this.get(x + i, y + j))) this.set(x + i, y + j, t);
      }
    };
    let px = x0, py = y0;
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / (steps || 1));
      const y = Math.round(y0 + ((y1 - y0) * s) / (steps || 1));
      // Keep paths 4-connected so diagonals don't become disconnected stair-steps.
      if (x !== px && y !== py) stamp(x, py);
      stamp(x, y);
      px = x; py = y;
    }
  }

  /** Turn `from` tiles that touch `touching` into `to` (e.g. beaches), over the whole map. */
  edge(from: TileCode, touching: TileCode, to: TileCode, radius = 1) {
    this.shifted(-this.ox, -this.oy, () => {
      const out = this.tiles.slice();
      for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== from) continue;
        let hit = false;
        for (let j = -radius; j <= radius && !hit; j++) for (let i = -radius; i <= radius; i++) {
          if (this.get(x + i, y + j) === touching) { hit = true; break; }
        }
        if (hit) out[y * this.width + x] = to;
      }
      this.tiles = out;
    });
  }

  private key(x: number, y: number) { return (y + this.oy) * this.width + x + this.ox; }
  obj(x: number, y: number, id: string) { this.objects.set(this.key(x, y), id); }
  hasObj(x: number, y: number) { return this.objects.has(this.key(x, y)); }
  objAt(x: number, y: number) { return this.objects.get(this.key(x, y)); }
  unobj(x: number, y: number) { this.objects.delete(this.key(x, y)); }

  /**
   * A winding road (or stream) through `points`: a smooth curve through them, with a gentle
   * wander, stamped `width` tiles wide on the tiles `only` allows. With `bridge`, water on the way
   * becomes planks.
   */
  curve(points: [number, number][], t: TileCode, width = 2, opts: { only?: TileCode[]; bridge?: boolean; wander?: number; seed?: number } = {}) {
    const { only, bridge = false, wander = 1.5, seed = 1 } = opts;
    const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
    let px = Math.round(points[0][0]), py = Math.round(points[0][1]), dist = 0;
    const stamp = (x: number, y: number) => {
      for (let j = 0; j < width; j++) for (let i = 0; i < width; i++) {
        const c = this.get(x + i, y + j);
        if (bridge && c === '~') this.set(x + i, y + j, '_');
        else if (!only || only.includes(c)) this.set(x + i, y + j, t);
      }
    };
    stamp(px, py);
    for (let s = 0; s < points.length - 1; s++) {
      const [p0, p1, p2, p3] = [at(s - 1), at(s), at(s + 1), at(s + 2)];
      const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 2);
      for (let k = 1; k <= steps; k++) {
        const u = k / steps, u2 = u * u, u3 = u2 * u;
        // Catmull-Rom through the points, plus a slow sideways wander
        const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (3 * b - a - 3 * c + d) * u3);
        let x = cr(p0[0], p1[0], p2[0], p3[0]), y = cr(p0[1], p1[1], p2[1], p3[1]);
        dist += 0.5;
        const dx = p2[0] - p1[0], dy = p2[1] - p1[1], len = Math.hypot(dx, dy) || 1;
        const w = (hash2(Math.floor(dist / 7), 0, seed) * 2 - 1) * (1 - (dist / 7) % 1) + (hash2(Math.floor(dist / 7) + 1, 0, seed) * 2 - 1) * ((dist / 7) % 1);
        const fade = Math.min(1, k / 6, (steps - k) / 6); // no wander at the points themselves
        x += (-dy / len) * w * wander * fade; y += (dx / len) * w * wander * fade;
        const nx = Math.round(x), ny = Math.round(y);
        if (nx === px && ny === py) continue;
        if (nx !== px && ny !== py) stamp(nx, py); // keep it 4-connected
        stamp(nx, ny);
        px = nx; py = ny;
      }
    }
  }

  /** Randomly place objects on allowed tiles inside a rectangle, keeping a gap between them. */
  scatter(x: number, y: number, w: number, h: number, id: string | string[], count: number, seed: number, on: TileCode[] = ['.', ',']) {
    const rng = mulberry32(seed);
    let placed = 0, tries = 0;
    while (placed < count && tries++ < count * 40) {
      const px = x + Math.floor(rng() * w), py = y + Math.floor(rng() * h);
      if (!on.includes(this.get(px, py)) || this.hasObj(px, py)) continue;
      let crowded = false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.hasObj(px + i, py + j)) crowded = true;
      if (crowded) continue;
      this.obj(px, py, Array.isArray(id) ? id[Math.floor(rng() * id.length)] : id);
      placed++;
    }
  }

  spawn(x: number, y: number, npc: string, count = 1, spread = 0, seed = 0) {
    const rng = mulberry32(seed + x * 31 + y);
    for (let i = 0; i < count; i++) {
      const sx = x + (spread ? Math.round((rng() - 0.5) * 2 * spread) : 0);
      const sy = y + (spread ? Math.round((rng() - 0.5) * 2 * spread) : 0);
      this.spawns.push({ x: sx + this.ox, y: sy + this.oy, npc });
    }
  }

  build(id: string, name: string, playerStart: { x: number; y: number }, respawn: { x: number; y: number },
    extra: { backdrop?: string; dark?: boolean; homeArea?: MapData['homeArea']; fog?: boolean } = {}): MapData {
    return {
      id, name, width: this.width, height: this.height, tiles: this.tiles,
      objects: [...this.objects].map(([k, oid]) => ({ x: k % this.width, y: Math.floor(k / this.width), id: oid })),
      spawns: this.spawns, buildings: this.buildings, landmarks: this.landmarks, playerStart, respawn, links: this.links, ...extra,
      ...(this.heights ? { heights: this.heights } : {}),
    };
  }
}
