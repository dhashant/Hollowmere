/**
 * Auto-discovered content registries (docs/16 §5). A content file joins the game by its name and
 * its exports alone: no shared list is edited, so agents working on different regions never touch
 * the same lines.
 *
 * - `quests-*.ts` export one `*_QUESTS` record each.
 * - `dialogues-*.ts` export one `extend*Dialogues` function each (applied to the dialogue table).
 * - Either kind may export `PACK_ORDER` (a number, default 100). Lower runs first; ties go by file
 *   name. Dialogue extensions edit entries that earlier ones added, so the order matters there.
 */
type Mod = Record<string, unknown>;

function ordered(mods: Record<string, Mod>): [string, Mod][] {
  const order = (m: Mod) => (typeof m.PACK_ORDER === 'number' ? m.PACK_ORDER : 100);
  return Object.entries(mods).sort(([pa, a], [pb, b]) => order(a) - order(b) || (pa < pb ? -1 : 1));
}

/** Merge every exported record whose name ends in `_QUESTS`. */
export function discoverRecords<T>(mods: Record<string, Mod>, suffix: string): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [, m] of ordered(mods)) {
    for (const [name, value] of Object.entries(m)) {
      if (name.endsWith(suffix) && value && typeof value === 'object') Object.assign(out, value);
    }
  }
  return out;
}

/** Every exported function whose name starts with `extend`, in pack order. */
export function discoverExtenders<A extends unknown[]>(mods: Record<string, Mod>): ((...a: A) => void)[] {
  const out: ((...a: A) => void)[] = [];
  for (const [, m] of ordered(mods)) {
    for (const [name, value] of Object.entries(m)) {
      if (name.startsWith('extend') && typeof value === 'function') out.push(value as (...a: A) => void);
    }
  }
  return out;
}

/** Concatenate every exported array whose name ends in `suffix` (items, creatures, recipes). */
export function discoverLists<T>(mods: Record<string, Mod>, suffix: string): T[] {
  const out: T[] = [];
  for (const [, m] of ordered(mods)) {
    for (const [name, value] of Object.entries(m)) {
      if (name.endsWith(suffix) && Array.isArray(value)) out.push(...(value as T[]));
    }
  }
  return out;
}
