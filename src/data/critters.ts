import type { CreatureKind } from './npcs';

/**
 * Critters (docs/10 §4.1): a light kind of creature that brings a habitat to life. They never
 * fight, drop nothing, aren't saved, and don't block the way. Each is spawned by its habitat
 * (`MapData.critters`) and shares a short list of behaviours, set by these fields.
 */
export interface CritterDef {
  id: string;
  name: string;
  examine: string;
  /** The creature sprite (`sprites.ts`). */
  sprite: CreatureKind;
  /** What it moves over: walkable land, open water, or anything (it flies). */
  medium: 'land' | 'water' | 'air';
  /** How far it strays from home, in tiles. */
  range: number;
  /** Chance each tick of a step, when calm (wander). */
  move: number;
  /** Chance each tick of putting its head down to graze, when calm. */
  graze?: number;
  /** The player within this many tiles sets it off. */
  scare?: number;
  /** What it does then: run away (flee), take off and land elsewhere (fly), or dive into the nearest tree (hide). */
  react?: 'flee' | 'fly' | 'hide';
  /** Tiles a tick when reacting. */
  dash?: number;
  /** Always on the wing, a little off the ground (butterflies, bees, dragonflies). */
  hover?: boolean;
  /** Follows the nearest critter of this id (ducklings after a duck). */
  follow?: string;
  /** Chance each tick of a call (a seal's bark): shows its second frame for two ticks. */
  call?: number;
  /** The pose it takes on the water (ducks swim). */
  swimPose?: string;
}

const defs: CritterDef[] = [
  // meadows
  { id: 'rabbit', name: 'Rabbit', examine: 'All ears and nerves.', sprite: 'rabbit', medium: 'land', range: 4, move: 0.12, graze: 0.3, scare: 4, react: 'flee', dash: 2 },
  { id: 'butterfly', name: 'Butterfly', examine: 'It never seems to decide where it is going.', sprite: 'butterfly', medium: 'air', range: 3, move: 0.5, hover: true },
  { id: 'bee', name: 'Bumblebee', examine: 'Busy, and much too heavy to fly. It flies anyway.', sprite: 'bee', medium: 'air', range: 2, move: 0.6, hover: true },
  // fields and farm
  { id: 'sheep', name: 'Sheep', examine: 'It looks at you, chewing, and decides you are not grass.', sprite: 'sheep', medium: 'land', range: 6, move: 0.06, graze: 0.5 },
  { id: 'pig', name: 'Pig', examine: 'Rooting for something only it knows about.', sprite: 'pig', medium: 'land', range: 3, move: 0.08, graze: 0.45 },
  { id: 'hen', name: 'Hen', examine: 'She has opinions about where you are standing.', sprite: 'chicken', medium: 'land', range: 3, move: 0.15, graze: 0.3, scare: 1, react: 'flee', dash: 1 },
  // wood edges
  { id: 'deer', name: 'Roe deer', examine: 'Perfectly still, watching you with enormous eyes.', sprite: 'deer', medium: 'land', range: 5, move: 0.05, graze: 0.35, scare: 6, react: 'flee', dash: 2 },
  { id: 'squirrel', name: 'Red squirrel', examine: 'A flick of a tail and it is gone.', sprite: 'squirrel', medium: 'land', range: 4, move: 0.2, scare: 3, react: 'hide', dash: 2 },
  { id: 'robin', name: 'Robin', examine: 'It follows gardeners about, hoping for worms.', sprite: 'robin', medium: 'land', range: 3, move: 0.15, scare: 2, react: 'fly', dash: 2 },
  // water
  { id: 'duck', name: 'Mallard', examine: 'A drake in his best green.', sprite: 'duck', medium: 'water', range: 5, move: 0.2, swimPose: 'swim' },
  { id: 'duckling', name: 'Duckling', examine: 'It paddles twice as hard to keep up.', sprite: 'duckling', medium: 'water', range: 8, move: 0, follow: 'duck', swimPose: 'swim' },
  { id: 'heron', name: 'Grey heron', examine: 'Patient as a post, and much hungrier.', sprite: 'heron', medium: 'land', range: 2, move: 0.02, scare: 3, react: 'fly', dash: 2 },
  { id: 'frog', name: 'Frog', examine: 'It regards you with polite suspicion.', sprite: 'frog', medium: 'land', range: 2, move: 0.05, scare: 2, react: 'flee', dash: 1 },
  { id: 'dragonfly', name: 'Dragonfly', examine: 'A flash of blue, then somewhere else entirely.', sprite: 'dragonfly', medium: 'air', range: 4, move: 0.6, hover: true },
  // shore
  { id: 'crab', name: 'Shore crab', examine: 'It waves its claws at you, sideways.', sprite: 'crab', medium: 'land', range: 3, move: 0.15, scare: 2, react: 'flee', dash: 1 },
  { id: 'oystercatcher', name: 'Oystercatcher', examine: 'Loud, smart and very orange in the beak.', sprite: 'oystercatcher', medium: 'land', range: 3, move: 0.12, graze: 0.3, scare: 3, react: 'fly', dash: 2 },
  { id: 'seal', name: 'Grey seal', examine: 'It lolls on the rocks and barks at nobody in particular.', sprite: 'seal', medium: 'land', range: 0, move: 0, call: 0.03 },
  // towns
  { id: 'pigeon', name: 'Pigeon', examine: 'It has seen it all, and is not impressed.', sprite: 'pigeon', medium: 'land', range: 3, move: 0.15, graze: 0.35, scare: 1, react: 'fly', dash: 2 },
];

export const CRITTERS: Record<string, CritterDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
