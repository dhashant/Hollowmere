/*
 * Slaying contracts (docs/05 §3, the Shard Hunt): Pell's contract board in the Gilded Goose hands
 * them out once *What Grisk Ate* is done. A contract names a kind of creature and a count; kills
 * on contract give Slaying XP, and finishing one pays at the board.
 */

export interface SlayTaskDef {
  id: string;
  /** Plural, for messages: "giant rats". */
  name: string;
  /** Every creature id that counts. */
  npcs: string[];
  level: number;
  min: number;
  max: number;
  /** Where to find them, shown when the contract is given. */
  where: string;
}

export const SLAY_TASKS: SlayTaskDef[] = [
  { id: 'rats', name: 'rats', npcs: ['giant_rat', 'dock_rat', 'farm_rat', 'sewer_rat'], level: 1, min: 12, max: 20, where: 'Rats of any kind: the farm south of the river, the Gullwind dock yard, the sewers.' },
  { id: 'gulls', name: 'gulls', npcs: ['gull'], level: 1, min: 8, max: 14, where: 'Gulls: the Gullwind shore and the brook mouth.' },
  { id: 'cows', name: 'cows', npcs: ['cow'], level: 1, min: 8, max: 12, where: "Cows: Odo's pasture. He's agreed, for a share of the beef." },
  { id: 'chickens', name: 'chickens', npcs: ['chicken'], level: 1, min: 10, max: 15, where: "Chickens: Odo's coop. Not Duchess." },
  { id: 'sewer_rats', name: 'sewer rats', npcs: ['sewer_rat'], level: 5, min: 10, max: 16, where: 'Sewer rats: the rat runs under Brindlewick.' },
];

export const SLAY_TASK: Record<string, SlayTaskDef> = Object.fromEntries(SLAY_TASKS.map((t) => [t.id, t]));

/** Slaying XP per kill on contract: twice the creature's hitpoints. */
export const SLAY_XP_PER_HP = 2;
/** Paid at the board for a finished contract, per kill: coins, and Slaying XP on top. */
export const SLAY_PAY_COINS = 6;
export const SLAY_PAY_XP = 4;
