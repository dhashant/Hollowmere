export interface Pt { x: number; y: number }

export type Walkable = (x: number, y: number) => boolean;

const DIRS: [number, number, number][] = [
  [1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10],
  [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14],
];

/** Moving (x,y) -> (x+dx, y+dy) is legal: target walkable and no diagonal corner-cutting. */
export function canStep(walk: Walkable, x: number, y: number, dx: number, dy: number): boolean {
  if (!walk(x + dx, y + dy)) return false;
  if (dx !== 0 && dy !== 0) return walk(x + dx, y) && walk(x, y + dy);
  return true;
}

/**
 * A* over an 8-connected grid. `goals` is a set of acceptable end tiles (e.g. all tiles adjacent to
 * a tree). Returns the path excluding the start tile, [] if already at a goal, or null if unreachable.
 * If no goal is reachable and `closestFallback` is set, returns a path to the explored tile closest
 * to `target`, so clicking an unreachable spot still walks you as near as possible.
 */
export function findPath(
  walk: Walkable,
  start: Pt,
  goals: Pt[],
  opts: { maxNodes?: number; closestFallback?: boolean; target?: Pt } = {},
): Pt[] | null {
  const key = (x: number, y: number) => x * 65536 + y;
  const goalSet = new Set(goals.map((g) => key(g.x, g.y)));
  if (goalSet.has(key(start.x, start.y))) return [];
  const target = opts.target ?? goals[0];
  if (!target) return null;
  const maxNodes = opts.maxNodes ?? 4000;

  const h = (x: number, y: number) => {
    let best = Infinity;
    for (const g of goals) {
      const dx = Math.abs(g.x - x), dy = Math.abs(g.y - y);
      best = Math.min(best, 10 * Math.max(dx, dy) + 4 * Math.min(dx, dy));
    }
    return best;
  };

  // Binary heap of [f, key]
  const heap: [number, number][] = [];
  const push = (f: number, k: number) => {
    heap.push([f, k]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };

  const g = new Map<number, number>();
  const came = new Map<number, number>();
  const sk = key(start.x, start.y);
  g.set(sk, 0);
  push(h(start.x, start.y), sk);
  let explored = 0;
  let bestKey = sk;
  let bestDist = Infinity;

  const rebuild = (k: number): Pt[] => {
    const path: Pt[] = [];
    while (k !== sk) {
      path.push({ x: Math.floor(k / 65536), y: k % 65536 });
      k = came.get(k)!;
    }
    return path.reverse();
  };

  while (heap.length && explored < maxNodes) {
    const [, k] = pop();
    const x = Math.floor(k / 65536), y = k % 65536;
    if (goalSet.has(k)) return rebuild(k);
    explored++;
    const d = Math.abs(x - target.x) + Math.abs(y - target.y);
    if (d < bestDist) { bestDist = d; bestKey = k; }
    const gk = g.get(k)!;
    for (const [dx, dy, cost] of DIRS) {
      if (!canStep(walk, x, y, dx, dy)) continue;
      const nk = key(x + dx, y + dy);
      const ng = gk + cost;
      if (ng < (g.get(nk) ?? Infinity)) {
        g.set(nk, ng);
        came.set(nk, k);
        push(ng + h(x + dx, y + dy), nk);
      }
    }
  }
  if (opts.closestFallback && bestKey !== sk) return rebuild(bestKey);
  return null;
}

export const neighbours8 = (p: Pt): Pt[] => DIRS.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }));
export const neighbours4 = (p: Pt): Pt[] => DIRS.slice(0, 4).map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }));
export const chebyshev = (a: Pt, b: Pt) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const isCardinalAdjacent = (a: Pt, b: Pt) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
