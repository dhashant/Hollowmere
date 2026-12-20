import { TICK_MS, TILE } from '../core/constants';
import { item } from '../data/items';
import type { Npc, Mob, WorldObject } from '../game/entities';
import type { Critter } from '../game/critters';
import type { Game } from '../game/game';
import type { Building, MapData } from '../data/maps/builder';
import { buildingArt, type BuildingArt } from './buildings';
import { iconCanvas } from './icons';
import { C } from './palette';
import { lh, lw } from './px';
import { canvasSurface, GroundLayer, type GroundStats } from './ground';
import { animatedScenery, door, isAnimated, sceneryAt } from './sprites';
import { type Drawable, DRIFTERS, type ClickMarker, buildCloudTexture } from './layers/shared';
import * as scenery from './layers/scenery';
import * as entities from './layers/entities';
import * as effects from './layers/effects';
import * as markers from './layers/markers';
import * as minimap from './layers/minimap';
import * as worldmap from './layers/worldmap';
export * from './layers/shared';

export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  ground!: GroundLayer;
  scale = 3;
  zoom = 0; // user adjustment added to the automatic scale
  dpr = 1;
  /** Camera top-left in world pixels. */
  camX = 0;
  camY = 0;
  marker: ClickMarker | null = null;
  /** CSS pixels covered by UI on the right; the camera centres the player in the remaining area. */
  insetRight = 0;
  insetSmooth = 0;

  doors: { x: number; y: number; orient: 'h' | 'v' }[] = [];
  clouds = buildCloudTexture();
  /** Houses seen from outside; `alpha` fades to 0 while the player is inside. */
  buildings: { b: Building; art: BuildingArt; alpha: number }[] = [];
  lastFrame = 0;
  /** The map the cached art below belongs to; when the game moves to another map, it's rebuilt. */
  loadedMap: MapData | null = null;
  /**
   * Ground per map id, most recent last. Only the current map keeps painted chunks; the others
   * keep just their map image, and only the last few maps are remembered.
   */
  layers = new Map<string, GroundLayer>();
  static readonly REMEMBERED_MAPS = 3;
  /** Milliseconds per frame for painting ground ahead of time. */
  static readonly GROUND_WORK_MS = 3;
  /** Milliseconds per frame for filling the map image while the world map is open. */
  static readonly MAP_WORK_MS = 12;
  /** When the world map was last drawn (it's open while this is recent). */
  worldMapAt = -Infinity;

  constructor(public canvas: HTMLCanvasElement, public game: Game) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.loadMap();
    this.resize();
  }

  /** Build (or fetch) the art for the game's current map: ground, houses, doors, and the minimap image. */
  loadMap() {
    const { map, world: w } = this.game;
    this.loadedMap = map;
    this.ground?.trim();
    const ground = this.layers.get(map.id) ?? new GroundLayer(w, canvasSurface);
    this.layers.delete(map.id);
    this.layers.set(map.id, ground);
    for (const id of this.layers.keys()) if (this.layers.size > Renderer.REMEMBERED_MAPS) this.layers.delete(id);
    this.ground = ground;
    this.buildings = (map.buildings ?? []).map((b) => ({ b, art: buildingArt(b), alpha: 1 }));
    this.doors = [];
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) {
      if (w.tile(x, y) !== 'D') continue;
      this.doors.push({ x, y, orient: w.tile(x - 1, y) === '#' || w.tile(x + 1, y) === '#' ? 'h' : 'v' });
    }
    this.mapArt = null;
    this.mapFlat = null;
    this.chartArt = null;
  }

  /**
   * Match the canvas backing store to its on-screen size. The canvas is always stretched over the
   * whole screen by CSS, so even if iOS reports a stale size mid-rotation nothing shows through;
   * `render` re-checks the size every frame and fixes it as soon as the real size is known.
   */
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = this.canvas.clientWidth || window.innerWidth, ch = this.canvas.clientHeight || window.innerHeight;
    const w = Math.floor(cw * this.dpr);
    const h = Math.floor(ch * this.dpr);
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    // Aim for ~13 tiles of vertical view, always an integer scale for crisp pixels.
    const auto = Math.max(2, Math.round(h / (TILE * 13)));
    this.scale = Math.max(1, auto + this.zoom);
    this.ctx.imageSmoothingEnabled = false;
  }

  setZoom(delta: number) {
    this.zoom = Math.max(-3, Math.min(4, this.zoom + delta));
    this.resize();
  }

  /** Interpolated world-pixel position of a mob's tile origin. */
  mobPos(m: { x: number; y: number; px: number; py: number }, t: number) {
    return { x: (m.px + (m.x - m.px) * t) * TILE, y: (m.py + (m.y - m.py) * t) * TILE };
  }

  screenToWorld(clientX: number, clientY: number) {
    return { x: (clientX * this.dpr) / this.scale + this.camX, y: (clientY * this.dpr) / this.scale + this.camY };
  }

  screenToTile(clientX: number, clientY: number) {
    const w = this.screenToWorld(clientX, clientY);
    return { x: Math.floor(w.x / TILE), y: Math.floor(w.y / TILE) };
  }

  /** NPC whose drawn body is closest to a screen point (finger-friendly hit testing). */
  npcNear(clientX: number, clientY: number, t: number, radius = 11): Npc | null {
    const w = this.screenToWorld(clientX, clientY);
    let best: Npc | null = null;
    let bestD = radius;
    for (const n of this.game.npcs) {
      if (n.dead) continue;
      const p = this.mobPos(n, t);
      const d = Math.hypot(p.x + TILE / 2 - w.x, p.y + TILE / 2 - w.y);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  sx(wx: number) { return Math.round((wx - this.camX) * this.scale); }
  sy(wy: number) { return Math.round((wy - this.camY) * this.scale); }

  blit(img: HTMLCanvasElement, wx: number, wy: number) {
    this.ctx.drawImage(img, this.sx(wx), this.sy(wy), Math.round(lw(img) * this.scale), Math.round(lh(img) * this.scale));
  }

  /** Draw a sprite anchored bottom-centre on the tile at world-pixel (tx, ty). */
  blitOnTile(img: HTMLCanvasElement, wx: number, wy: number, lift = 0) {
    this.blit(img, wx + TILE / 2 - lw(img) / 2, wy + TILE - lh(img) - lift);
  }

  render(now: number, t: number) {
    const { ctx, game } = this;
    if (game.map !== this.loadedMap) this.loadMap();
    const p = game.player;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (Math.floor(this.canvas.clientWidth * dpr) !== this.canvas.width || Math.floor(this.canvas.clientHeight * dpr) !== this.canvas.height) this.resize();
    const W = this.canvas.width, H = this.canvas.height;
    const viewW = W / this.scale, viewH = H / this.scale;
    const pp = this.mobPos(p, t);
    this.insetSmooth += (this.insetRight - this.insetSmooth) * 0.2;
    const visibleW = viewW - (this.insetSmooth * this.dpr) / this.scale;
    this.camX = pp.x + TILE / 2 - visibleW / 2;
    this.camY = pp.y + TILE / 2 - viewH / 2 + this.quake(t, now);

    // Background (deep sea, or the map's own backdrop), then ground.
    ctx.fillStyle = game.map.backdrop ?? C.waterDeep;
    ctx.fillRect(0, 0, W, H);
    const gx0 = Math.floor(this.camX), gy0 = Math.floor(this.camY);
    const gx1 = Math.ceil(this.camX + viewW) + 1, gy1 = Math.ceil(this.camY + viewH) + 1;
    this.ground.draw(gx0, gy0, gx1, gy1, Math.floor(now / TICK_MS), (img, sx, sy, sw, sh, wx, wy) => {
      ctx.drawImage(img, sx, sy, sw, sh, this.sx(wx), this.sy(wy), sw * this.scale, sh * this.scale);
    });

    const inView = (x: number, y: number, m = 3) =>
      x * TILE > this.camX - m * TILE && x * TILE < this.camX + viewW + m * TILE && y * TILE > this.camY - m * TILE && y * TILE < this.camY + viewH + m * TILE;
    // The objects in view, looked up tile by tile (the mainland holds thousands; the view a few hundred).
    const inSight: WorldObject[] = [];
    {
      const world = game.world, m = 4;
      const tx0 = Math.max(0, Math.floor(this.camX / TILE) - m), tx1 = Math.min(world.width - 1, Math.ceil((this.camX + viewW) / TILE) + m);
      const ty0 = Math.max(0, Math.floor(this.camY / TILE) - m), ty1 = Math.min(world.height - 1, Math.ceil((this.camY + viewH) / TILE) + m);
      for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const o = world.objects.get(y * world.width + x); if (o) inSight.push(o); }
    }

    this.drawFishJumps(now, viewW, viewH);

    // Flat furnishings (rugs), then ground items: under everything else
    for (const o of inSight) {
      if (!o.def.flat || !inView(o.x, o.y, 4)) continue;
      const img = sceneryAt(o.def.sprite, o.x, o.y);
      if (img) this.blit(img, o.x * TILE + (o.def.centre ? (TILE - lw(img)) / 2 : 0), o.y * TILE + (o.def.centre ? (TILE - lh(img)) / 2 : 0));
    }
    for (const gi of game.groundItems) {
      if (!inView(gi.x, gi.y)) continue;
      const icon = iconCanvas(item(gi.id).icon);
      ctx.globalAlpha = 1;
      this.blit(icon, gi.x * TILE, gi.y * TILE);
    }

    this.drawTelegraphs(t, now);
    this.drawTrueTiles();
    const focus = this.focusTarget();
    const glow = focus ? 0.8 + 0.2 * Math.sin(now / 260) : 0;
    this.drawFocus(focus, t, now);

    // Depth-sorted scenery + mobs
    const list: Drawable[] = [];
    for (const o of inSight) {
      if (o.def.flat || !inView(o.x, o.y)) continue;
      const wx = o.x * TILE + ((o.def.wide ?? 1) - 1) * TILE / 2, wy = o.y * TILE;
      if (o.def.sprite === 'fishing_spot') {
        list.push({ x: o.x, y: o.y - 0.5, draw: () => this.drawFishingSpot(wx, wy, now) });
        continue;
      }
      const img = isAnimated(o.def.sprite) ? animatedScenery(o.def.sprite, o.x, o.y, now) : sceneryAt(o.def.sprite, o.x, o.y);
      if (!img) continue;
      const big = lh(img) > 18;
      const drift = DRIFTERS[o.def.sprite];
      const lit = focus?.obj === o;
      list.push({ x: o.x, y: o.y, draw: () => {
        if (big) this.shadow(wx, wy, lw(img) * 0.8, 2);
        if (lit) this.blitGlow(img, wx, wy, 0, focus.color, glow);
        this.blitOnTile(img, wx, wy);
        if (drift) this.drawDrift(drift, wx, wy, lw(img), lh(img), o.x, o.y, now);
      } });
    }
    const near = (x: number, y: number) =>
      Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) <= 1 ||
      game.npcs.some((n) => !n.dead && Math.max(Math.abs(n.x - x), Math.abs(n.y - y)) <= 1);
    for (const d of this.doors) {
      if (!inView(d.x, d.y)) continue;
      const img = door(d.orient, near(d.x, d.y));
      list.push({ x: d.x, y: d.y - 0.6, draw: () => this.blit(img, d.x * TILE, d.y * TILE) });
    }
    for (const bd of this.buildings) {
      const { b } = bd;
      const inside = (p.x >= b.x + 1 && p.x <= b.x + b.w - 2 && p.y >= b.y + 1 && p.y <= b.y + b.h - 2) || (p.x === b.door.x && p.y === b.door.y);
      // timed fade (about a quarter of a second), so it always finishes even when frames are slow
      const step = Math.min(1, Math.max(0, now - this.lastFrame) / 250);
      bd.alpha = inside ? Math.max(0, bd.alpha - step) : Math.min(1, bd.alpha + step);
      if (bd.alpha < 0.02) continue;
      if (b.x + b.w < this.camX / TILE - 2 || b.x > (this.camX + viewW) / TILE + 2 || b.y + b.h < this.camY / TILE - 2 || b.y - 6 > (this.camY + viewH) / TILE + 2) continue;
      // Sorted on the south wall's row: anything north of it is behind the house, the doorway and south are in front.
      list.push({ x: b.x, y: b.y + b.h - 1, draw: () => this.drawBuilding(bd, near(b.door.x, b.door.y), now) });
    }
    for (const n of game.npcs) {
      if (n.dead || !inView(n.x, n.y)) continue;
      const pos = this.mobPos(n, t);
      const lit = focus?.npc === n ? focus.color : null;
      list.push({ x: pos.x / TILE, y: pos.y / TILE + 0.01, draw: () => this.drawNpc(n, pos.x, pos.y, t, lit, glow) });
    }
    for (const c of game.critters) {
      if (c.hidden || !inView(c.x, c.y)) continue;
      const pos = this.mobPos(c, t);
      list.push({ x: pos.x / TILE, y: pos.y / TILE + 0.005, draw: () => this.drawCritter(c, pos.x, pos.y, t, now) });
    }
    list.push({ x: pp.x / TILE, y: pp.y / TILE + 0.02, draw: () => this.drawPlayer(pp.x, pp.y, t, now) });
    this.lastFrame = now;
    list.sort((a, b) => a.y - b.y || a.x - b.x);
    for (const d of list) d.draw();
    this.drawProjectiles(t);
    if (game.map.dark) this.drawLanternLight(pp, now);
    else this.drawAtmosphere(now);

    // Overlays: HP bars and hit splats
    for (const n of game.npcs) if (!n.dead && inView(n.x, n.y)) this.drawCombatOverlay(n, this.mobPos(n, t));
    this.drawCombatOverlay(p, pp);
    this.drawActivity(pp, t);
    for (const n of game.npcs) if (!n.dead && inView(n.x, n.y)) this.drawBossCues(n, this.mobPos(n, t), now);
    this.drawBossBar();

    this.drawMarker(now);

    // Paint ground ahead of the player (and for the map image) in this frame's spare time. While
    // the world map is open the game view is hidden, so the map image gets a bigger share.
    const map = now - this.worldMapAt < 500 ? { x: this.wm.cx, y: this.wm.cy, ms: Renderer.MAP_WORK_MS } : undefined;
    this.ground.work(gx0, gy0, gx1, gy1, Renderer.GROUND_WORK_MS, map);
  }

  /** Ground cache figures, for the benchmark and the console. */
  groundStats(): GroundStats & { overlayBytes: number } {
    const o = this.mapArt;
    return { ...this.ground.stats(), overlayBytes: o ? o.width * o.height * 4 : 0 };
  }

  drawBuilding(bd: { art: BuildingArt; alpha: number }, open: boolean, now: number) { return scenery.drawBuilding(this, bd, open, now); }

  /** Soft cool contact shadow under a sprite. */
  shadow(wx: number, wy: number, w = 10, h = 2) { return entities.shadow(this, wx, wy, w, h); }

  /** Underground: darkness everywhere except a warm, gently flickering pool of light around the player. */
  drawLanternLight(pp: { x: number; y: number }, now: number) { return effects.drawLanternLight(this, pp, now); }

  /**
   * Big soft cloud shadows drifting slowly across the island, then a gentle sunlight grade (warm
   * from the upper left, cooler toward the lower right).
   */
  drawAtmosphere(now: number) { return effects.drawAtmosphere(this, now); }

  /**
   * Walk cycle: a stepping pose for the middle of each tile's move, alternating which leg steps
   * from tile to tile (frames 1 and 2), so walking toward or away from the camera reads clearly.
   */
  walkFrame(m: Mob, t: number): 0 | 1 | 2 { return entities.walkFrame(this, m, t); }

  /** Small lunge toward the facing direction just after an attack. */
  lunge(m: Mob) { return entities.lunge(this, m); }

  drawNpc(n: Npc, wx: number, wy: number, t: number, lit: string | null = null, glow = 0) { return entities.drawNpc(this, n, wx, wy, t, lit, glow); }

  /**
   * A critter (docs/10 §4.1): steps smoothly like any mob; fliers rise off their shadow as they
   * take off and settle as they land; hoverers bob; swimmers sit in the water with no shadow.
   */
  drawCritter(c: Critter, wx: number, wy: number, t: number, now: number) { return entities.drawCritter(this, c, wx, wy, t, now); }

  /** A few petals or leaves falling from a tree now and then, drifting east with the wind. */
  drawDrift(colors: [string, string], wx: number, wy: number, w: number, h: number, tx: number, ty: number, now: number) { return effects.drawDrift(this, colors, wx, wy, w, h, tx, ty, now); }

  /** Now and then a fish leaps from open water in view and drops back in a ring of ripples. */
  drawFishJumps(now: number, viewW: number, viewH: number) { return effects.drawFishJumps(this, now, viewW, viewH); }

  /** A one-colour copy of a sprite, cached per sprite and colour, for the focus outline. */
  silhouettes = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
  silhouette(img: HTMLCanvasElement, color: string): HTMLCanvasElement { return entities.silhouette(this, img, color); }

  /** Outline a sprite (drawn just before it) by stamping its silhouette one pixel out on each side. */
  blitGlow(img: HTMLCanvasElement, wx: number, wy: number, lift: number, color: string, alpha: number) { return entities.blitGlow(this, img, wx, wy, lift, color, alpha); }

  drawPlayer(wx: number, wy: number, t: number, now: number) { return entities.drawPlayer(this, wx, wy, t, now); }

  drawSparkles(wx: number, wy: number, now: number, colors: string[], count: number) { return entities.drawSparkles(this, wx, wy, now, colors, count); }

  drawFishingSpot(wx: number, wy: number, now: number) { return entities.drawFishingSpot(this, wx, wy, now); }

  /** Arrows and spells fly from the player to the target over one tick, in a shallow arc. */
  drawProjectiles(t: number) { return effects.drawProjectiles(this, t); }

  /**
   * Which pose a boss is in (docs/12 §1.3): its attack's wind-up pose, quivering, while a special
   * winds up; the strike pose for two ticks after it lands; slumped while dazed; calling after it
   * summons; snapping on an ordinary blow. Null when it just stands or walks.
   */
  bossPose(n: Npc, t: number, now: number): { pose: string; f: 0 | 1; dx: number } | null { return entities.bossPose(this, n, t, now); }

  /** How far a creature taller than a person stands above the usual overhead line (a boss). */
  headroom(m: Mob): number { return entities.headroom(this, m); }

  drawCombatOverlay(m: Mob, pos: { x: number; y: number }) { return effects.drawCombatOverlay(this, m, pos); }

  /**
   * A boss's wind-up: the tiles it is about to strike glow red and fill in from the middle as the
   * blow nears, so where to stand is readable at a glance (docs/08 system 6). The fill completes a
   * tick before the blow lands; that last tick is the dodge window (a step taken in it still gets
   * out, docs/12 §1.4), so the full tiles pulse fast and bright: now.
   */
  drawTelegraphs(t: number, now: number) { return effects.drawTelegraphs(this, t, now); }

  /**
   * In a boss fight only (elsewhere it's clutter): the player's true tile, where the game has them
   * now, outlined in cream, and the tile the next tick will move them to in gold with corner
   * brackets. A special lands on whoever stands on its tiles after that move, so these two show
   * whether a step will get out in time (tick dodging, docs/12 §1.4).
   */
  drawTrueTiles() { return effects.drawTrueTiles(this); }

  /**
   * Where a boss's special landed, for about a tick and a half (`age` in ticks): `quake` throws up
   * a shock ring, dust and cracks (and shakes the screen, see `quake`); `chomp` snaps a pair of
   * jaws shut over each tile.
   */
  drawImpact(hit: { atk: { anim: { impact: 'quake' | 'chomp' } }; tiles: { x: number; y: number }[] }, age: number) { return effects.drawImpact(this, hit, age); }

  /** The screen's shake while a `quake` lands: a few pixels, dying away over half a tick. */
  quake(t: number, now: number): number { return effects.quake(this, t, now); }

  /** Over a mob's head: what it is shouting, and for a boss the wind-up or dazed cue. */
  drawBossCues(n: Npc, pos: { x: number; y: number }, now: number) { return effects.drawBossCues(this, n, pos, now); }

  /** A speech bubble with its tail pointing down at (cx, bottom). Wraps to about 26 characters a line. */
  drawBubble(text: string, cx: number, bottom: number) { return markers.drawBubble(this, text, cx, bottom); }

  /** While a boss fight is on: its name and health across the top of the screen. */
  drawBossBar() { return effects.drawBossBar(this); }

  /**
   * While skilling: a small bar over the player's head that fills over each attempt (one swing of
   * the axe, one batch at the anvil) and starts again, with the skill's icon and a short label above it, so
   * it's always clear the character is still at it.
   */
  drawActivity(pos: { x: number; y: number }, t: number) { return entities.drawActivity(this, pos, t); }

  /** What the player is busy with: the creature they fight, the NPC or object they use or walk to, or the item they pick up. */
  focusTarget(): { npc?: Npc; obj?: WorldObject; x: number; y: number; color: string; hostile: boolean } | null { return markers.focusTarget(this); }

  /**
   * A soft ring on the ground under the focus target (the sprite itself gets an outline in the
   * depth-sorted pass), so it is easy to see what a tap or the action button is working on.
   */
  drawFocus(f: ReturnType<Renderer['focusTarget']>, t: number, now: number) { return markers.drawFocus(this, f, t, now); }

  drawMarker(now: number) { return markers.drawMarker(this, now); }

  // ───────────────────────────── maps ─────────────────────────────

  mapArt: HTMLCanvasElement | null = null;
  mapFlat: HTMLCanvasElement | null = null;
  chartArt: HTMLCanvasElement | null = null;
  /** Pixels per tile in the minimap's chart. */
  static readonly CHART_K = 4;

  /**
   * The minimap's chart: a clean, flat picture of the map at `CHART_K` px a tile, so it reads at a
   * glance. It shows land, water, sand, roads, walls, fences and hedges, with trees as plain canopy
   * dots and none of the small scenery. Buildings are drawn over it each frame (`drawMinimap`).
   */
  minimapChart(): HTMLCanvasElement { return minimap.minimapChart(this); }

  /**
   * One flat colour per tile, drawn under the map image so the parts the ground painter hasn't
   * reached yet show their land and water at once instead of the bare backdrop.
   */
  mapBase(): HTMLCanvasElement { return worldmap.mapBase(this); }

  /**
   * Scenery and houses (from outside) painted small and transparent, at the ground map image's
   * scale; the minimap and world map draw it over `ground.mapImage`.
   */
  mapOverlay(): HTMLCanvasElement { return worldmap.mapOverlay(this); }

  worldMapView = { s: 1, ox: 0, oy: 0, dpr: 1, W: 0, H: 0, fit: 1 };
  /** World map zoom (1 = the whole map fits) and the world pixel at the screen's centre. */
  wm = { zoom: 1, cx: 0, cy: 0 };
  static readonly WM_MAX_ZOOM = 8;

  /** Opens the world map zoomed in on the player. */
  worldMapReset(zoom = 2.5) { return worldmap.worldMapReset(this, zoom); }

  /** Zooms the world map by `factor`, keeping the point under (clientX, clientY) still. */
  worldMapZoom(cv: HTMLCanvasElement, factor: number, clientX: number, clientY: number) { return worldmap.worldMapZoom(this, cv, factor, clientX, clientY); }

  /** Pans the world map by a drag of (dx, dy) CSS pixels. */
  worldMapPan(dx: number, dy: number) { return worldmap.worldMapPan(this, dx, dy); }
  fog: { key: string; img: HTMLCanvasElement } | null = null;

  /**
   * The world map's fog over places the player hasn't seen: a soft parchment haze, drawn at
   * FOG_RES pixels per fog cell, blurred so its edges fade, and stretched over the map.
   */
  fogImage(): HTMLCanvasElement { return worldmap.fogImage(this); }

  /** Full-screen map of the whole island, with labelled landmarks, quest markers and you. */
  drawWorldMap(cv: HTMLCanvasElement, now: number) { return worldmap.drawWorldMap(this, cv, now); }

  worldMapToTile(cv: HTMLCanvasElement, clientX: number, clientY: number) { return worldmap.worldMapToTile(this, cv, clientX, clientY); }

  /** Tiles shown across the minimap's width. */
  static readonly MINIMAP_SPAN = 36;

  drawMinimap(mm: HTMLCanvasElement, t: number) { return minimap.drawMinimap(this, mm, t); }

  minimapToTile(mm: HTMLCanvasElement, clientX: number, clientY: number) { return minimap.minimapToTile(this, mm, clientX, clientY); }
}
