import type { ArmourLook, ArmourStyle, ItemDef } from '../data/items';
import { C } from './palette';
import { Px, shade, type HiCanvas } from './px';
import { K, WOOD, drawKind, finish, iconByPrefix } from './icons/shared';

// Self-registration: each file in ./icons registers the icon kinds it draws.
import.meta.glob('./icons/*.ts', { eager: true });

/**
 * A bank bundle: the item's own icon, a second copy peeking out behind it, and twine tied round
 * the middle with a bow, so it reads as "a bundle of these" at a glance.
 */
function bundleIcon(inner: string): HiCanvas {
  const base = iconCanvas(inner);
  const c: HiCanvas = document.createElement('canvas');
  c.width = base.width; c.height = base.height; c.k = base.k;
  const ctx = c.getContext('2d');
  if (!ctx) return base;
  const u = c.width / 16; // one logical pixel
  ctx.globalAlpha = 0.55;
  ctx.drawImage(base, -2 * u, -2 * u); // the copy behind
  ctx.globalAlpha = 1;
  ctx.drawImage(base, u, u);
  // twine: a band across the middle, and a small bow on top
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(0, 9 * u, c.width, 2 * u);
  ctx.fillStyle = '#c8a06a'; ctx.fillRect(0, 9 * u, c.width, u);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(6 * u, 7 * u, 4 * u, 4 * u);
  ctx.fillStyle = '#d8b47a'; ctx.fillRect(6.5 * u, 7.5 * u, u, u); ctx.fillRect(8.5 * u, 7.5 * u, u, u);
  return c;
}

function draw(key: string): HiCanvas {
  if (key.startsWith('bundle:')) return bundleIcon(key.slice(7));
  const [kind, a, b] = key.split(':');
  const family = iconByPrefix(kind);
  if (family) return family(a);
  const p = new Px(16, 16, K);
  const metal = C.metal[a] ?? C.metal.bronze;
  const trim = C.trim[a];
  const mL = shade(metal, 0.35), mD = shade(metal, -0.25);
  if (!drawKind({ p, kind, a, b, metal, trim, mL, mD })) p.rect(4, 4, 8, 8, '#ff00ff');
  return finish(p);
}

const canvasCache = new Map<string, HiCanvas>();
const urlCache = new Map<string, string>();

export function iconCanvas(key: string): HiCanvas {
  let c = canvasCache.get(key);
  if (!c) { c = draw(key); canvasCache.set(key, c); }
  return c;
}

export function iconUrl(key: string): string {
  let u = urlCache.get(key);
  if (!u) { u = iconCanvas(key).toDataURL(); urlCache.set(key, u); }
  return u;
}

/**
 * How an equipped item looks on the character: its material colour, plus trim and sparkle for
 * higher tiers, and a shape style. Item defs can override any of it (boss uniques).
 */
export function armourLook(def: ItemDef): ArmourLook {
  const [kind, mat] = def.icon.split(':');
  const style: ArmourStyle | undefined =
    mat === 'leather' ? 'leather'
    : kind === 'helm' ? (mat === 'cobalt' || mat === 'verdite' ? 'plumed' : mat === 'orichalcum' ? 'crowned' : mat === 'duskiron' || mat === 'emberforged' ? 'horned' : 'plate')
    : 'plate';
  return { color: C.metal[mat] ?? C.metal.bronze, trim: C.trim[mat], glow: C.glow[mat], style, ...def.equip?.look };
}

/** Colour + kind for drawing a held weapon on the character. */
export function weaponLook(icon: string): { color: string; kind: string } {
  const [kind, mat] = icon.split(':');
  if (kind === 'longbow') return { color: mat === 'oak' ? '#805438' : mat === 'willow' ? '#969056' : WOOD, kind };
  return { color: C.metal[mat] ?? C.metal.bronze, kind };
}

