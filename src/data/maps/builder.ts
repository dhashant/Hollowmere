import { hash2, mulberry32 } from '../../core/rng';

/**
 * Tile codes:
 *  ~ water   . grass   , flowers   : sand   = dirt path   s stone ground
 *  # wall    _ wood floor/planks   x fence   D doorway (walkable; drawn as a door that opens)
 */
export type TileCode = '~' | '.' | ',' | ':' | '=' | 's' | '#' | '_' | 'x' | 'D';

export const BLOCKING_TILES = new Set<TileCode>(['~', '#', 'x']);

/** Look of a building's roof and walls when seen from outside. */
export type BuildingStyle = 'terracotta' | 'slate' | 'thatch' | 'moss' | 'lighthouse';

/** A walled house: footprint in tiles, its (south-wall) door, and how it looks from outside. */
export interface Building {
  x: number; y: number; w: number; h: number;
  door: { x: number; y: number };
  style: BuildingStyle;
  chimney?: boolean;
}

/** Kinds of landmark shown with an icon on the minimap and world map. */
export type LandmarkKind =
  | 'bank' | 'cooking' | 'shrine' | 'lighthouse' | 'fishing' | 'mining' | 'woodcutting'
  | 'chickens' | 'combat' | 'agility' | 'wreck' | 'forage' | 'dock' | 'smithing' | 'crafting' | 'goats' | 'archery' | 'shop';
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
}

export class MapBuilder {
  tiles: TileCode[];
  objects = new Map<number, string>();
  spawns: { x: number; y: number; npc: string }[] = [];
  buildings: Building[] = [];
  landmarks: Landmark[] = [];
  links: MapLink[] = [];

  /** A way to another map (see MapLink). */
  link(x: number, y: number, to: string, tx: number, ty: number, kind: MapLink['kind'] = 'object', text?: string) {
    this.links.push({ x, y, to, tx, ty, kind, text });
  }

  landmark(x: number, y: number, kind: LandmarkKind, label: string) { this.landmarks.push({ x, y, kind, label }); }

  constructor(public width: number, public height: number, fill: TileCode) {
    this.tiles = new Array(width * height).fill(fill);
  }

  inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < this.width && y < this.height;
  get(x: number, y: number): TileCode { return this.inBounds(x, y) ? this.tiles[y * this.width + x] : '~'; }
  set(x: number, y: number, t: TileCode) { if (this.inBounds(x, y)) this.tiles[y * this.width + x] = t; }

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
  house(x: number, y: number, w: number, h: number, doorX: number, style: BuildingStyle = 'terracotta', chimney = false) {
    const door = { x: doorX, y: y + h - 1 };
    this.rect(x, y, w, h, '#');
    this.rect(x + 1, y + 1, w - 2, h - 2, '_');
    this.set(door.x, door.y, 'D');
    this.buildings.push({ x, y, w, h, door, style, chimney });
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

  /** Turn `from` tiles that touch `touching` into `to` (e.g. beaches). */
  edge(from: TileCode, touching: TileCode, to: TileCode, radius = 1) {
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
  }

  obj(x: number, y: number, id: string) { this.objects.set(y * this.width + x, id); }
  hasObj(x: number, y: number) { return this.objects.has(y * this.width + x); }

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
      this.spawns.push({ x: sx, y: sy, npc });
    }
  }

  build(id: string, name: string, playerStart: { x: number; y: number }, respawn: { x: number; y: number },
    extra: { backdrop?: string; dark?: boolean; homeArea?: MapData['homeArea']; fog?: boolean } = {}): MapData {
    return {
      id, name, width: this.width, height: this.height, tiles: this.tiles,
      objects: [...this.objects].map(([k, oid]) => ({ x: k % this.width, y: Math.floor(k / this.width), id: oid })),
      spawns: this.spawns, buildings: this.buildings, landmarks: this.landmarks, playerStart, respawn, links: this.links, ...extra,
    };
  }
}
