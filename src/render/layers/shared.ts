import { hash2 } from '../../core/rng';
import { item } from '../../data/items';
import type { Game } from '../../game/game';
import type { Gear } from '../characters';
import { armourLook } from '../icons';


export interface Drawable { y: number; x: number; draw: () => void }

/** Worn gear drawn on the player's sprite and portrait. */
/** Fog pixels per fog cell on the world map (more = softer edges). */
export const FOG_RES = 4;

/** Trees that shed now and then (docs/10 §4.2): petal or leaf colours, light then dark. */
export const DRIFTERS: Record<string, [string, string]> = { cherry_tree: ['#fbd4e2', '#e89ab4'], willow: ['#b8d46a', '#7ea444'] };
/** How often a fish jumps somewhere in view: one chance per window. */
export const FISH_MS = 1400;

export function playerGear(game: Game): Gear {
  const eq = game.player.equipment;
  const look = (id?: string) => (id ? armourLook(item(id)) : undefined);
  return {
    helm: look(eq.head), body: look(eq.body), legs: look(eq.legs), boots: look(eq.feet), hands: look(eq.hands), cape: look(eq.cape),
    armed: !!eq.weapon || undefined,
  };
}

export interface ClickMarker { x: number; y: number; color: string; time: number }


/** Seamlessly tiling, soft-edged cloud-shadow texture (transparent where the sky is clear). */
export function buildCloudTexture(): HTMLCanvasElement {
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

/** Pixels per tile in the minimap's chart. */
export const CHART_K = 4;
/** The world map's furthest zoom. */
export const WM_MAX_ZOOM = 8;
/** Tiles shown across the minimap's width. */
export const MINIMAP_SPAN = 36;
