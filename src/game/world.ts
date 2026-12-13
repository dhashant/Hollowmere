import { BLOCKING_TILES, type MapData, type TileCode } from '../data/maps/builder';
import { OBJECTS } from '../data/objects';
import type { WorldObject } from './entities';

export class World {
  readonly width: number;
  readonly height: number;
  readonly tiles: TileCode[];
  readonly objects = new Map<number, WorldObject>();

  constructor(public map: MapData) {
    this.width = map.width;
    this.height = map.height;
    this.tiles = map.tiles;
    for (const o of map.objects) {
      const def = OBJECTS[o.id];
      if (!def) throw new Error(`Unknown object ${o.id}`);
      this.objects.set(this.key(o.x, o.y), { x: o.x, y: o.y, def, base: def, restoreAt: 0 });
    }
  }

  key(x: number, y: number) { return y * this.width + x; }
  inBounds(x: number, y: number) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  tile(x: number, y: number): TileCode { return this.inBounds(x, y) ? this.tiles[this.key(x, y)] : '~'; }
  objectAt(x: number, y: number) { return this.objects.get(this.key(x, y)); }

  walkable = (x: number, y: number): boolean => {
    if (!this.inBounds(x, y) || BLOCKING_TILES.has(this.tile(x, y))) return false;
    const o = this.objectAt(x, y);
    return !(o && o.def.blocks);
  };

  /** Nearest walkable tile to (x, y) without an object on it, searching outward in rings. */
  nearestFree(x: number, y: number): { x: number; y: number } {
    for (let r = 0; r < 20; r++) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        if (this.walkable(x + i, y + j) && !this.objectAt(x + i, y + j)) return { x: x + i, y: y + j };
      }
    }
    return { x, y };
  }
}
