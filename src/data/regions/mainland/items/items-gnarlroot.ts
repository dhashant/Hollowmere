import type { Bonuses, DamageType } from '../../../../game/combat';
import type { EquipSlot, ItemDef } from '../../../items';
import { PATH_IDS, PATHS, type Path } from '../../../shards';

/*
 * Gnarlroot Hollow's drops (S17, docs/03 §1.1 and §3, docs/07 §1): the Rootwoven tier, Shard I, and
 * Old Gnarl's bow and Thornheart set, each in three Path variants.
 */

/** Rootwoven (tier 2, Defence 25): bark and living root woven over a frame. Turns arrows and spells, but an edge bites it. */
function rootwoven(): ItemDef[] {
  const parts: [string, string, EquipSlot, number, number][] = [
    ['helm', 'Rootwoven helm', 'head', 8, 700], ['platebody', 'Rootwoven platebody', 'body', 27, 2200], ['platelegs', 'Rootwoven platelegs', 'legs', 16, 1400],
  ];
  return parts.map(([kind, name, slot, def, value]) => ({
    id: `rootwoven_${kind}`, name, examine: 'Bark and living root, woven tight over a frame of green wood. It turns arrows and spells well. An axe or a sword bites into it.',
    icon: `${kind === 'platebody' ? 'body' : kind === 'platelegs' ? 'legs' : 'helm'}:rootwoven`, value, trade: 'metal' as const,
    equip: { slot, reqs: { defence: 25 }, bonuses: { def, defT: { edge: -Math.round(def * 0.15), point: Math.round(def * 0.05), blunt: Math.round(def * 0.1), ranged: Math.round(def * 0.2), magic: Math.round(def * 0.15) } } },
  }));
}

/** How each Path shapes a Thornheart piece: its defence, its bonus to every style, and what else it does. */
/** `style`: the bonus to every style on the body, and on the other pieces. */
const SHAPE: Record<Path, { def: number; body: number; other: number }> = { draw: { def: 0.85, body: 4, other: 2 }, seal: { def: 1.2, body: 1, other: 0 }, mend: { def: 1, body: 2, other: 1 } };

const NAMES: Record<Path, string> = { draw: 'thorn-red', seal: 'ironbark-grey', mend: 'spring-green' };

/** The four Thornheart pieces in one Path's variant (Defence 25). */
function thornheart(path: Path): ItemDef[] {
  const pieces: [string, string, EquipSlot, number, string, string][] = [
    ['helm', 'helm', 'head', 8, 'helm', 'A crown of living thorn grown around a hollow of green wood.'],
    ['body', 'cuirass', 'body', 27, 'body', 'A breastplate of grown bark, the grain running round it like a ring in a tree.'],
    ['legs', 'greaves', 'legs', 16, 'legs', 'Leg guards of root, bound with green cord.'],
    ['gloves', 'grasp', 'hands', 3, 'gloves', 'Gloves of bark and sinew that hold a bow-string as if it were a branch.'],
  ];
  const s = SHAPE[path];
  return pieces.map(([kind, noun, slot, def, icon, flavour]) => {
    const bonuses: Partial<Bonuses> = { def: Math.round(def * s.def) };
    const k = slot === 'body' ? s.body : s.other;
    if (k) Object.assign(bonuses, { atk: k, str: k, rng: k, mag: k });
    const defT: Partial<Record<DamageType, number>> = { edge: -Math.round(bonuses.def! * 0.1), ranged: Math.round(bonuses.def! * 0.15), magic: Math.round(bonuses.def! * 0.1) };
    return {
      id: `thornheart_${kind}_${path}`, name: `Thornheart ${noun} · ${PATHS[path].name}`, icon: `${icon}:thorn_${path}`, value: 4000, unique: true, uniqueSource: 'Old Gnarl',
      examine: `${flavour} It is ${NAMES[path]}, the colour of the ${PATHS[path].name} Path. ${path === 'draw' ? 'It gives up some guarding for sharper blows.' : path === 'seal' ? 'It gives up edge for guarding.' : 'It makes food go further.'} Wear Defence 25.`,
      equip: {
        slot, reqs: { defence: 25 }, bonuses: slot === 'hands' ? bonuses : { ...bonuses, defT },
        ...(path === 'mend' ? { foodBoost: 0.02 } : {}),
        look: { color: path === 'draw' ? '#8a3a2e' : path === 'seal' ? '#7a8478' : '#5e8a48', trim: path === 'draw' ? '#d89a58' : path === 'seal' ? '#c8d0c0' : '#d8d078', glow: '#a8d870', style: 'plate' as const },
      },
    };
  });
}

/** Old Gnarl's bow in its three Path variants (docs/07 §1). */
const BOWS: ItemDef[] = [
  { id: 'rotwood_bow', name: 'Rotwood Bow', icon: 'bow:rotwood', value: 2500, unique: true, uniqueSource: 'Old Gnarl',
    examine: 'The Gnarlwood bow, drawn on the Shard and left to rot at the heart. One arrow in four poisons what it hits. It drinks from the wielder, too: you lose 1 HP now and then.',
    equip: { slot: 'weapon', reqs: { ranged: 25 }, bonuses: { rng: 22 }, speed: 4, range: 7, twoHanded: true, poison: 0.25, selfDrain: 33 } },
  { id: 'ironbark_bow', name: 'Ironbark Bow', icon: 'bow:ironbark', value: 2500, unique: true, uniqueSource: 'Old Gnarl',
    examine: 'The Gnarlwood bow, sealed and set hard as iron. No tricks in it, only a stronger draw: +4 ranged strength.',
    equip: { slot: 'weapon', reqs: { ranged: 25 }, bonuses: { rng: 22, rngStr: 4 }, speed: 4, range: 7, twoHanded: true } },
  { id: 'greenheart_bow', name: 'Greenheart Bow', icon: 'bow:greenheart', value: 2500, unique: true, uniqueSource: 'Old Gnarl',
    examine: 'The Gnarlwood bow, mended and still growing. Each hit on a creature the Shard has touched gives you 1 HP back.',
    equip: { slot: 'weapon', reqs: { ranged: 25 }, bonuses: { rng: 22 }, speed: 4, range: 7, twoHanded: true, healOnHit: 1 } },
];

export const GNARLROOT_ITEMS: ItemDef[] = [
  ...rootwoven(),
  ...PATH_IDS.flatMap(thornheart),
  ...BOWS,
  { id: 'shard_one', name: 'Shard I', icon: 'shard', value: 0, tradeable: false,
    examine: 'A sliver of the Choirglass the size of a hand, still warm, still faintly ringing. It wants something done with it. Quest item.' },
];
