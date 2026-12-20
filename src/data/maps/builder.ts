import { TILE } from '../../core/constants';
import { hash2, mulberry32 } from '../../core/rng';

/**
 * Tile codes:
 *  ~ water   . grass   , flowers   : sand   = dirt path   s stone ground
 *  # wall    _ wood floor/planks   x fence   D doorway (walkable; drawn as a door that opens)
 *  c cliff: the rock face where the ground steps up to higher land (blocking; S11 elevation)
 */
export type TileCode = '~' | '.' | ',' | ':' | '=' | 's' | '#' | '_' | 'x' | 'D' | 'c' | 'w' | 'h';

export const BLOCKING_TILES = new Set<TileCode>(['~', '#', 'x', 'c', 'w', 'h']);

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
export type SignKind = 'mug' | 'fish' | 'sword' | 'axe' | 'candle' | 'pot' | 'sack' | 'map' | 'herb';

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
  | 'general' | 'arms' | 'woodshop' | 'ore' | 'fishmonger' | 'gems' | 'silk' | 'spice' | 'bakery' | 'chandler' | 'farm' | 'tavern' | 'glyphs' | 'herbs' | 'pottery' | 'maps';
export interface Landmark { x: number; y: number; kind: LandmarkKind; label: string }

/**
 * A way to another map. `object` links fire when the player uses the object on that tile (a trapdoor,
 * a ladder); `step` links fire when the player walks onto the tile (a doorway, a cave mouth).
 * The player arrives at (tx, ty) on map `to`.
 */
export interface MapLink { x: number; y: number; to: string; tx: number; ty: number; kind: 'object' | 'step'; text?: string }

/** What a smooth boundary is made of (`MapBuilder.boundary`). */
export type BoundaryKind = 'stone' | 'fence' | 'hedge' | 'picket';

/**
 * A dry-stone wall, a post-and-rail fence, a white picket fence or a hedgerow, drawn along its own smooth line rather
 * than tile by tile (the tiles under it block: `w`, `x`, `h`). `pts` holds samples under a pixel
 * apart, in world pixels, four numbers each: x, y, distance along the line (px), and 1 where it's
 * open (a gateway, water).
 * `box` bounds them: [x0, y0, x1, y1].
 */
export interface Boundary { kind: BoundaryKind; pts: number[]; box: [number, number, number, number] }

/** A stop on a townsperson's routine: where, how many ticks they stay, and what they carry there. */
export interface RouteStop { x: number; y: number; wait: number; carry?: 'crate' | 'sack' }
export interface TileArea { x: number; y: number; w: number; h: number }
export interface MapSpawn {
  x: number; y: number; npc: string;
  route?: RouteStop[];
  packId?: string;
  wanderArea?: TileArea;
}
export interface BossRoom { npc: string; x: number; y: number; w: number; h: number }

export interface MapData {
  id: string;
  name: string;
  width: number;
  height: number;
  tiles: TileCode[];
  objects: { x: number; y: number; id: string }[];
  spawns: MapSpawn[];
  bossRooms?: BossRoom[];
  /** Critters by habitat (`data/critters.ts`): never saved, ticked only near the player. */
  critters?: { x: number; y: number; id: string }[];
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
  /** Walls and fences drawn along smooth lines (see Boundary). */
  boundaries?: Boundary[];
  /**
   * How worn the ground is per tile (row-major, 0–1): trampled grass, bare earth and mud in the
   * towns and yards, where people, carts and animals go every day. Left out, nothing is worn.
   */
  wear?: Float32Array;
}

export class MapBuilder {
  tiles: TileCode[];
  objects = new Map<number, string>();
  spawns: MapSpawn[] = [];
  bossRooms: BossRoom[] = [];
  critters: { x: number; y: number; id: string }[] = [];
  buildings: Building[] = [];
  landmarks: Landmark[] = [];
  links: MapLink[] = [];
  /** Ground height per tile (see MapData.heights), in map coordinates; null until a map sets it. */
  heights: Float32Array | null = null;
  boundaries: Boundary[] = [];
  wear: Float32Array | null = null;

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

  bossRoom(npc: string, x: number, y: number, w: number, h: number) {
    this.bossRooms.push({ npc, x: x + this.ox, y: y + this.oy, w, h });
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

  /**
   * An enclosure round the tiles (x, y, w, h): a paddock, a graveyard, a hedged field. Laid out
   * the way people do it, not as a perfect rectangle: each corner a little off square, and on a
   * longer side a kink where the line was taken round a stone or a tree. `gates` stay open.
   */
  fence(x: number, y: number, w: number, h: number, gates: { x: number; y: number }[], kind: BoundaryKind = 'fence') {
    const X1 = x + w - 1, Y1 = y + h - 1, seed = x * 31 + y * 7;
    const j = (i: number) => (hash2(seed, i, 77) - 0.5) * 0.9; // a corner off square
    const corners: [number, number][] = [[x + j(0), y + j(1)], [X1 + j(2), y + j(3)], [X1 + j(4), Y1 + j(5)], [x + j(6), Y1 + j(7)]];
    // One longer side takes a kink outward, somewhere along its length.
    const side = Math.floor(hash2(seed, 8, 77) * 4), t = 0.3 + hash2(seed, 9, 77) * 0.4, out = 0.5 + hash2(seed, 10, 77) * 0.5;
    const [a, b] = [corners[side], corners[(side + 1) % 4]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const pts: [number, number][] = [...corners];
    if (len >= 7) {
      const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len; // the outward normal (corners run clockwise)
      pts.splice(side + 1, 0, [a[0] + (b[0] - a[0]) * t + nx * out, a[1] + (b[1] - a[1]) * t + ny * out]);
    }
    this.boundary(kind, pts, { closed: true, gates, gateObj: kind === 'picket' ? 'garden_gate' : 'field_gate' });
  }

  /** Spawns `npc` at (x, y), or on the nearest free tile (walkable, with nothing on it) within 3. */
  spawnNear(x: number, y: number, npc: string) {
    for (let r = 0; r <= 3; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const t = this.get(x + i, y + j);
      if (BLOCKING_TILES.has(t) || t === '#' || this.hasObj(x + i, y + j)) continue;
      this.spawn(x + i, y + j, npc);
      return;
    }
  }

  /**
   * Dresses a street or a yard: puts `id` at (x, y), or the nearest fitting tile within `reach`.
   * A prop never goes on a door's step, another object or where an NPC stands; it goes on open
   * ground, or on a road or cobbles too when `walkable` (litter, straw). Returns false if no tile
   * fitted.
   */
  prop(x: number, y: number, id: string, walkable = false, reach = 2) {
    const ok = (i: number, j: number) => {
      const t = this.get(i, j);
      if (!(t === '.' || t === ',' || t === 's' || t === ':' || (walkable && t === '='))) return false;
      if (this.hasObj(i, j) || this.spawns.some((s) => s.x === i + this.ox && s.y === j + this.oy)) return false;
      return ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.get(i + a, j + b) === 'D');
    };
    for (let r = 0; r <= reach; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r || !ok(x + i, y + j) || (id.endsWith('_long') && !ok(x + i + 1, y + j))) continue;
      this.obj(x + i, y + j, id);
      return true;
    }
    return false;
  }

  /**
   * Marks the ground in (x, y, w, h) as lived on: worn most along its roads, cobbles and doorways,
   * fading out over a few tiles, and lightly everywhere inside. `strength` scales it (a farmyard is
   * muddier than a market square). The worn values fade to nothing at the rectangle's edges.
   */
  wearArea(x: number, y: number, w: number, h: number, strength = 1) {
    if (!this.wear) this.wear = new Float32Array(this.width * this.height);
    const R = 5, dist = new Map<string, number>(), queue: [number, number][] = [];
    for (let j = y - R; j < y + h + R; j++) for (let i = x - R; i < x + w + R; i++) {
      const t = this.get(i, j);
      if (t === '=' || t === 's' || t === 'D') { dist.set(`${i},${j}`, 0); queue.push([i, j]); }
    }
    for (let q = 0; q < queue.length; q++) {
      const [i, j] = queue[q], d = dist.get(`${i},${j}`)!;
      if (d >= R) continue;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${i + di},${j + dj}`;
        if (!dist.has(k)) { dist.set(k, d + 1); queue.push([i + di, j + dj]); }
      }
    }
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (!this.inBounds(i, j)) continue;
      const edge = Math.min(1, (Math.min(i - x, x + w - 1 - i, j - y, y + h - 1 - j) + 1) / 3);
      const d = dist.get(`${i},${j}`) ?? R;
      const v = strength * edge * Math.max(0.22, 1 - d / 4.5);
      const k = (j + this.oy) * this.width + i + this.ox;
      this.wear[k] = Math.max(this.wear[k], Math.min(1, v));
    }
  }

  /**
   * A wall, fence or hedge through the corners `ctrl` (tile coordinates, a whole number being a
   * tile's centre; `closed` for a loop). Like a real one: a straight run from corner to corner,
   * with the slight waver of something built by hand (most in a hedge, least in a wall), and
   * crisp corners. With `smooth`, a Catmull-Rom curve instead. The tiles it crosses block, kept
   * 4-connected, on open ground only: water and buildings are left alone, and roads are left open
   * and returned (`road: true`) for the caller to gate. Where a road runs along the line, only the
   * first `roadRun` tiles of it stay open; the rest is built over. `gates` are kept open as well.
   * Returns the tiles it crossed, in order, in the caller's coordinates.
   */
  boundary(kind: BoundaryKind, ctrl: [number, number][], opts: { closed?: boolean; gates?: { x: number; y: number }[]; roadRun?: number; smooth?: boolean; gateObj?: string } = {}) {
    const { closed = false, gates = [], roadRun = Infinity, smooth = false, gateObj } = opts;
    const n = ctrl.length, segs = closed ? n : n - 1;
    const at = (i: number) => ctrl[closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))];
    const samples: number[] = [];
    const waver = kind === 'hedge' ? 0.3 : kind === 'stone' ? 0.1 : 0.16, seed = Math.floor(ctrl[0][0] * 13 + ctrl[0][1] * 7);
    let run = 0;
    for (let s = 0; s < segs; s++) {
      const [p0, p1, p2, p3] = [at(s - 1), at(s), at(s + 1), at(s + 2)];
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1], len = Math.hypot(dx, dy) || 1;
      const steps = Math.max(1, Math.ceil(len * 24));
      for (let k = s === 0 ? 0 : 1; k <= steps; k++) {
        const u = k / steps;
        if (smooth) {
          const u2 = u * u, u3 = u2 * u;
          const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (3 * b - a - 3 * c + d) * u3);
          samples.push(cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]));
          continue;
        }
        // Straight, with a slow sideways waver that is nil at the corners.
        const d = (run + u * len) / 2.5, i = Math.floor(d), f = d - i, e = f * f * (3 - 2 * f);
        const wv = ((hash2(i, 0, seed) + (hash2(i + 1, 0, seed) - hash2(i, 0, seed)) * e) * 2 - 1) * waver * Math.sin(Math.PI * u);
        samples.push(p1[0] + dx * u - (dy / len) * wv, p1[1] + dy * u + (dx / len) * wv);
      }
      run += len;
    }
    const SOFT: TileCode[] = ['.', ',', ':', 's'];
    const key = (x: number, y: number) => `${x},${y}`;
    const gateKeys = new Set(gates.map((g) => key(g.x, g.y)));
    const blocked = new Set<string>(), seen = new Set<string>();
    const chain: { x: number; y: number; road: boolean }[] = [];
    let roads = 0;
    const visit = (x: number, y: number) => {
      const k = key(x, y);
      if (seen.has(k)) return;
      seen.add(k);
      const t = this.get(x, y);
      if (gateKeys.has(k)) { this.unobj(x, y); this.set(x, y, '.'); if (gateObj) this.obj(x, y, gateObj); return; }
      const road = t === '=' || t === '_';
      if (road && ++roads <= roadRun) { chain.push({ x, y, road: true }); return; }
      if (!road) roads = 0;
      if (!road && !SOFT.includes(t)) return;
      this.unobj(x, y);
      this.set(x, y, kind === 'stone' ? 'w' : kind === 'hedge' ? 'h' : 'x');
      blocked.add(k);
      chain.push({ x, y, road: false });
    };
    let px = Number.NaN, py = Number.NaN;
    for (let i = 0; i < samples.length; i += 2) {
      const sx = samples[i], sy = samples[i + 1], tx = Math.round(sx), ty = Math.round(sy);
      if (tx === px && ty === py) continue;
      if (tx !== px && ty !== py && !Number.isNaN(px)) { // a diagonal step: fill the nearer corner
        const a = Math.hypot(tx - sx, py - sy), b = Math.hypot(px - sx, ty - sy);
        if (a <= b) visit(tx, py); else visit(px, ty);
      }
      visit(tx, ty);
      px = tx; py = ty;
    }
    // A gate the line only passed beside opens the nearest stretch of it instead.
    for (const g of gates) {
      if (seen.has(key(g.x, g.y))) continue;
      let best: { x: number; y: number } | null = null, bd = Infinity;
      for (const c of chain) { const d = Math.hypot(c.x - g.x, c.y - g.y); if (!c.road && d < bd) { bd = d; best = c; } }
      if (best && bd <= 1.5) {
        blocked.delete(key(best.x, best.y)); this.set(best.x, best.y, '.'); this.unobj(best.x, best.y);
        if (gateObj) this.obj(best.x, best.y, gateObj);
      }
    }
    {
      const pts: number[] = [];
      const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
      let dist = 0;
      for (let i = 0; i < samples.length; i += 2) {
        const sx = samples[i], sy = samples[i + 1];
        if (i) dist += Math.hypot(sx - samples[i - 2], sy - samples[i - 1]) * TILE;
        const wx = (sx + this.ox + 0.5) * TILE, wy = (sy + this.oy + 0.5) * TILE;
        pts.push(wx, wy, dist, blocked.has(key(Math.round(sx), Math.round(sy))) ? 0 : 1);
        box[0] = Math.min(box[0], wx); box[1] = Math.min(box[1], wy); box[2] = Math.max(box[2], wx); box[3] = Math.max(box[3], wy);
      }
      this.boundaries.push({ kind, pts, box });
    }
    return chain.filter((c) => c.road || blocked.has(key(c.x, c.y)));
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
  /**
   * Puts an object on a tile. A `_long` id (`table_long`, `ObjectDef.wide`) is furniture over two
   * tiles: its `_part` goes on the tile to the right, which must be free.
   */
  obj(x: number, y: number, id: string) {
    this.objects.set(this.key(x, y), id);
    if (id.endsWith('_long')) {
      if (this.hasObj(x + 1, y)) throw new Error(`${id} at ${x},${y}: the tile to its right is taken by ${this.objAt(x + 1, y)}`);
      this.objects.set(this.key(x + 1, y), `${id}_part`);
    }
  }
  hasObj(x: number, y: number) { return this.objects.has(this.key(x, y)); }
  objAt(x: number, y: number) { return this.objects.get(this.key(x, y)); }
  unobj(x: number, y: number) { this.objects.delete(this.key(x, y)); }
  /** A piece of furniture `n` tiles wide (`ObjectDef.wide`): the piece itself, then its parts to the right. */
  wide(x: number, y: number, id: string, n = 2) {
    this.objects.set(this.key(x, y), id);
    for (let i = 1; i < n; i++) this.objects.set(this.key(x + i, y), `${id}_part`);
  }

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

  /** A critter at (x, y) (`data/critters.ts`). */
  critter(x: number, y: number, id: string) { this.critters.push({ x: x + this.ox, y: y + this.oy, id }); }

  spawn(x: number, y: number, npc: string, count = 1, spread = 0, seed = 0,
    opts: { packId?: string; solo?: boolean; wanderArea?: TileArea } = {}) {
    const rng = mulberry32(seed + x * 31 + y);
    const packId = opts.solo ? undefined : opts.packId ?? (count > 1 ? `${npc}:${x + this.ox},${y + this.oy}` : undefined);
    const wanderArea = opts.wanderArea
      ? { ...opts.wanderArea, x: opts.wanderArea.x + this.ox, y: opts.wanderArea.y + this.oy }
      : undefined;
    for (let i = 0; i < count; i++) {
      const sx = x + (spread ? Math.round((rng() - 0.5) * 2 * spread) : 0);
      const sy = y + (spread ? Math.round((rng() - 0.5) * 2 * spread) : 0);
      this.spawns.push({
        x: sx + this.ox, y: sy + this.oy, npc,
        ...(packId ? { packId } : {}),
        ...(wanderArea ? { wanderArea } : {}),
      });
    }
  }

  /**
   * A townsperson with a routine (docs/10 §4.3): spawned at the first stop, then walks from stop to
   * stop, waiting `wait` ticks at each, round and round. `carry` is what they carry on the way to
   * that stop (a crate, a sack of flour).
   */
  walker(npc: string, stops: [number, number, number, RouteStop['carry']?][]) {
    const route = stops.map(([x, y, wait, carry]) => ({ x: x + this.ox, y: y + this.oy, wait, carry }));
    this.spawns.push({ x: route[0].x, y: route[0].y, npc, route });
  }

  build(id: string, name: string, playerStart: { x: number; y: number }, respawn: { x: number; y: number },
    extra: { backdrop?: string; dark?: boolean; homeArea?: MapData['homeArea']; fog?: boolean } = {}): MapData {
    return {
      id, name, width: this.width, height: this.height, tiles: this.tiles,
      objects: [...this.objects].map(([k, oid]) => ({ x: k % this.width, y: Math.floor(k / this.width), id: oid })),
      spawns: this.spawns, bossRooms: this.bossRooms, critters: this.critters, buildings: this.buildings, landmarks: this.landmarks, playerStart, respawn, links: this.links, ...extra,
      ...(this.heights ? { heights: this.heights } : {}),
      ...(this.boundaries.length ? { boundaries: this.boundaries } : {}),
      ...(this.wear ? { wear: this.wear } : {}),
    };
  }
}
