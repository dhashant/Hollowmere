/*
 * The lore journal: old texts found in the world, collected in sets (docs/lore/02-lore.md §6).
 * A set shows in the journal once its first piece is found; missing pieces show as gaps.
 * Pieces are added as the quests that give them are built.
 */

export interface LorePiece {
  id: string;
  set: string;
  /** Its place in the set, from 1. */
  n: number;
  title: string;
  /** HTML (trusted: written here, never from the player). */
  text: string;
}

export interface LoreSet { id: string; name: string; size: number }

export const LORE_SETS: LoreSet[] = [
  { id: 'hesper', name: "Hesper's Letters", size: 6 },
  { id: 'rhymes', name: "Children's Rhymes", size: 9 },
  { id: 'lament', name: 'The Lament of the Hum', size: 12 },
  { id: 'dispatches', name: 'Glass War Dispatches', size: 10 },
  { id: 'charter', name: 'The Delving Charter', size: 5 },
  { id: 'ledgers', name: "The Wellwright's Ledgers", size: 8 },
  { id: 'maelis', name: 'A Wellwright\'s Journal', size: 7 },
];

export const LORE_SET: Record<string, LoreSet> = Object.fromEntries(LORE_SETS.map((s) => [s.id, s]));

const pieces: LorePiece[] = [
  {
    id: 'hesper_1', set: 'hesper', n: 1, title: 'To my sister, in Brindlewick',
    text: '<p>Ada, the dark is very long this year, and the boats come home by guesswork. I have set a candle in every window of the harbour row: red where the rocks are, white where the quay is clear, green where a boat is still out. The men have learned to read them. Old Tobin calls it my signal code.</p><p>I call it keeping a light for them. Some of the women want to help. We are going to need a great deal more wax.</p><p class="sig">Hesper</p>',
  },
];

export const LORE: Record<string, LorePiece> = Object.fromEntries(pieces.map((p) => [p.id, p]));
