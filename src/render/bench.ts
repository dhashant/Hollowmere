import { TICK_MS } from '../core/constants';
import type { Game } from '../game/game';
import type { Renderer } from './renderer';

/*
 * Ground rendering benchmark (`?bench=1`, best on `?cmd=goto testfield`). Runs synchronously at
 * startup: renders the first frame (painting the chunks in view at once), then runs the player
 * east and north across the map at 60 frames per second of simulated time, so the background
 * painter gets the same few milliseconds per frame it would in play. Reports frame times,
 * chunks painted in a hurry (each one would be a visible stall) and image memory. Frame times
 * include finishing the frame's drawing, which in play happens when the frame is shown.
 */

export interface BenchResult {
  map: string; canvas: string; loadMs: number; loadChunks: number; frames: number;
  avgMs: number; p95Ms: number; maxMs: number; maxAt: number; slowFrames: number; stalls: number;
  chunksCached: number; chunksTotal: number; chunkMB: number; mapMB: number; totalMB: number;
  painted: number; msPerChunk: number; maxWorkMs: number;
}

const FPS = 60;
const RUN_TILES_PER_TICK = 2;

export function runGroundBench(renderer: Renderer, game: Game): BenchResult {
  const p = game.player;
  const { width, height } = game.world;
  const clampX = (x: number) => Math.max(2, Math.min(width - 3, x));
  const clampY = (y: number) => Math.max(2, Math.min(height - 3, y));
  const start = { x: p.x, y: p.y };
  const legs = [{ x: clampX(start.x + 110), y: start.y }, { x: clampX(start.x + 110), y: clampY(start.y - 38) }];

  let now = 1000;
  const t0 = performance.now();
  renderer.render(now, 1);
  const loadMs = performance.now() - t0;
  const stallsAtLoad = renderer.groundStats().syncPaints;

  const times: number[] = [];
  const framesPerTick = Math.round((TICK_MS / 1000) * FPS);
  let pos = { ...start };
  for (const leg of legs) {
    while (pos.x !== leg.x || pos.y !== leg.y) {
      const next = {
        x: pos.x + Math.sign(leg.x - pos.x) * Math.min(RUN_TILES_PER_TICK, Math.abs(leg.x - pos.x)),
        y: pos.y + Math.sign(leg.y - pos.y) * Math.min(RUN_TILES_PER_TICK, Math.abs(leg.y - pos.y)),
      };
      p.px = pos.x; p.py = pos.y; p.x = next.x; p.y = next.y;
      for (let f = 1; f <= framesPerTick; f++) {
        now += 1000 / FPS;
        const a = performance.now();
        renderer.render(now, f / framesPerTick);
        // Reading a pixel makes the browser finish this frame's drawing now. Without it, frames
        // that are never shown pile up and get drawn in multi-second bursts.
        renderer.ctx.getImageData(0, 0, 1, 1);
        times.push(performance.now() - a);
      }
      pos = next;
    }
  }
  // put the player back
  p.x = p.px = start.x; p.y = p.py = start.y;

  const s = renderer.groundStats();
  const sorted = [...times].sort((a, b) => a - b);
  const mb = (b: number) => Math.round((b / 1048576) * 10) / 10;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return {
    map: game.map.id, canvas: `${renderer.canvas.width}×${renderer.canvas.height} @${renderer.scale}x`,
    loadMs: r1(loadMs), loadChunks: stallsAtLoad, frames: times.length,
    avgMs: r1(times.reduce((a, b) => a + b, 0) / times.length), p95Ms: r1(sorted[Math.floor(sorted.length * 0.95)]),
    maxMs: r1(sorted[sorted.length - 1]), maxAt: times.indexOf(sorted[sorted.length - 1]), slowFrames: times.filter((t) => t > 1000 / FPS).length,
    stalls: s.syncPaints - stallsAtLoad,
    chunksCached: s.chunks, chunksTotal: s.total, chunkMB: mb(s.bytes), mapMB: mb(s.mapBytes + s.overlayBytes),
    totalMB: mb(s.bytes + s.mapBytes + s.overlayBytes), painted: s.painted, msPerChunk: r1(s.paintMs / Math.max(1, s.painted)), maxWorkMs: r1(s.maxWorkMs),
  };
}
