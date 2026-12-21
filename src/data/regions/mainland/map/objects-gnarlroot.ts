import type { ObjectDef } from '../../../objects';

/** Gnarlroot Hollow's objects (S17): the roots that close the way, and the mouth once they are cut. */
export const GNARLROOT_OBJECTS: ObjectDef[] = [
  // Cut with any axe; it grows back (docs/04: "roots grab you; cut them with an axe").
  { id: 'root_tangle', name: 'Root tangle', examine: 'Roots as thick as a wrist, knotted across the passage. They twitch when you come near. An axe would cut through.', sprite: 'root_tangle', blocks: true, actions: ['Cut'],
    resource: { skill: 'woodcutting', tool: 'axe', yields: [{ item: 'logs', level: 1, xp: 12 }], interval: 4, successLow: 0.3, successHigh: 0.95, depleteChance: 1, depletedAs: 'root_cut', respawnTicks: 150, verb: 'You hack at the roots.' } },
  { id: 'root_cut', name: 'Cut roots', examine: 'Severed root-ends, weeping green sap. They are already stirring.', sprite: 'root_cut', blocks: false, actions: [] },
  // The entrance in Mossgrove: closed by roots until the Shard's chapter begins, open after.
  { id: 'hollow_mouth', name: 'Gnarlroot Hollow', examine: 'The roots have been cut back from a low mouth in the hill. Green light moves somewhere deep inside. Old Gnarl is down there.', sprite: 'hollow_mouth', blocks: true, actions: ['Enter'], wide: 2 },
  { id: 'hollow_mouth_part', name: 'Gnarlroot Hollow', examine: 'The roots have been cut back from a low mouth in the hill.', sprite: '', blocks: true, actions: ['Enter'] },
  // The Sleeping Grove (Bough & Bow T3): Hollin oaks that only look like timber; and, if you spared them, their deadfall.
  { id: 'sleeping_oak', name: 'Old oak', examine: 'An oak broad as a cart, and very still. Put your hand on it and it seems to breathe.', sprite: 'oak', blocks: true, actions: ['Look over'] },
  { id: 'deadfall', name: 'Hollin deadfall', examine: 'Fallen boughs gathered at the edge of the grove, left for friends of the Hollin. No axe needed: they are theirs to give.', sprite: 'deadfall', blocks: false, actions: ['Gather'],
    resource: { skill: 'woodcutting', tool: 'none', yields: [{ item: 'oak_logs', level: 1, xp: 20 }], interval: 5, successLow: 0.5, successHigh: 0.95, depleteChance: 0.35, depletedAs: 'deadfall_bare', respawnTicks: 60, verb: 'You gather the fallen boughs.' } },
  { id: 'deadfall_bare', name: 'Hollin deadfall', examine: 'Picked clean. The Hollin will leave more.', sprite: 'deadfall_bare', blocks: false, actions: [] },
];
