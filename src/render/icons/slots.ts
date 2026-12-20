import { Px, type HiCanvas } from '../px';
import { K, registerIconPrefix } from './shared';
import { iconCanvas } from '../icons';

// ───────────────────────────── empty equipment slots ─────────────────────────────

/** Faded silhouette of what goes in an equipment slot (shown while the slot is empty). */
function slotIcon(slot: string): HiCanvas {
  const reuse: Record<string, string> = {
    head: 'helm:iron', cape: 'cape:iron', weapon: 'sword:iron', body: 'body:iron', shield: 'shield:iron', legs: 'legs:iron', feet: 'boots:iron',
    hands: 'gloves:iron', ammo: 'arrow:iron',
  };
  let src: HTMLCanvasElement;
  if (reuse[slot]) src = iconCanvas(reuse[slot]);
  else {
    const p = new Px(16, 16, K);
    const c = '#888888';
    if (slot === 'neck') {
      p.ellipse(8, 6, 5, 5, c); p.ellipse(8, 6, 4, 4, null);
      p.ellipse(8, 12, 2.4, 2.8, c);
    } else if (slot === 'ring') {
      p.ellipse(8, 9.5, 5, 5, c); p.ellipse(8, 9.5, 3.6, 3.6, null);
      p.ellipse(8, 4, 2.2, 1.8, c);
    }
    src = p.done();
  }
  const out: HiCanvas = document.createElement('canvas');
  out.width = out.height = 16 * K;
  out.k = K;
  const ctx = out.getContext('2d')!;
  // tint to one parchment-brown tone but let a little of the shading show, so it reads as a shape
  ctx.filter = 'grayscale(1)';
  ctx.drawImage(src, 0, 0);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = '#9a8460';
  ctx.fillRect(0, 0, out.width, out.height);
  return out;
}

registerIconPrefix('slot', slotIcon);
