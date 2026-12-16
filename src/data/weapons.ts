import type { DamageType, MeleeStyle, MeleeType } from '../game/combat';

/*
 * Weapon families (docs/03 §1.3): what a weapon is decides how it fights. The roster is drawn from
 * the arms of the British Isles' countryside and wars: the falchion, the bill grown out of the
 * hedger's billhook, the threshing flail, the quarterstaff, the shepherd's sling and a rowan rod.
 * Style names come from old English fencing terms (the downright blow, the guardant ward).
 *
 * Each melee family names its three styles: Accurate, Aggressive and Defensive (the skill they
 * train) and the type of hit each deals. A weapon's family comes from its icon ("bill:bronze").
 */

export type WeaponFamily =
  | 'unarmed' | 'dagger' | 'sword' | 'falchion' | 'flail' | 'bill' | 'fork' | 'quarterstaff' | 'axe' | 'pickaxe'
  | 'warhammer' | 'poleaxe' | 'staff' | 'wand' | 'bow' | 'longbow' | 'crossbow' | 'sling';

export interface FightStyle {
  style: MeleeStyle;
  name: string;
  type: MeleeType;
}

const trio = (a: [string, MeleeType], b: [string, MeleeType], c: [string, MeleeType]): FightStyle[] => [
  { style: 'accurate', name: a[0], type: a[1] },
  { style: 'aggressive', name: b[0], type: b[1] },
  { style: 'defensive', name: c[0], type: c[1] },
];

/** The styles of each family that swings: staffs and rods swing too, when no spell is chosen. */
export const FAMILY_STYLES: Record<Exclude<WeaponFamily, 'bow' | 'longbow' | 'crossbow' | 'sling'>, FightStyle[]> = {
  unarmed: trio(['Jab', 'blunt'], ['Haymaker', 'blunt'], ['Guard', 'blunt']),
  dagger: trio(['Prick', 'point'], ['Rake', 'edge'], ['Close', 'point']),
  sword: trio(['Thrust', 'point'], ['Downright', 'edge'], ['Guardant', 'edge']),
  falchion: trio(['Draw-cut', 'edge'], ['Hew', 'edge'], ['Ward', 'edge']),
  flail: trio(['Thresh', 'blunt'], ['Overhand', 'blunt'], ['Wheel', 'blunt']),
  bill: trio(['Push', 'point'], ['Hook', 'edge'], ['Brace', 'point']),
  fork: trio(['Prong', 'point'], ['Toss', 'point'], ['Brace', 'point']),
  quarterstaff: trio(['Rap', 'blunt'], ['Quarter', 'blunt'], ['Bar', 'blunt']),
  axe: trio(['Bite', 'edge'], ['Cleave', 'edge'], ['Haft', 'blunt']),
  pickaxe: trio(['Pick', 'point'], ['Drive', 'point'], ['Haft', 'blunt']),
  warhammer: trio(['Pierce', 'point'], ['Hammer', 'blunt'], ['Cover', 'blunt']),
  poleaxe: trio(['Point', 'point'], ['Cleaver', 'edge'], ['Poll', 'blunt']),
  staff: trio(['Knock', 'blunt'], ['Thump', 'blunt'], ['Ward', 'blunt']),
  wand: trio(['Tap', 'blunt'], ['Swat', 'blunt'], ['Ward', 'blunt']),
};

/** What each family is called in the Combat tab (a wand is a rod here). */
export const FAMILY_NAMES: Record<WeaponFamily, string> = {
  unarmed: 'fists', dagger: 'dagger', sword: 'sword', falchion: 'falchion', flail: 'flail', bill: 'bill', fork: 'fork',
  quarterstaff: 'quarterstaff', axe: 'axe', pickaxe: 'pickaxe', warhammer: 'warhammer', poleaxe: 'poleaxe',
  staff: 'staff', wand: 'rod', bow: 'bow', longbow: 'longbow', crossbow: 'crossbow', sling: 'sling',
};

/** What each family is good at, for the Combat tab's tooltip. */
export const FAMILY_NOTE: Record<WeaponFamily, string> = {
  unarmed: 'Bare fists: weak, and blunt.',
  dagger: 'Quick and close; pricks with the point.',
  sword: 'The all-rounder: the point or the edge.',
  falchion: 'A heavy cleaver of a sword: all edge, and it hews hard.',
  flail: 'The threshing flail: its swinging head goes round a guard and ignores part of armour.',
  bill: 'The hedger\'s bill on a long haft: two hands, reaches two tiles in a straight line.',
  fork: 'A long-hafted fork: two hands, reaches two tiles in a straight line.',
  quarterstaff: 'Six foot of ash in both hands: blunt, and it turns aside one melee hit in five.',
  axe: 'A tool first: bites with the edge, slowly.',
  pickaxe: 'A tool first: picks with the point, slowly.',
  warhammer: 'A heavy two-handed hammer: damaging blows can stagger a foe.',
  poleaxe: 'Two hands; its spike, axe and hammer strike with point, edge and blunt force.',
  staff: 'Aims your spells; a knock in a pinch.',
  wand: 'Quicker, weaker spells, one hand free.',
  bow: 'Fires the arrows in your ammo slot.',
  longbow: 'A slow, powerful bow with long reach; fires arrows.',
  crossbow: 'An accurate bolt-shooter; can be used with a shield.',
  sling: 'Throws the stones in your ammo slot. They land blunt.',
};

const FAMILIES = new Set<string>(Object.keys(FAMILY_NAMES).filter((f) => f !== 'unarmed'));

/** The family of a weapon icon (`flail:bronze` → flail). Anything else counts as a fist. */
export function familyOfIcon(icon: string | undefined): WeaponFamily {
  const kind = icon?.split(':')[0] ?? '';
  return FAMILIES.has(kind) ? (kind as WeaponFamily) : 'unarmed';
}

/** The styles a family fights with, or null for bows and slings (they shoot). */
export function stylesOf(f: WeaponFamily): FightStyle[] | null {
  return f === 'bow' || f === 'longbow' || f === 'crossbow' || f === 'sling' ? null : FAMILY_STYLES[f];
}

/** The type of hit a family deals in a style. */
export function hitType(f: WeaponFamily, style: MeleeStyle): DamageType {
  const s = stylesOf(f);
  return s ? s.find((x) => x.style === style)!.type : 'ranged';
}

/** Ammo each shooting family fires: bows take arrows, slings take stones. */
export const AMMO_FOR: Partial<Record<WeaponFamily, (ammoId: string) => boolean>> = {
  bow: (id) => id.endsWith('arrow'),
  longbow: (id) => id.endsWith('arrow'),
  crossbow: (id) => id.endsWith('_bolt'),
  sling: (id) => id.endsWith('stones'),
};

/** Flail hits ignore this share of a target's positive defence bonus. */
export const FLAIL_PIERCE = 0.25;
/** A quarterstaff turns aside this share of melee hits against you (they do half). */
export const STAFF_PARRY = 0.2;
/** A damaging warhammer blow can stagger a foe for two ticks. */
export const HAMMER_STAGGER = 0.25;
/** Rod casts: a tick quicker than a staff's, for this share of the max hit. */
export const ROD_SPEED = 4;
export const ROD_POWER = 0.8;
/** Bills and forks reach this many tiles in a straight line. */
export const BILL_REACH = 2;
export const REACHES = (f: WeaponFamily) => f === 'bill' || f === 'fork';

export const TYPE_NAMES: Record<string, string> = {
  point: 'Point', edge: 'Edge', blunt: 'Blunt', ranged: 'Ranged', magic: 'Magic',
  gale: 'Gale', tide: 'Tide', stone: 'Stone', ember: 'Ember',
};
