import { doorLeaf, type BuildingArt } from '../buildings';
import type { Renderer } from '../renderer';

export function drawBuilding(rv: Renderer, bd: { art: BuildingArt; alpha: number }, open: boolean, now: number) {
  const { ctx } = rv;
  const a = bd.art;
  ctx.globalAlpha = bd.alpha;
  rv.blit(a.canvas, a.ox, a.oy);
  if (!open) rv.blit(doorLeaf(), a.doorX, a.doorY);
  if (a.smoke) {
    // lazy chimney smoke drifting off to the east
    for (let i = 0; i < 4; i++) {
      const ph = (now / 2800 + i / 4) % 1;
      const x = a.smoke.x + ph * 7 + Math.sin(ph * 5 + i) * 1.5;
      const y = a.smoke.y - ph * 24;
      ctx.globalAlpha = bd.alpha * 0.55 * (1 - ph) * Math.min(1, ph * 6);
      ctx.fillStyle = '#f6f2ea';
      ctx.beginPath();
      ctx.arc(rv.sx(x), rv.sy(y), (1.6 + ph * 3.4) * rv.scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
