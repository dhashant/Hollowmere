import { TICK_MS, TILE } from '../core/constants';
import { hash2 } from '../core/rng';
import { item } from '../data/items';
import { type Npc, Player, type Mob, type WorldObject } from '../game/entities';
import type { Critter } from '../game/critters';
import { FOG_CELL, type Game } from '../game/game';
import type { Building, MapData } from '../data/maps/builder';
import { buildingArt, doorLeaf, roofTones, type BuildingArt } from './buildings';
import { charSprite, type Gear } from './characters';
import { armourLook, iconCanvas, weaponLook } from './icons';
import { C } from './palette';
import { kOf, lh, lw } from './px';
import { canvasSurface, GroundLayer, type GroundStats } from './ground';
import { animatedScenery, carried, creature, creatureSize, creatureTop, door, isAnimated, sceneryAt, shieldOverlay, weaponOverlay } from './sprites';

interface Drawable { y: number; x: number; draw: () => void }

/** Worn gear drawn on the player's sprite and portrait. */
/** Fog pixels per fog cell on the world map (more = softer edges). */
const FOG_RES = 4;

/** Trees that shed now and then (docs/10 §4.2): petal or leaf colours, light then dark. */
const DRIFTERS: Record<string, [string, string]> = { cherry_tree: ['#fbd4e2', '#e89ab4'], willow: ['#b8d46a', '#7ea444'] };
/** How often a fish jumps somewhere in view: one chance per window. */
const FISH_MS = 1400;

export function playerGear(game: Game): Gear {
  const eq = game.player.equipment;
  const look = (id?: string) => (id ? armourLook(item(id)) : undefined);
  return {
    helm: look(eq.head), body: look(eq.body), legs: look(eq.legs), boots: look(eq.feet), hands: look(eq.hands), cape: look(eq.cape),
    armed: !!eq.weapon || undefined,
  };
}

export interface ClickMarker { x: number; y: number; color: string; time: number }

export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  private ground!: GroundLayer;
  scale = 3;
  zoom = 0; // user adjustment added to the automatic scale
  dpr = 1;
  /** Camera top-left in world pixels. */
  camX = 0;
  camY = 0;
  marker: ClickMarker | null = null;
  /** CSS pixels covered by UI on the right; the camera centres the player in the remaining area. */
  insetRight = 0;
  private insetSmooth = 0;

  private doors: { x: number; y: number; orient: 'h' | 'v' }[] = [];
  private clouds = buildCloudTexture();
  /** Houses seen from outside; `alpha` fades to 0 while the player is inside. */
  private buildings: { b: Building; art: BuildingArt; alpha: number }[] = [];
  private lastFrame = 0;
  /** The map the cached art below belongs to; when the game moves to another map, it's rebuilt. */
  private loadedMap: MapData | null = null;
  /**
   * Ground per map id, most recent last. Only the current map keeps painted chunks; the others
   * keep just their map image, and only the last few maps are remembered.
   */
  private layers = new Map<string, GroundLayer>();
  static readonly REMEMBERED_MAPS = 3;
  /** Milliseconds per frame for painting ground ahead of time. */
  static readonly GROUND_WORK_MS = 3;
  /** Milliseconds per frame for filling the map image while the world map is open. */
  static readonly MAP_WORK_MS = 12;
  /** When the world map was last drawn (it's open while this is recent). */
  private worldMapAt = -Infinity;

  constructor(public canvas: HTMLCanvasElement, public game: Game) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.loadMap();
    this.resize();
  }

  /** Build (or fetch) the art for the game's current map: ground, houses, doors, and the minimap image. */
  private loadMap() {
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
  private mobPos(m: { x: number; y: number; px: number; py: number }, t: number) {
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

  private sx(wx: number) { return Math.round((wx - this.camX) * this.scale); }
  private sy(wy: number) { return Math.round((wy - this.camY) * this.scale); }

  private blit(img: HTMLCanvasElement, wx: number, wy: number) {
    this.ctx.drawImage(img, this.sx(wx), this.sy(wy), Math.round(lw(img) * this.scale), Math.round(lh(img) * this.scale));
  }

  /** Draw a sprite anchored bottom-centre on the tile at world-pixel (tx, ty). */
  private blitOnTile(img: HTMLCanvasElement, wx: number, wy: number, lift = 0) {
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

  private drawBuilding(bd: { art: BuildingArt; alpha: number }, open: boolean, now: number) {
    const { ctx } = this;
    const a = bd.art;
    ctx.globalAlpha = bd.alpha;
    this.blit(a.canvas, a.ox, a.oy);
    if (!open) this.blit(doorLeaf(), a.doorX, a.doorY);
    if (a.smoke) {
      // lazy chimney smoke drifting off to the east
      for (let i = 0; i < 4; i++) {
        const ph = (now / 2800 + i / 4) % 1;
        const x = a.smoke.x + ph * 7 + Math.sin(ph * 5 + i) * 1.5;
        const y = a.smoke.y - ph * 24;
        ctx.globalAlpha = bd.alpha * 0.55 * (1 - ph) * Math.min(1, ph * 6);
        ctx.fillStyle = '#f6f2ea';
        ctx.beginPath();
        ctx.arc(this.sx(x), this.sy(y), (1.6 + ph * 3.4) * this.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Soft cool contact shadow under a sprite. */
  private shadow(wx: number, wy: number, w = 10, h = 2) {
    const { ctx } = this;
    ctx.fillStyle = C.shadow;
    ctx.beginPath();
    ctx.ellipse(this.sx(wx + TILE / 2), this.sy(wy + TILE - 2), (w / 2) * this.scale, h * this.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Underground: darkness everywhere except a warm, gently flickering pool of light around the player. */
  private drawLanternLight(pp: { x: number; y: number }, now: number) {
    const { ctx } = this;
    const W = this.canvas.width, H = this.canvas.height;
    const cx = this.sx(pp.x + TILE / 2), cy = this.sy(pp.y + TILE / 2);
    const r = (TILE * 4.2 + Math.sin(now / 310) * 0.6 + Math.sin(now / 127) * 0.3) * this.scale;
    const g = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.6);
    g.addColorStop(0, 'rgba(255, 196, 120, 0.10)');
    g.addColorStop(0.45, 'rgba(40, 26, 14, 0.18)');
    g.addColorStop(1, 'rgba(14, 10, 8, 0.78)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  /**
   * Big soft cloud shadows drifting slowly across the island, then a gentle sunlight grade (warm
   * from the upper left, cooler toward the lower right).
   */
  private drawAtmosphere(now: number) {
    const { ctx } = this;
    const W = this.canvas.width, H = this.canvas.height;
    const CS = 10; // world pixels per cloud-texture pixel
    const size = this.clouds.width * CS;
    const t = now / 1000;
    const ox = (((this.camX + t * 2.4) % size) + size) % size;
    const oy = (((this.camY + t * 1.1) % size) + size) % size;
    const step = size * this.scale;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (let sy = -oy * this.scale; sy < H; sy += step) {
      for (let sx = -ox * this.scale; sx < W; sx += step) ctx.drawImage(this.clouds, Math.floor(sx), Math.floor(sy), Math.ceil(step) + 1, Math.ceil(step) + 1);
    }
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(255, 236, 190, 0.10)');
    g.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    g.addColorStop(1, 'rgba(40, 60, 100, 0.10)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
  }

  /**
   * Walk cycle: a stepping pose for the middle of each tile's move, alternating which leg steps
   * from tile to tile (frames 1 and 2), so walking toward or away from the camera reads clearly.
   */
  private walkFrame(m: Mob, t: number): 0 | 1 | 2 {
    const moving = m.x !== m.px || m.y !== m.py;
    if (!moving || t <= 0.12 || t >= 0.88) return 0;
    return ((m.x + m.y) & 1) === 0 ? 1 : 2;
  }

  /** Small lunge toward the facing direction just after an attack. */
  private lunge(m: Mob) {
    const since = this.game.tickCount - m.lastAttackTick;
    // skilling attempts (each axe swing, hammer blow, cast of the net) nudge the player the same way
    const acted = m instanceof Player && this.game.tickCount === m.lastActionTick;
    if (since !== 0 && !acted) return { dx: 0, dy: 0 };
    const d = 2;
    return { dx: m.facing === 'left' ? -d : m.facing === 'right' ? d : 0, dy: m.facing === 'up' ? -d : m.facing === 'down' ? d : 0 };
  }

  private drawNpc(n: Npc, wx: number, wy: number, t: number, lit: string | null = null, glow = 0) {
    const f = this.walkFrame(n, t);
    const l = this.lunge(n);
    const sprite = n.def.sprite;
    if (sprite !== 'humanoid') {
      this.shadow(wx, wy, Math.max(9, creatureSize(sprite)[0] * 0.4));
      const bp = this.bossPose(n, t, performance.now());
      const img = creature(sprite, n.facing, bp ? bp.f : f ? 1 : 0, bp?.pose);
      const sx = (bp?.dx ?? 0) * (n.facing === 'left' ? -1 : 1);
      if (lit) this.blitGlow(img, wx + l.dx + sx, wy + l.dy, 0, lit, glow);
      this.blitOnTile(img, wx + l.dx + sx, wy + l.dy);
      return;
    }
    this.shadow(wx, wy);
    if (!n.def.look) return;
    const img = charSprite(n.def.look, n.facing, f);
    // a load held at the chest: in front of the body, or behind it when walking away
    const load = n.carry ? carried(n.carry) : null;
    const side = n.facing === 'left' ? -2 : n.facing === 'right' ? 2 : 0;
    const drawLoad = () => load && this.blit(load, wx + TILE / 2 - lw(load) / 2 + side, wy + 4 - (f ? 1 : 0));
    if (n.facing === 'up') drawLoad();
    if (lit) this.blitGlow(img, wx + l.dx, wy + l.dy, f ? 2 : 1, lit, glow);
    this.blitOnTile(img, wx + l.dx, wy + l.dy, f ? 2 : 1);
    if (n.facing !== 'up') drawLoad();
  }

  /**
   * A critter (docs/10 §4.1): steps smoothly like any mob; fliers rise off their shadow as they
   * take off and settle as they land; hoverers bob; swimmers sit in the water with no shadow.
   */
  private drawCritter(c: Critter, wx: number, wy: number, t: number, now: number) {
    const d = c.def;
    const moving = c.x !== c.px || c.y !== c.py;
    const tick = this.game.tickCount;
    let lift: number;
    if (d.hover) lift = 6 + Math.sin(now / 240 + c.home.x * 1.7 + c.home.y) * 1.5;
    else lift = (c.airPrev + (c.air - c.airPrev) * t) * 12;
    let pose = c.pose;
    if (moving && pose === 'idle') {
      if (d.sprite === 'deer' && c.busyUntil > tick) pose = 'bound';
      else if (d.sprite === 'rabbit') pose = 'hop';
    }
    // wings always beat in the air; walkers step only while moving; a seal shows its bark
    let frame: 0 | 1 = 0;
    if (d.hover || lift > 0.5) frame = Math.floor(now / 110 + c.home.x) % 2 ? 1 : 0;
    else if (c.callUntil > tick) frame = 1;
    else if (moving && t > 0.12 && t < 0.88) frame = 1;
    const [w] = creatureSize(d.sprite);
    if (pose !== 'swim') this.shadow(wx, wy, Math.max(4, w * 0.45) * (lift > 0.5 ? 0.7 : 1), lift > 0.5 ? 1.2 : 1.6);
    const img = creature(d.sprite, c.facing, frame, pose);
    this.blitOnTile(img, wx, wy, lift);
  }

  /** A few petals or leaves falling from a tree now and then, drifting east with the wind. */
  private drawDrift(colors: [string, string], wx: number, wy: number, w: number, h: number, tx: number, ty: number, now: number) {
    const { ctx } = this;
    const left = wx + TILE / 2 - w / 2, top = wy + TILE - h;
    for (let i = 0; i < 3; i++) {
      const seed = hash2(tx * 3 + i, ty, 91);
      const ph = (now / 5600 + seed) % 1;
      if (ph > 0.55) continue; // resting between falls
      const k = ph / 0.55;
      const x0 = left + w * (0.2 + 0.6 * hash2(tx, ty * 3 + i, 92)), y0 = top + h * (0.2 + 0.3 * seed);
      const x = x0 + k * 9 + Math.sin(k * 9 + i) * 2.2, y = y0 + k * (wy + TILE - 2 - y0);
      ctx.globalAlpha = Math.min(1, (1 - k) * 4);
      ctx.fillStyle = Math.sin(k * 14 + i) > 0 ? colors[0] : colors[1]; // turning over as it falls
      ctx.fillRect(this.sx(x), this.sy(y), 1.5 * this.scale, 1 * this.scale);
    }
    ctx.globalAlpha = 1;
  }

  /** Now and then a fish leaps from open water in view and drops back in a ring of ripples. */
  private drawFishJumps(now: number, viewW: number, viewH: number) {
    const { ctx } = this;
    const world = this.game.world;
    if (this.game.map.dark) return;
    const tw = Math.ceil(viewW / TILE), th = Math.ceil(viewH / TILE);
    const win = Math.floor(now / FISH_MS), ph = (now % FISH_MS) / FISH_MS;
    for (let i = 0; i < 2; i++) {
      if (hash2(win, i, 95) > 0.5) continue;
      const x = Math.floor(this.camX / TILE) + Math.floor(hash2(win, i, 96) * tw);
      const y = Math.floor(this.camY / TILE) + Math.floor(hash2(win, i, 97) * th);
      // open water only: water all round, so it never jumps out of a bank
      let open = true;
      for (let j = -1; j <= 1 && open; j++) for (let k = -1; k <= 1; k++) if (world.tile(x + k, y + j) !== '~') { open = false; break; }
      if (!open) continue;
      const cx = x * TILE + TILE / 2, cy = y * TILE + TILE / 2, dir = hash2(win, i, 98) < 0.5 ? -1 : 1;
      ctx.strokeStyle = '#eaf6ff';
      ctx.lineWidth = Math.max(1, this.scale * 0.6);
      for (const [start, x0] of [[0, -4], [0.32, 4]] as const) { // rings where it leaves and where it lands
        const r = (ph - start) / 0.6;
        if (r <= 0 || r >= 1) continue;
        ctx.globalAlpha = 0.7 * (1 - r);
        ctx.beginPath();
        ctx.ellipse(this.sx(cx + x0 * dir), this.sy(cy), (1.5 + r * 5) * this.scale, (0.7 + r * 2.2) * this.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (ph < 0.34) { // the leap: a silver arc
        const k = ph / 0.34, fx = cx + (-4 + 8 * k) * dir, fy = cy - Math.sin(k * Math.PI) * 7;
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(this.sx(fx), this.sy(fy));
        ctx.rotate((k - 0.5) * 1.6 * dir);
        ctx.fillStyle = '#c8d8e0';
        ctx.fillRect(-2 * this.scale, -0.6 * this.scale, 4 * this.scale, 1.3 * this.scale);
        ctx.fillStyle = '#6a8494';
        ctx.fillRect(-2 * this.scale, -0.6 * this.scale, 4 * this.scale, 0.5 * this.scale);
        ctx.fillRect((dir > 0 ? -3 : 2) * this.scale, -1 * this.scale, 1 * this.scale, 2 * this.scale); // tail
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** A one-colour copy of a sprite, cached per sprite and colour, for the focus outline. */
  private silhouettes = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
  private silhouette(img: HTMLCanvasElement, color: string): HTMLCanvasElement {
    let byColor = this.silhouettes.get(img);
    if (!byColor) { byColor = new Map(); this.silhouettes.set(img, byColor); }
    let s = byColor.get(color);
    if (!s) {
      s = document.createElement('canvas');
      s.width = img.width; s.height = img.height;
      (s as HTMLCanvasElement & { k?: number }).k = kOf(img);
      const c = s.getContext('2d')!;
      c.drawImage(img, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = color;
      c.fillRect(0, 0, s.width, s.height);
      byColor.set(color, s);
    }
    return s;
  }

  /** Outline a sprite (drawn just before it) by stamping its silhouette one pixel out on each side. */
  private blitGlow(img: HTMLCanvasElement, wx: number, wy: number, lift: number, color: string, alpha: number) {
    const s = this.silhouette(img, color);
    const ctx = this.ctx;
    ctx.globalAlpha = alpha;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) this.blitOnTile(s, wx + dx, wy + dy, lift);
    ctx.globalAlpha = 1;
  }

  private drawPlayer(wx: number, wy: number, t: number, now: number) {
    const p = this.game.player;
    const eq = p.equipment;
    const f = this.walkFrame(p, t);
    const l = this.lunge(p);
    const bob = f ? 1 : 0; // a little hop on each step
    const x = wx + l.dx, y = wy + l.dy - bob;
    this.shadow(wx, wy);
    const gear = playerGear(this.game);
    const body = charSprite(p.appearance, p.facing, f, gear);

    const weapon = eq.weapon ? weaponLook(item(eq.weapon).icon) : null;
    const shield = eq.shield ? weaponLook(item(eq.shield).icon).color : null;
    // The weapon is in the right hand, the shield in the left, with the weapon's head always
    // pointing away from the body. The 16x21 sprite's hands are at row 16 (world y + 10): front
    // and back views at x=4 / x=11; side views reach forward to x=11 so the blade is clear of the face.
    const f2 = p.facing;
    const wpn = !weapon ? null
      : f2 === 'right' ? { img: weaponOverlay(weapon.color, weapon.kind, false, true), dx: 9.5, dy: 3, front: true }
      : f2 === 'left' ? { img: weaponOverlay(weapon.color, weapon.kind, true, true), dx: -6.5, dy: 3, front: false } // far arm: behind the body
      : f2 === 'down' ? { img: weaponOverlay(weapon.color, weapon.kind, true), dx: -2, dy: 0, front: true }
      : { img: weaponOverlay(weapon.color, weapon.kind), dx: 9, dy: 0, front: false };
    const shd = !shield ? null
      : f2 === 'down' ? { dx: 8, dy: 7, front: true }
      : f2 === 'up' ? { dx: 1, dy: 7, front: false }
      // Side views: the shield is held out in front of the chest on the left arm. Facing right that
      // arm is the far one (behind the body and the sword); facing left it's the near one (in front).
      : f2 === 'right' ? { dx: 9, dy: 3.5, front: false }
      : { dx: 0.5, dy: 4, front: true };
    const drawWeapon = (front: boolean) => { if (wpn && wpn.front === front) this.blit(wpn.img, x + wpn.dx, y + wpn.dy); };
    const drawShield = (front: boolean) => { if (shield && shd && shd.front === front) this.blit(shieldOverlay(shield), x + shd.dx, y + shd.dy); };

    drawShield(false); drawWeapon(false);
    this.blitOnTile(body, x, y, 1);
    drawShield(true); drawWeapon(true);

    // Rare materials shimmer: little sparkles that twinkle in and out around the wearer.
    const glows = [gear.helm, gear.body, gear.legs, gear.cape, gear.boots, gear.hands].map((g) => g?.glow).filter((g): g is string => !!g);
    if (glows.length) this.drawSparkles(x, y, now, glows, Math.min(5, 1 + glows.length));
  }

  private drawSparkles(wx: number, wy: number, now: number, colors: string[], count: number) {
    const { ctx } = this;
    const s = this.scale;
    for (let i = 0; i < count; i++) {
      const period = 1100 + i * 170;
      const cycle = Math.floor((now + i * 397) / period);
      const ph = ((now + i * 397) % period) / period;
      const a = Math.sin(ph * Math.PI);
      const px = wx + 1 + Math.floor(hash2(cycle, i, 61) * 14);
      const py = wy - 6 + Math.floor(hash2(cycle, i, 62) * 21) - ph * 3;
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = colors[i % colors.length];
      const cx = this.sx(px), cy = this.sy(py);
      ctx.fillRect(cx, cy - s, s, 3 * s); ctx.fillRect(cx - s, cy, 3 * s, s);
      ctx.fillStyle = '#fffbe8';
      ctx.fillRect(cx, cy, s, s);
    }
    ctx.globalAlpha = 1;
  }

  private drawFishingSpot(wx: number, wy: number, now: number) {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(220,240,255,0.8)';
    ctx.lineWidth = Math.max(1, this.scale * 0.75);
    for (let i = 0; i < 2; i++) {
      const ph = ((now / 1200 + i * 0.5) % 1);
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath();
      ctx.ellipse(this.sx(wx + TILE / 2), this.sy(wy + TILE / 2), (2 + ph * 6) * this.scale, (1 + ph * 3) * this.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // A little jumping fish now and then
    const jump = (now / 1000) % 3;
    if (jump < 0.4) {
      const h = Math.sin((jump / 0.4) * Math.PI) * 5;
      ctx.fillStyle = '#c8d8e8';
      ctx.fillRect(this.sx(wx + 9), this.sy(wy + 6 - h), 3 * this.scale, 1 * this.scale);
    }
  }

  /** Arrows and spells fly from the player to the target over one tick, in a shallow arc. */
  private drawProjectiles(t: number) {
    const { ctx, game } = this;
    const s = this.scale;
    for (const pr of game.projectiles) {
      if (pr.tick !== game.tickCount) continue;
      const k = Math.min(1, t);
      const dx = (pr.tx - pr.fx) * TILE, dy = (pr.ty - pr.fy) * TILE;
      const dist = Math.hypot(dx, dy);
      const amp = Math.min(10, dist * 0.12);
      const x = pr.fx * TILE + TILE / 2 + dx * k, y = pr.fy * TILE + 4 + dy * k - Math.sin(k * Math.PI) * amp;
      if (pr.kind === 'arrow') {
        const ang = Math.atan2(dy - Math.cos(k * Math.PI) * Math.PI * amp, dx); // along the arc
        ctx.save();
        ctx.translate(this.sx(x), this.sy(y));
        ctx.rotate(ang);
        ctx.fillStyle = '#7a5432';
        ctx.fillRect(-4 * s, -0.5 * s, 7 * s, s);
        ctx.fillStyle = '#c8ccd4';
        ctx.fillRect(3 * s, -1 * s, 2 * s, 2 * s);
        ctx.fillStyle = '#f0ecdc';
        ctx.fillRect(-5 * s, -1 * s, 2 * s, 2 * s);
        ctx.restore();
      } else if (pr.kind === 'stone') {
        // a sling stone: a small grey pebble with a lit top, on a flatter arc than an arrow
        const sy = y + Math.sin(k * Math.PI) * amp * 0.5;
        ctx.fillStyle = '#6a665e';
        ctx.fillRect(this.sx(x) - 1.5 * s, this.sy(sy) - 1.5 * s, 3 * s, 3 * s);
        ctx.fillStyle = pr.color;
        ctx.fillRect(this.sx(x) - 1.5 * s, this.sy(sy) - 1.5 * s, 2 * s, 2 * s);
        ctx.fillStyle = '#e8e4da';
        ctx.fillRect(this.sx(x) - 1 * s, this.sy(sy) - 1 * s, s, s);
      } else {
        ctx.fillStyle = pr.color;
        for (let i = 3; i >= 0; i--) {
          const tk = Math.max(0, k - i * 0.06);
          const tx = pr.fx * TILE + TILE / 2 + dx * tk, ty = pr.fy * TILE + 4 + dy * tk - Math.sin(tk * Math.PI) * Math.min(10, dist * 0.12);
          ctx.globalAlpha = 1 - i * 0.22;
          ctx.beginPath();
          ctx.arc(this.sx(tx), this.sy(ty), (2.2 - i * 0.4) * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.sx(x) - s / 2, this.sy(y) - s / 2, s, s);
      }
    }
  }

  /**
   * Which pose a boss is in (docs/12 §1.3): its attack's wind-up pose, quivering, while a special
   * winds up; the strike pose for two ticks after it lands; slumped while dazed; calling after it
   * summons; snapping on an ordinary blow. Null when it just stands or walks.
   */
  private bossPose(n: Npc, t: number, now: number): { pose: string; f: 0 | 1; dx: number } | null {
    if (!n.def.boss || !n.boss) return null;
    const b = n.boss, tick = this.game.tickCount;
    const quiver = (Math.floor(now / 110) % 2) as 0 | 1;
    if (b.cast) return { pose: b.cast.atk.anim.windup, f: quiver, dx: quiver ? 0.5 : -0.5 };
    if (tick < b.stunnedUntil) return { pose: 'dazed', f: 0, dx: 0 };
    if (b.struck && tick - b.struck.tick + t < 1.6) return { pose: b.struck.atk.anim.strike, f: 0, dx: 0 };
    if (b.calledAt !== undefined && tick - b.calledAt < 3) return { pose: 'call', f: quiver, dx: 0 };
    if (tick === n.lastAttackTick && t < 0.7) return { pose: 'melee', f: 0, dx: 0 };
    return null;
  }

  /** How far a creature taller than a person stands above the usual overhead line (a boss). */
  private headroom(m: Mob): number {
    if (m instanceof Player) return 0;
    const sprite = (m as Npc).def.sprite;
    return sprite === 'humanoid' ? 0 : Math.max(0, creatureSize(sprite)[1] - creatureTop(sprite) - 18);
  }

  private drawCombatOverlay(m: Mob, pos: { x: number; y: number }) {
    const { ctx, game } = this;
    const s = this.scale;
    // A boss's health is the bar across the top of the screen, so it has none overhead.
    if (game.tickCount - m.lastCombatTick < 8 && m.maxHp > 0 && !(m as Npc).def?.boss) {
      const w = 14, bx = this.sx(pos.x + 1), by = this.sy(pos.y - 7 - this.headroom(m));
      ctx.fillStyle = '#c02020';
      ctx.fillRect(bx, by, w * s, 2 * s);
      ctx.fillStyle = '#20c020';
      ctx.fillRect(bx, by, Math.round((w * s * Math.max(0, m.hp)) / m.maxHp), 2 * s);
    }
    for (const sp of m.splats) {
      if (game.tickCount - sp.tick >= 2) continue;
      const cx = this.sx(pos.x + TILE / 2) + (sp.offset % 2 ? 6 : -6) * s * (sp.offset ? 1 : 0);
      const cy = this.sy(pos.y + 7) - Math.floor(sp.offset / 2) * 8 * s;
      ctx.fillStyle = sp.quality === 'weak' ? '#e0a820'
        : sp.quality === 'resist' ? '#77736d'
        : sp.dmg > 0 ? '#b01818' : '#2050b0';
      ctx.strokeStyle = C.outline;
      ctx.lineWidth = s * 0.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${7 * s}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sp.dmg), cx, cy + s * 0.5);
      if (sp.quality === 'weak') {
        ctx.fillStyle = '#fff0a0';
        ctx.fillRect(cx - 7 * s, cy - s, 2 * s, s);
        ctx.fillRect(cx + 5 * s, cy - s, 2 * s, s);
        ctx.fillRect(cx - s, cy - 7 * s, s, 2 * s);
        ctx.fillRect(cx - s, cy + 5 * s, s, 2 * s);
      }
    }
  }

  /**
   * A boss's wind-up: the tiles it is about to strike glow red and fill in from the middle as the
   * blow nears, so where to stand is readable at a glance (docs/08 system 6). The fill completes a
   * tick before the blow lands; that last tick is the dodge window (a step taken in it still gets
   * out, docs/12 §1.4), so the full tiles pulse fast and bright: now.
   */
  private drawTelegraphs(t: number, now: number) {
    const { ctx, game } = this;
    const s = this.scale;
    for (const n of game.npcs) if (!n.dead && n.boss?.struck) this.drawImpact(n.boss.struck, game.tickCount - n.boss.struck.tick + t);
    for (const n of game.npcs) {
      const cast = n.boss?.cast;
      if (n.dead || !cast) continue;
      const fill = Math.max(1, cast.atk.windup - 1);
      const k = Math.min(1, Math.max(0, (game.tickCount + t - (cast.release - cast.atk.windup)) / fill));
      const last = game.tickCount >= cast.release - 1; // the dodge window: full, and about to land
      const pulse = 0.5 + 0.5 * Math.sin(now / (last ? 45 : 90));
      for (const q of cast.tiles) {
        const x = this.sx(q.x * TILE), y = this.sy(q.y * TILE), w = TILE * s;
        ctx.fillStyle = `rgba(220, 60, 40, ${0.18 + 0.12 * pulse})`;
        ctx.fillRect(x, y, w, w);
        const m = (w * (1 - k)) / 2;
        ctx.fillStyle = last ? `rgba(255, 90, 50, ${0.5 + 0.25 * pulse})` : `rgba(255, 110, 60, ${0.25 + 0.3 * k})`;
        ctx.fillRect(x + m, y + m, w - 2 * m, w - 2 * m);
        ctx.strokeStyle = last ? `rgba(255, 246, 220, ${0.6 + 0.4 * pulse})` : `rgba(255, 200, 120, ${0.5 + 0.4 * pulse})`;
        ctx.lineWidth = Math.max(1, s * (last ? 1 : 0.6));
        ctx.strokeRect(x + s * 0.5, y + s * 0.5, w - s, w - s);
      }
    }
  }

  /**
   * In a boss fight only (elsewhere it's clutter): the player's true tile, where the game has them
   * now, outlined in cream, and the tile the next tick will move them to in gold with corner
   * brackets. A special lands on whoever stands on its tiles after that move, so these two show
   * whether a step will get out in time (tick dodging, docs/12 §1.4).
   */
  private drawTrueTiles() {
    const { ctx, game } = this;
    if (!game.npcs.some((n) => n.boss && !n.dead && !n.summoned)) return;
    const s = this.scale, p = game.player, w = TILE * s;
    ctx.save();
    const x = this.sx(p.x * TILE), y = this.sy(p.y * TILE);
    ctx.fillStyle = 'rgba(255, 246, 220, 0.10)';
    ctx.fillRect(x, y, w, w);
    ctx.strokeStyle = 'rgba(255, 246, 220, 0.85)';
    ctx.lineWidth = Math.max(1, s * 0.7);
    ctx.strokeRect(x + s * 0.5, y + s * 0.5, w - s, w - s);
    const next = game.nextTile();
    if (next) {
      const nx = this.sx(next.x * TILE), ny = this.sy(next.y * TILE), c = 4 * s, i = s * 0.6;
      ctx.strokeStyle = 'rgba(242, 200, 74, 0.95)';
      ctx.lineWidth = Math.max(1, s * 1.1);
      ctx.beginPath();
      for (const [cx, cy, dx, dy] of [[nx + i, ny + i, 1, 1], [nx + w - i, ny + i, -1, 1], [nx + i, ny + w - i, 1, -1], [nx + w - i, ny + w - i, -1, -1]]) {
        ctx.moveTo(cx + dx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * c);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Where a boss's special landed, for about a tick and a half (`age` in ticks): `quake` throws up
   * a shock ring, dust and cracks (and shakes the screen, see `quake`); `chomp` snaps a pair of
   * jaws shut over each tile.
   */
  private drawImpact(hit: { atk: { anim: { impact: 'quake' | 'chomp' } }; tiles: { x: number; y: number }[] }, age: number) {
    if (age < 0 || age > 1.5) return;
    const { ctx } = this;
    const s = this.scale, u = age / 1.5, fade = 1 - u;
    ctx.save();
    for (const q of hit.tiles) {
      const cx = this.sx(q.x * TILE + TILE / 2), cy = this.sy(q.y * TILE + TILE / 2);
      if (hit.atk.anim.impact === 'quake') {
        ctx.strokeStyle = `rgba(232, 220, 196, ${0.8 * fade})`; // the shock ring
        ctx.lineWidth = Math.max(1, s * 1.2 * fade);
        ctx.beginPath(); ctx.ellipse(cx, cy, (3 + u * 9) * s, (2 + u * 6) * s, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(60, 44, 32, ${0.7 * fade})`; // cracks
        ctx.lineWidth = Math.max(1, s * 0.6);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = hash2(q.x, q.y + i, 71) * Math.PI * 2, r = (3 + hash2(q.x + i, q.y, 72) * 3) * s;
          ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.4); ctx.lineTo(cx + Math.cos(a + 0.3) * r, cy + Math.sin(a + 0.3) * r * 0.7);
        }
        ctx.stroke();
        ctx.fillStyle = `rgba(208, 196, 174, ${0.9 * fade})`; // dust and grit thrown up
        for (let i = 0; i < 5; i++) {
          const a = hash2(q.x + i, q.y, 73) * Math.PI * 2, d = (2 + u * 8) * s;
          const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.6 - Math.sin(u * Math.PI) * 5 * s;
          ctx.fillRect(Math.round(px), Math.round(py), Math.ceil(s * 1.5), Math.ceil(s * 1.5));
        }
      } else {
        const shut = Math.min(1, age / 0.3), gap = (1 - shut) * 5 * s, a = fade; // a pair of jaws snapping shut, then fading
        for (const side of [-1, 1]) {
          const y0 = cy + side * gap, bulge = side * 3.4 * s;
          ctx.strokeStyle = `rgba(74, 24, 32, ${a})`; // the gums
          ctx.lineWidth = Math.max(1, s * 1.6);
          ctx.beginPath(); ctx.moveTo(cx - 6.5 * s, y0); ctx.quadraticCurveTo(cx, y0 + bulge, cx + 6.5 * s, y0); ctx.stroke();
          ctx.fillStyle = `rgba(250, 242, 214, ${a})`; // teeth along the curve, pointing in
          for (let i = -2; i <= 2; i++) {
            const u = (i + 2) / 4, x = cx + (u - 0.5) * 11 * s, y = y0 + bulge * 0.5 * (1 - (2 * u - 1) ** 2) * 1.2;
            const len = (i === -2 || i === 2 ? 2.6 : 1.8) * s; // fangs at the corners
            ctx.beginPath(); ctx.moveTo(x - 0.9 * s, y); ctx.lineTo(x + 0.9 * s, y); ctx.lineTo(x, y - side * len); ctx.closePath(); ctx.fill();
          }
        }
        if (shut >= 1) { // the snap
          ctx.strokeStyle = `rgba(255, 240, 200, ${a})`;
          ctx.lineWidth = Math.max(1, s * 0.6);
          ctx.beginPath();
          for (const [dx, dy] of [[-9, -3], [9, -3], [-9, 3], [9, 3]]) { ctx.moveTo(cx + dx * 0.75 * s, cy + dy * 0.5 * s); ctx.lineTo(cx + dx * s, cy + dy * s); }
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /** The screen's shake while a `quake` lands: a few pixels, dying away over half a tick. */
  private quake(t: number, now: number): number {
    for (const n of this.game.npcs) {
      const hit = n.boss?.struck;
      if (n.dead || !hit || hit.atk.anim.impact !== 'quake') continue;
      const age = this.game.tickCount - hit.tick + t;
      if (age >= 0 && age < 0.6) return Math.sin(now / 22) * 1.6 * (1 - age / 0.6);
    }
    return 0;
  }

  /** Over a mob's head: what it is shouting, and for a boss the wind-up or dazed cue. */
  private drawBossCues(n: Npc, pos: { x: number; y: number }, now: number) {
    const { ctx, game } = this;
    const s = this.scale;
    const cx = this.sx(pos.x + TILE / 2);
    // never under the boss bar across the top of the screen, or the XP bar that sits below it in
    // a fight (when the boss stands near the top of the view)
    let top = Math.max(this.sy(pos.y - 9 - this.headroom(n)), 76 * this.dpr);
    const b = n.boss;
    if (b?.cast || (b && game.tickCount < b.stunnedUntil)) {
      const dazed = !b.cast;
      const interrupt = !!b.cast?.atk.interrupt;
      const bob = Math.sin(now / 120) * s;
      ctx.font = `bold ${5.5 * s}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = s * 1.2;
      ctx.strokeStyle = C.outline;
      const label = dazed ? '✦ dazed' : interrupt ? 'HIT!' : 'MOVE!';
      ctx.strokeText(label, cx, top + bob);
      ctx.fillStyle = dazed ? '#a8d0ff' : interrupt ? '#ffd040' : '#ff7050';
      ctx.fillText(label, cx, top + bob);
      top -= 6 * s;
    }
    if (n.say && game.tickCount < n.say.until) this.drawBubble(n.say.text, cx, top);
  }

  /** A speech bubble with its tail pointing down at (cx, bottom). Wraps to about 26 characters a line. */
  private drawBubble(text: string, cx: number, bottom: number) {
    const { ctx } = this;
    const s = this.scale;
    const lines: string[] = [];
    for (const word of text.split(' ')) {
      const last = lines[lines.length - 1];
      if (last !== undefined && `${last} ${word}`.length <= 26) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    ctx.font = `${6 * s}px sans-serif`;
    const lh = 7.5 * s, pad = 3 * s;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2;
    const h = lines.length * lh + pad * 1.4;
    const x = Math.round(cx - w / 2), y = Math.round(bottom - h - 3 * s);
    ctx.fillStyle = '#fbf3df';
    ctx.strokeStyle = '#5a4634';
    ctx.lineWidth = Math.max(1, s * 0.6);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3 * s);
    ctx.moveTo(cx - 2.5 * s, y + h);
    ctx.lineTo(cx, y + h + 3 * s);
    ctx.lineTo(cx + 2.5 * s, y + h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbf3df';
    ctx.fillRect(cx - 2 * s, y + h - s, 4 * s, s * 1.2);
    ctx.fillStyle = '#3a2c20';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    lines.forEach((l, i) => { ctx.fillText(l, cx, y + pad * 0.8 + i * lh); });
  }

  /** While a boss fight is on: its name and health across the top of the screen. */
  private drawBossBar() {
    const { ctx, game } = this;
    const n = game.npcs.find((m) => m.boss && !m.dead && !m.summoned);
    if (!n) return;
    const d = this.dpr;
    const usable = this.canvas.width - this.insetSmooth * d;
    const w = Math.min(usable * 0.42, 260 * d), h = 7 * d;
    const x = Math.round(usable / 2 - w / 2), y = Math.round(10 * d);
    ctx.fillStyle = 'rgba(30, 20, 14, 0.75)';
    ctx.beginPath(); ctx.roundRect(x - 4 * d, y - 3 * d, w + 8 * d, h + 19 * d, 5 * d); ctx.fill();
    ctx.fillStyle = '#5a1a14';
    ctx.fillRect(x, y + 12 * d, w, h);
    ctx.fillStyle = '#c83a2a';
    ctx.fillRect(x, y + 12 * d, Math.round((w * Math.max(0, n.curHp)) / n.maxHp), h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x, y + 12 * d, Math.round((w * Math.max(0, n.curHp)) / n.maxHp), 2 * d);
    // phase notches
    for (const ph of n.def.boss!.phases) if (ph.below < 1) { ctx.fillStyle = '#f0d8a0'; ctx.fillRect(x + w * ph.below - d / 2, y + 12 * d, d, h); }
    ctx.strokeStyle = '#d8b878'; ctx.lineWidth = d; ctx.strokeRect(x, y + 12 * d, w, h);
    ctx.font = `bold ${11 * d}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#f4e4c0';
    ctx.fillText(n.def.name, usable / 2, y - 1.5 * d);
  }

  /**
   * While skilling: a small bar over the player's head that fills over each attempt (one swing of
   * the axe, one batch at the anvil) and starts again, with the skill's icon and a short label above it, so
   * it's always clear the character is still at it.
   */
  private drawActivity(pos: { x: number; y: number }, t: number) {
    const st = this.game.activityStatus();
    if (!st) return;
    const { ctx } = this;
    const s = this.scale;
    const frac = Math.max(0, Math.min(1, (st.period - st.timer + Math.min(1, t)) / st.period));
    const bw = 16, bh = 3; // world pixels
    const x0 = pos.x + TILE / 2 - (bw + 9) / 2 + 9, y0 = pos.y - 12;
    const bx = this.sx(x0), by = this.sy(y0), W = bw * s, H = bh * s, r = H / 2;
    const round = (x: number, y: number, w: number, h: number) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
    };
    // track
    ctx.fillStyle = 'rgba(40, 32, 22, 0.75)';
    round(bx - s * 0.5, by - s * 0.5, W + s, H + s);
    ctx.fill();
    ctx.fillStyle = '#f2ead4';
    round(bx, by, W, H);
    ctx.fill();
    // fill, with a lighter top edge
    if (frac > 0.02) {
      const fw = Math.max(H, W * frac);
      const g = ctx.createLinearGradient(0, by, 0, by + H);
      g.addColorStop(0, '#b8e08a'); g.addColorStop(1, '#5c9a3e');
      ctx.fillStyle = g;
      round(bx, by, fw, H);
      ctx.fill();
    }
    // skill icon to the left
    const icon = iconCanvas(`skill:${st.skill}`);
    const isz = 10;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(icon, this.sx(x0 - isz - 0.5), this.sy(y0 + bh / 2 - isz / 2), isz * s, isz * s);
    ctx.imageSmoothingEnabled = false;
    // label above the bar
    ctx.font = `700 ${Math.round(4.2 * s)}px ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, s * 0.9);
    ctx.strokeStyle = 'rgba(34, 28, 18, 0.85)';
    const lx = bx + W / 2, ly = by - H - 4.6 * s;
    ctx.strokeText(st.label, lx, ly);
    ctx.fillStyle = '#fff8e6';
    ctx.fillText(st.label, lx, ly);
  }

  /** What the player is busy with: the creature they fight, the NPC or object they use or walk to, or the item they pick up. */
  private focusTarget(): { npc?: Npc; obj?: WorldObject; x: number; y: number; color: string; hostile: boolean } | null {
    const p = this.game.player;
    const a = p.action, act = p.activity;
    const npc = p.combatTarget && !p.combatTarget.dead ? p.combatTarget
      : a && (a.type === 'npc' || a.type === 'use-on-npc') && !a.npc.dead ? a.npc : null;
    if (npc) {
      const hostile = npc === p.combatTarget || (a?.type === 'npc' && a.option === 'Attack');
      return { npc, x: npc.x, y: npc.y, hostile, color: hostile ? '#f07858' : '#ffe07a' };
    }
    const obj = a && (a.type === 'object' || a.type === 'use-on-object') ? a.obj
      : act && (act.type === 'gather' || act.type === 'cook' || act.type === 'make') ? act.obj : undefined;
    if (obj) return { obj, x: obj.x, y: obj.y, hostile: false, color: '#ffe07a' };
    if (a?.type === 'pickup') return { x: a.gi.x, y: a.gi.y, hostile: false, color: '#ffe07a' };
    return null;
  }

  /**
   * A soft ring on the ground under the focus target (the sprite itself gets an outline in the
   * depth-sorted pass), so it is easy to see what a tap or the action button is working on.
   */
  private drawFocus(f: ReturnType<Renderer['focusTarget']>, t: number, now: number) {
    if (!f) return;
    let wx = f.x * TILE, wy = f.y * TILE;
    if (f.npc) { const pos = this.mobPos(f.npc, t); wx = pos.x; wy = pos.y; }
    const { ctx, scale } = this;
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    const cx = this.sx(wx + TILE / 2), cy = this.sy(wy + TILE - 3);
    const rx = (6.5 + pulse * 0.8) * scale, ry = (3.2 + pulse * 0.4) * scale;
    const col = f.color;
    const hostile = f.hostile;
    ctx.save();
    ctx.fillStyle = hostile ? 'rgba(240, 120, 88, 0.16)' : 'rgba(255, 224, 122, 0.16)';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = scale;
    ctx.strokeStyle = 'rgba(40, 28, 12, 0.45)';
    ctx.beginPath(); ctx.ellipse(cx, cy + scale * 0.5, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.7 + 0.3 * pulse;
    ctx.strokeStyle = col;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  private drawMarker(now: number) {
    const m = this.marker;
    if (!m) return;
    const age = (now - m.time) / 400;
    if (age >= 1) { this.marker = null; return; }
    const { ctx } = this;
    const r = (1 - age) * 4 * this.scale + this.scale;
    const x = this.sx(m.x), y = this.sy(m.y);
    ctx.strokeStyle = m.color;
    ctx.lineWidth = this.scale;
    ctx.beginPath();
    ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
    ctx.stroke();
  }

  // ───────────────────────────── maps ─────────────────────────────

  private mapArt: HTMLCanvasElement | null = null;
  private mapFlat: HTMLCanvasElement | null = null;
  private chartArt: HTMLCanvasElement | null = null;
  /** Pixels per tile in the minimap's chart. */
  static readonly CHART_K = 4;

  /**
   * The minimap's chart: a clean, flat picture of the map at `CHART_K` px a tile, so it reads at a
   * glance. It shows land, water, sand, roads, walls, fences and hedges, with trees as plain canopy
   * dots and none of the small scenery. Buildings are drawn over it each frame (`drawMinimap`).
   */
  private minimapChart(): HTMLCanvasElement {
    if (this.chartArt) return this.chartArt;
    const w = this.game.world, P = Renderer.CHART_K, W = w.width * P, H = w.height * P;
    const hex = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
    const col: Record<string, number[]> = {
      '~': hex('#4f97c8'), '.': hex('#7ab656'), ',': hex('#80ba5a'), ':': hex('#ecdcae'), '=': hex('#d8b886'), s: hex('#b4b2a4'),
      '#': hex('#b8a888'), _: hex('#c89660'), x: hex('#8a6440'), D: hex('#c89660'), c: hex('#7a786c'), w: hex('#9a988c'), h: hex('#3e7034'),
    };
    const shallow = hex('#8ccbd8'), roadEdge = hex('#b8966a'), canopy = hex('#3f7a3a'), canopyLit = hex('#5a9446'), pine = hex('#2e6044');
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(W, H), d = img.data;
    const put = (px: number, py: number, v: number[]) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const i = (py * W + px) * 4;
      d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
    };
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) {
      const t = w.tile(x, y);
      let v = col[t] ?? col['.'];
      // water by the shore is lighter, and a road's edge darker, so both keep a clear outline
      const land = (i: number, j: number) => w.tile(x + i, y + j) !== '~';
      for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
        let u = v;
        if (t === '~' && ((i === 0 && land(-1, 0)) || (i === P - 1 && land(1, 0)) || (j === 0 && land(0, -1)) || (j === P - 1 && land(0, 1)))) u = shallow;
        if (t === '=') {
          const off = (a: number, b: number) => w.tile(x + a, y + b) !== '=' && w.tile(x + a, y + b) !== '_';
          if ((i === 0 && off(-1, 0)) || (i === P - 1 && off(1, 0)) || (j === 0 && off(0, -1)) || (j === P - 1 && off(0, 1))) u = roadEdge;
        }
        put(x * P + i, y * P + j, u);
      }
      v = col['.'];
    }
    // trees as round canopy dots, lit on the upper left
    const trees = new Set(['tree', 'oak', 'pine', 'birch', 'apple_tree', 'cherry_tree', 'willow', 'alder', 'hawthorn']);
    for (const o of w.objects.values()) {
      if (!trees.has(o.def.sprite)) continue;
      const cx = o.x * P + P / 2, cy = o.y * P + P / 2 - 1, r = o.def.sprite === 'oak' || o.def.sprite === 'willow' ? 3.2 : 2.6;
      const base = o.def.sprite === 'pine' ? pine : canopy;
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
        const dd = Math.hypot(i + 0.5, j + 0.5);
        if (dd > r) continue;
        put(Math.floor(cx + i), Math.floor(cy + j), i + j < -2 && dd > r * 0.35 ? canopyLit : base);
      }
    }
    ctx.putImageData(img, 0, 0);
    this.chartArt = c;
    return c;
  }

  /**
   * One flat colour per tile, drawn under the map image so the parts the ground painter hasn't
   * reached yet show their land and water at once instead of the bare backdrop.
   */
  private mapBase(): HTMLCanvasElement {
    if (this.mapFlat) return this.mapFlat;
    const w = this.game.world;
    const col: Record<string, string> = {
      '~': C.water[1], '.': C.grass[0], ',': C.grass[0], ':': C.sand[0], '=': C.path[0], s: C.stone[0],
      '#': C.wallDark, _: C.plank[1], x: C.grass[0], D: C.plank[1], c: C.stone[3], w: C.stone[2], h: C.grass[3],
    };
    const rgb = Object.fromEntries(Object.entries(col).map(([k, h]) => [k, [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16))]));
    const c = document.createElement('canvas');
    c.width = w.width; c.height = w.height;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(w.width, w.height);
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) {
      const v = rgb[w.tile(x, y)] ?? rgb['.'], i = (y * w.width + x) * 4;
      img.data[i] = v[0]; img.data[i + 1] = v[1]; img.data[i + 2] = v[2]; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.mapFlat = c;
    return c;
  }

  /**
   * Scenery and houses (from outside) painted small and transparent, at the ground map image's
   * scale; the minimap and world map draw it over `ground.mapImage`.
   */
  private mapOverlay(): HTMLCanvasElement {
    if (this.mapArt) return this.mapArt;
    const k = this.ground.mapK;
    const g = this.ground.mapImage;
    const c = document.createElement('canvas');
    c.width = g.width; c.height = g.height;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const items: { y: number; draw: () => void }[] = [];
    for (const o of this.game.world.objects.values()) {
      const img = o.def.sprite === 'fishing_spot' ? null : sceneryAt(o.def.sprite, o.x, o.y);
      if (!img) continue;
      const wx = o.x * TILE + ((o.def.wide ?? 1) * TILE) / 2 - lw(img) / 2, wy = o.y * TILE + TILE - lh(img);
      items.push({ y: o.y, draw: () => ctx.drawImage(img, wx * k, wy * k, lw(img) * k, lh(img) * k) });
    }
    for (const { b, art: a } of this.buildings) {
      items.push({ y: b.y + b.h - 1, draw: () => {
        ctx.drawImage(a.canvas, a.ox * k, a.oy * k, lw(a.canvas) * k, lh(a.canvas) * k);
        const leaf = doorLeaf();
        ctx.drawImage(leaf, a.doorX * k, a.doorY * k, lw(leaf) * k, lh(leaf) * k);
      } });
    }
    for (const i of items.sort((p, q) => p.y - q.y)) i.draw();
    this.mapArt = c;
    return c;
  }

  private worldMapView = { s: 1, ox: 0, oy: 0, dpr: 1, W: 0, H: 0, fit: 1 };
  /** World map zoom (1 = the whole map fits) and the world pixel at the screen's centre. */
  private wm = { zoom: 1, cx: 0, cy: 0 };
  static readonly WM_MAX_ZOOM = 8;

  /** Opens the world map zoomed in on the player. */
  worldMapReset(zoom = 2.5) {
    const p = this.game.player;
    this.wm = { zoom, cx: (p.x + 0.5) * TILE, cy: (p.y + 0.5) * TILE };
  }

  /** Zooms the world map by `factor`, keeping the point under (clientX, clientY) still. */
  worldMapZoom(cv: HTMLCanvasElement, factor: number, clientX: number, clientY: number) {
    const v = this.worldMapView, r = cv.getBoundingClientRect();
    const sx = (clientX - r.left) * v.dpr, sy = (clientY - r.top) * v.dpr;
    const wx = (sx - v.ox) / v.s, wy = (sy - v.oy) / v.s; // world pixel under the finger
    const zoom = Math.max(1, Math.min(Renderer.WM_MAX_ZOOM, this.wm.zoom * factor));
    const s = v.fit * zoom;
    this.wm = { zoom, cx: wx - (sx - v.W / 2) / s, cy: wy - (sy - v.H / 2) / s };
  }

  /** Pans the world map by a drag of (dx, dy) CSS pixels. */
  worldMapPan(dx: number, dy: number) {
    const v = this.worldMapView;
    this.wm.cx -= (dx * v.dpr) / v.s;
    this.wm.cy -= (dy * v.dpr) / v.s;
  }
  private fog: { key: string; img: HTMLCanvasElement } | null = null;

  /**
   * The world map's fog over places the player hasn't seen: a soft parchment haze, drawn at
   * FOG_RES pixels per fog cell, blurred so its edges fade, and stretched over the map.
   */
  private fogImage(): HTMLCanvasElement {
    const g = this.game, m = g.map;
    const cells = g.player.explored[m.id];
    const cw = Math.ceil(m.width / FOG_CELL), ch = Math.ceil(m.height / FOG_CELL);
    let seen = 0;
    if (cells) for (let i = 0; i < cells.length; i++) seen += cells[i];
    const key = `${m.id}:${seen}`;
    if (this.fog?.key === key) return this.fog.img;
    const R = FOG_RES, W = cw * R, H = ch * R;
    // 1 where unseen, then two box-blur passes so the haze thins out towards seen ground.
    let a = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = cells?.[Math.floor(y / R) * cw + Math.floor(x / R)] ? 0 : 1;
    for (let pass = 0; pass < 2; pass++) {
      const b = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let sum = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          sum += xx < 0 || yy < 0 || xx >= W || yy >= H ? 1 : a[yy * W + xx]; // off the map counts as fog
        }
        b[y * W + x] = sum / 25;
      }
      a = b;
    }
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4;
      // Cloudy parchment: some low-frequency light and shade, so it reads as mist, not a flat sheet.
      const cloud = Math.sin(x * 0.21 + Math.sin(y * 0.13) * 2) * Math.cos(y * 0.17 + Math.sin(x * 0.09) * 2);
      const l = 226 + cloud * 12;
      img.data[o] = l + 6; img.data[o + 1] = l; img.data[o + 2] = l - 22;
      img.data[o + 3] = Math.round(Math.min(1, a[i] * 1.15) * 238);
    }
    ctx.putImageData(img, 0, 0);
    this.fog = { key, img: c };
    return c;
  }

  /** Full-screen map of the whole island, with labelled landmarks, quest markers and you. */
  drawWorldMap(cv: HTMLCanvasElement, now: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const W = Math.floor(cv.clientWidth * dpr), H = Math.floor(cv.clientHeight * dpr);
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    const ctx = cv.getContext('2d')!;
    const world = this.game.world;
    const ww = world.width * TILE, wh = world.height * TILE;
    const fit = Math.min(W / ww, H / wh);
    const s = fit * this.wm.zoom;
    // Zoomed in, any point of the map can be dragged to the middle of the screen (so the edges,
    // under the buttons and the notch, can be brought into the clear). At full view, centre it.
    const place = (span: number, screen: number, c: number) =>
      this.wm.zoom <= 1 ? (screen - span) / 2 : screen / 2 - Math.max(0, Math.min(span / s, c)) * s;
    const ox = place(ww * s, W, this.wm.cx), oy = place(wh * s, H, this.wm.cy);
    this.wm.cx = (W / 2 - ox) / s; this.wm.cy = (H / 2 - oy) / s;
    this.worldMapView = { s, ox, oy, dpr, W, H, fit };
    ctx.fillStyle = this.game.map.backdrop ?? C.waterDeep;
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    this.worldMapAt = now;
    ctx.drawImage(this.mapBase(), ox, oy, ww * s, wh * s);
    ctx.drawImage(this.ground.mapImage, ox, oy, ww * s, wh * s);
    ctx.drawImage(this.mapOverlay(), ox, oy, ww * s, wh * s);
    if (!this.game.charted()) ctx.drawImage(this.fogImage(), ox, oy, ww * s, wh * s);
    ctx.imageSmoothingEnabled = false;
    // blend the painted sea into the plain background at the map's edges
    const fade = 40 * dpr;
    const sea = this.game.map.backdrop ?? C.waterDeep;
    const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, sea);
      g.addColorStop(1, `${sea}00`);
      ctx.fillStyle = g;
      ctx.fillRect(rx, ry, rw, rh);
    };
    edge(ox, 0, ox + fade, 0, ox, oy, fade, wh * s);
    edge(ox + ww * s, 0, ox + ww * s - fade, 0, ox + ww * s - fade, oy, fade, wh * s);
    edge(0, oy, 0, oy + fade, ox, oy, ww * s, fade);
    edge(0, oy + wh * s, 0, oy + wh * s - fade, ox, oy + wh * s - fade, ww * s, fade);

    const at =(x: number, y: number) => [ox + (x + 0.5) * TILE * s, oy + (y + 0.5) * TILE * s] as const;
    const bs = 22 * Math.max(1, Math.round((26 * dpr) / 22)); // badge size, a whole multiple of 22 for crisp pixels
    // Badges first, then labels placed around them so no label covers a badge or another label.
    type Rect = { x0: number; y0: number; x1: number; y1: number };
    const taken: Rect[] = [];
    const free = (r: Rect) => !taken.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0);
    const fontPx = Math.round(11 * dpr);
    const lh = fontPx + 3 * dpr;
    ctx.font = `700 ${fontPx}px ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif`;
    const label = (text: string, cx: number, cy: number, r: number, color: string, force: boolean) => {
      const w = ctx.measureText(text).width + 4 * dpr;
      const spots: Rect[] = [
        { x0: cx - w / 2, y0: cy + r + 1, x1: cx + w / 2, y1: cy + r + 1 + lh }, // below
        { x0: cx - w / 2, y0: cy - r - 1 - lh, x1: cx + w / 2, y1: cy - r - 1 }, // above
        { x0: cx + r + 2, y0: cy - lh / 2, x1: cx + r + 2 + w, y1: cy + lh / 2 }, // right
        { x0: cx - r - 2 - w, y0: cy - lh / 2, x1: cx - r - 2, y1: cy + lh / 2 }, // left
      ];
      const spot = spots.find(free) ?? (force ? spots[0] : null);
      if (!spot) return;
      taken.push(spot);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3 * dpr;
      ctx.strokeStyle = 'rgba(34, 28, 18, 0.85)';
      const tx = (spot.x0 + spot.x1) / 2, ty = (spot.y0 + spot.y1) / 2;
      ctx.strokeText(text, tx, ty);
      ctx.fillStyle = color;
      ctx.fillText(text, tx, ty);
    };
    const badgeRect = (x: number, y: number): Rect => ({ x0: x - bs / 2, y0: y - bs / 2, x1: x + bs / 2, y1: y + bs / 2 });
    const landmarks = (this.game.map.landmarks ?? []).filter((l) => this.game.seen(l.x, l.y)).map((l) => ({ l, pos: at(l.x, l.y) }));
    const quests = this.game.questMarkers().map((q) => ({ q, pos: at(q.x, q.y) }));
    ctx.imageSmoothingEnabled = true;
    for (const { l, pos: [x, y] } of landmarks) {
      ctx.drawImage(iconCanvas(`map:${l.kind}`), Math.round(x - bs / 2), Math.round(y - bs / 2), bs, bs);
      taken.push(badgeRect(x, y));
    }
    const ph = (now / 900) % 1;
    for (const { q, pos: [x, y] } of quests) {
      if (q.start) {
        // a quest you could start: a smaller, quieter badge, labelled only where there's room
        const ss = Math.round(bs * 0.75);
        ctx.drawImage(iconCanvas('map:quest_new'), Math.round(x - ss / 2), Math.round(y - ss / 2), ss, ss);
        taken.push(badgeRect(x, y));
        continue;
      }
      ctx.strokeStyle = `rgba(242, 200, 74, ${1 - ph})`;
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.arc(x, y, bs / 2 + ph * 12 * dpr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.drawImage(iconCanvas('map:quest'), Math.round(x - bs / 2), Math.round(y - bs / 2), bs, bs);
      taken.push(badgeRect(x, y));
    }
    // you
    const p = this.game.player;
    const [px, py] = at(p.x, p.y);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2a2018';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.arc(px, py, 5 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    taken.push(badgeRect(px, py));
    // Labels by priority: you, then quest steps, then places (a place label that can't fit is left off).
    label('You', px, py, 6 * dpr, '#ffffff', true);
    for (const { q, pos: [x, y] } of quests) if (!q.start) label(q.label, x, y, bs / 2, '#ffe48a', true);
    for (const { q, pos: [x, y] } of quests) if (q.start) label(q.label, x, y, bs * 0.375, '#f4e6c4', false);
    for (const { l, pos: [x, y] } of landmarks) label(l.label, x, y, bs / 2, '#fff8e6', false);
  }

  worldMapToTile(cv: HTMLCanvasElement, clientX: number, clientY: number) {
    const r = cv.getBoundingClientRect();
    const { s, ox, oy, dpr } = this.worldMapView;
    return {
      x: Math.floor(((clientX - r.left) * dpr - ox) / (TILE * s)),
      y: Math.floor(((clientY - r.top) * dpr - oy) / (TILE * s)),
    };
  }

  /** Tiles shown across the minimap's width. */
  static readonly MINIMAP_SPAN = 36;

  drawMinimap(mm: HTMLCanvasElement, t: number) {
    const ctx = mm.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const size = mm.width;
    const span = Renderer.MINIMAP_SPAN;
    const k = size / span;
    const p = this.game.player;
    const cx = p.px + (p.x - p.px) * t + 0.5, cy = p.py + (p.y - p.py) * t + 0.5;
    ctx.fillStyle = this.game.map.backdrop ?? C.waterDeep;
    ctx.fillRect(0, 0, size, size);
    // The chart: flat land, water, roads and trees, without the small scenery (docs/11 §1.4).
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.minimapChart(), (-cx + span / 2) * k, (-cy + span / 2) * k, this.game.world.width * k, this.game.world.height * k);
    // Buildings as crisp roof-coloured footprints, outlined, with the door marked.
    const sx = (x: number) => (x - cx + span / 2) * k, sy = (y: number) => (y - cy + span / 2) * k;
    const line = Math.max(1, Math.round(size / 160));
    for (const { b } of this.buildings) {
      if (sx(b.x + b.w) < 0 || sy(b.y + b.h) < 0 || sx(b.x) > size || sy(b.y) > size) continue;
      const [roof, dark, lit] = roofTones(b.style);
      const x0 = Math.round(sx(b.x)), y0 = Math.round(sy(b.y)), x1 = Math.round(sx(b.x + b.w)), y1 = Math.round(sy(b.y + b.h));
      ctx.fillStyle = '#2e2218'; ctx.fillRect(x0 - line, y0 - line, x1 - x0 + 2 * line, y1 - y0 + 2 * line);
      ctx.fillStyle = roof; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = lit; ctx.fillRect(x0, y0, x1 - x0, Math.max(1, Math.round((y1 - y0) * 0.3))); // the lit slope
      ctx.fillStyle = dark; ctx.fillRect(x0, Math.round((y0 + y1) / 2), x1 - x0, line); // the ridge
      const dx = Math.round(sx(b.door.x)), dy = Math.round(sy(b.door.y + 1));
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(dx + Math.round(k * 0.2), dy - line * 2, Math.max(2, Math.round(k * 0.6)), line * 2);
    }
    const dot = (x: number, y: number, col: string, r = 1.6) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc((x + 0.5 - cx + span / 2) * k, (y + 0.5 - cy + span / 2) * k, r * (size / 120), 0, Math.PI * 2);
      ctx.fill();
    };
    for (const g of this.game.groundItems) dot(g.x, g.y, '#e03030', 1.2);
    for (const n of this.game.npcs) if (!n.dead) dot(n.px + (n.x - n.px) * t, n.py + (n.y - n.py) * t, n.def.combat ? '#f0e040' : '#60c0f0');
    const gs = this.game.gravestone;
    if (gs) dot(gs.x, gs.y, '#ffffff', 2.4);
    // landmark and quest badges
    const bs = Math.round((22 * size) / 240), hb = bs / 2; // badge size, in step with the canvas
    const badge = (x: number, y: number, key: string, scale = 1) => {
      const bx = (x + 0.5 - cx + span / 2) * k, by = (y + 0.5 - cy + span / 2) * k;
      if (bx < -hb || by < -hb || bx > size + hb || by > size + hb) return;
      const bsz = Math.round(bs * scale);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(iconCanvas(key), Math.round(bx - bsz / 2), Math.round(by - bsz / 2), bsz, bsz);
      ctx.imageSmoothingEnabled = false;
    };
    for (const l of this.game.map.landmarks ?? []) if (this.game.seen(l.x, l.y)) badge(l.x, l.y, `map:${l.kind}`);
    // Quests you could start: a smaller, amber "!" on cream, only where they fit inside the circle.
    for (const q of this.game.questMarkers()) if (q.start && Math.hypot((q.x + 0.5 - cx) * k, (q.y + 0.5 - cy) * k) <= size / 2 - hb) badge(q.x, q.y, 'map:quest_new', 0.8);
    // Tracked quests: the current objective, a gold "!" on navy. (Quests you could start are drawn
    // just above.) An objective past the round edge sits on the rim instead, with a gold pointer showing which way it lies.
    // Pointers that would overlap on the rim show only the nearest objective.
    const R = size / 2, rimSpacing = (bs * 0.9) / R;
    const rim: number[] = [];
    const marks = this.game.questMarkers().filter((q) => !q.start)
      .map((q) => { const dx = (q.x + 0.5 - cx) * k, dy = (q.y + 0.5 - cy) * k; return { q, dx, dy, d: Math.hypot(dx, dy) }; })
      .sort((a, b) => a.d - b.d);
    for (const { q, dx, dy, d } of marks) {
      if (d <= R - hb) { badge(q.x, q.y, 'map:quest'); continue; }
      const ang = Math.atan2(dy, dx);
      if (rim.some((o) => Math.abs(Math.atan2(Math.sin(ang - o), Math.cos(ang - o))) < rimSpacing)) continue;
      rim.push(ang);
      const ux = dx / d, uy = dy / d, vx = -uy, vy = ux;
      const tip = R - size * 0.012, base = tip - hb * 0.75, w = hb * 0.55;
      ctx.beginPath();
      ctx.moveTo(R + ux * tip, R + uy * tip);
      ctx.lineTo(R + ux * base + vx * w, R + uy * base + vy * w);
      ctx.lineTo(R + ux * base - vx * w, R + uy * base - vy * w);
      ctx.closePath();
      ctx.fillStyle = '#f2c84a';
      ctx.fill();
      ctx.lineWidth = Math.max(1, size / 240);
      ctx.strokeStyle = '#5a3c14';
      ctx.stroke();
      const rs = Math.round(bs * 0.85), at = base - rs / 2 + rs * 0.08;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(iconCanvas('map:quest'), Math.round(R + ux * at - rs / 2), Math.round(R + uy * at - rs / 2), rs, rs);
      ctx.imageSmoothingEnabled = false;
    }
    const you = Math.round(size / 60); // the player's square, in step with the canvas
    ctx.fillStyle = '#fff';
    ctx.fillRect(size / 2 - you / 2, size / 2 - you / 2, you, you);
    const dest = p.destination;
    if (dest) dot(dest.x, dest.y, '#ff4040', 1.4);
  }

  minimapToTile(mm: HTMLCanvasElement, clientX: number, clientY: number) {
    const r = mm.getBoundingClientRect();
    const span = Renderer.MINIMAP_SPAN;
    const p = this.game.player;
    const fx = (clientX - r.left) / r.width, fy = (clientY - r.top) / r.height;
    return { x: Math.floor(p.x + 0.5 + (fx - 0.5) * span), y: Math.floor(p.y + 0.5 + (fy - 0.5) * span) };
  }
}

/** Seamlessly tiling, soft-edged cloud-shadow texture (transparent where the sky is clear). */
function buildCloudTexture(): HTMLCanvasElement {
  const N = 96;
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(N, N);
  // Periodic value noise so the texture tiles without seams.
  const noise = (x: number, y: number, period: number, seed: number) => {
    const fx = (x / N) * period, fy = (y / N) * period;
    const xi = Math.floor(fx), yi = Math.floor(fy);
    const tx = fx - xi, ty = fy - yi;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const h = (i: number, j: number) => hash2(((i % period) + period) % period, ((j % period) + period) % period, seed);
    const a = h(xi, yi), b = h(xi + 1, yi), cc = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = noise(x, y, 4, 71) * 0.6 + noise(x, y, 8, 72) * 0.3 + noise(x, y, 16, 73) * 0.1;
    const a = Math.max(0, Math.min(1, (v - 0.56) / 0.14));
    const i = (y * N + x) * 4;
    img.data[i] = 30; img.data[i + 1] = 48; img.data[i + 2] = 70;
    img.data[i + 3] = Math.round(a * a * (3 - 2 * a) * 46);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
