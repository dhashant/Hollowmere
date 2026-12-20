import { LORE } from '../data/lore';
import { MAP_BUILDERS } from '../data/maps';
import { buildSaltmarrow } from '../data/maps/saltmarrow';
import { QUESTS } from '../data/quests';
import { Game } from '../game/game';
import { type SaveData, serialize } from '../game/save';
import { SKILLS, type Skill, xpForLevel } from '../game/skills';
import { FOG_CELL } from '../game/systems/shared';

/**
 * The playtest save (`npm run save:playtest`): a character at the end of S12, as the playthrough stood,
 * so everything after it (Mossgrove's quests, Copperhill, the Old Quarry, the Company Way, Hammer Time,
 * Tap Twice, the Warren, the Hill Fort) can be played in order from the first minute. Import it
 * from Settings, Import.
 */

/** Mossgrove's and Copperhill's quests (S13, S14): the playtest character hasn't done these yet. */
export const S13_S14_QUESTS = ['woodcutters_camp', 'lost_in_the_woods', 'tracks_in_the_moss', 'take_whats_given', 'scratch_and_catch', 'wolf_at_the_door', 'elder_stump', 'copper_seam'];
/** Quests built from S15 on. */
export const NEW_QUESTS = ['company_way', 'hammer_time', 'tap_twice', 'warchiefs_toll', 'old_forms', 'hill_fort'];
/** Lore from the same content. */
const NEW_LORE = /^(charter_1|dispatches_)/;

const LEVELS: Partial<Record<Skill, number>> = {
  attack: 25, strength: 25, defence: 25, vitality: 25, ranged: 22, magic: 15, devotion: 10,
  mining: 25, smithing: 25, woodcutting: 22, fishing: 20, cooking: 22,
};
const DEFAULT_LEVEL = 18;

/** The best Hobb's shop and the world offered by the end of S12: iron weapons, a steel set, leather. */
const WORN = ['iron_falchion', 'wooden_shield', 'steel_helm', 'steel_platebody', 'steel_platelegs', 'leather_boots', 'leather_gloves'];
const PACK: [string, number][] = [
  ['herring', 18], ['bronze_pickaxe', 1], ['hammer', 1], ['steel_axe', 1], ['tinderbox', 1], ['knife', 1], ['fishing_rod', 1],
];
const BANK: [string, number][] = [
  ['coins', 50000],
  // Spare weapons by style, and the uniques reachable by then (the Rat-King's)
  ['grisk_fork', 1], ['grisk_crown', 1], ['iron_sword', 1], ['iron_flail', 1], ['iron_bill', 1], ['iron_shod_quarterstaff', 1], ['iron_dagger', 1],
  // A ranged and a magic kit
  ['willow_shortbow', 1], ['steel_arrow', 500], ['ranger_boots', 1], ['leather_body', 1], ['leather_cowl', 1],
  ['driftwood_staff', 1], ['gale_glyph', 300], ['tide_glyph', 300], ['stone_glyph', 300], ['ember_glyph', 300],
  ['trout', 40], ['herring', 60], ['bronze_bar', 20], ['coal', 40],
];

export function buildPlaytestSave(): SaveData {
  const g = new Game(buildSaltmarrow(), 42);
  const p = g.player;
  p.name = 'Playtest';
  g.enterMap('mainland', 72, 66);
  // Stand in Brindlewick, a few steps from Sergeant Cord, who gives most of the new quests
  const cord = g.npcs.find((n) => n.def.id === 'cord');
  if (!cord) throw new Error('Sergeant Cord is not on the mainland');
  const spot = g.world.nearestFree(cord.x, cord.y + 3);
  g.teleport(spot.x, spot.y);
  g.player.flags.home_mainland = true;

  // Every quest built by the end of S12, done; the later ones untouched
  for (const q of Object.values(QUESTS)) if (!NEW_QUESTS.includes(q.id) && !S13_S14_QUESTS.includes(q.id)) p.quests[q.id] = q.completeStage;
  for (const f of ['wreck_searched', 'wren_tools', 'met_juno', 'ferried', 'charted_mainland', 'sewer_shortcut']) p.flags[f] = true;
  for (const id of Object.keys(LORE)) if (!NEW_LORE.test(id)) g.addLore(id);

  for (const s of SKILLS) p.xp[s] = xpForLevel(LEVELS[s] ?? DEFAULT_LEVEL);
  g.recalcLevels();
  p.devPoints = p.levels.devotion;

  for (const id of WORN) {
    g.giveItem(id);
    g.equip(p.inventory.findIndex((x) => x?.id === id));
  }
  for (const [id, n] of PACK) g.giveItem(id, n);
  for (const [id, n] of BANK) p.bank.push({ id, qty: n }); // the bank stacks everything

  // Saltmarrow is known; the mainland is explored as you go
  const m = MAP_BUILDERS.saltmarrow();
  p.explored.saltmarrow = new Uint8Array(Math.ceil(m.width / FOG_CELL) * Math.ceil(m.height / FOG_CELL)).fill(1);

  p.curHp = p.maxHp;
  g.tick();
  return serialize(g);
}
