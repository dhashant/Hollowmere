import type { QuestDef } from '../../../../game/dialogue';
import { GNARL_SPAWN } from '../map/hollow';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 70;

/** Where the Hollow's mouth is on the mainland (Mossgrove). */
export const HOLLOW_MOUTH = { x: 178, y: 31 } as const;
/** Flags the Sleeping Grove sets: which side you took. */
export const GROVE_FELLED_FLAG = 'grove_felled';
export const HOLLIN_DEADFALL_FLAG = 'hollin_deadfall';

export const GNARLROOT_QUESTS: Record<string, QuestDef> = {
  thornheart: {
    id: 'thornheart', name: 'Thornheart', difficulty: 'Veteran', renown: 5, completeStage: 100,
    start: 'Ask Granna Tump in Copperhill about the Shards.',
    requirements: [], rewards: ['5 Renown', 'Combat XP', 'Shard I and your first Path', 'A Shard bow and a Thornheart set, on later kills'],
    journal: {
      0: 'Granna Tump says where the rock taps back, a Shard is near.',
      10: 'Something in Mossgrove has closed Gnarlroot Hollow with roots. Granna thinks a Shard is in there. I should cut the roots from the Hollow’s mouth.',
      20: 'The roots are cut. Old Gnarl holds the Hollow. I should go in and put him down, and mind the ground.',
      30: 'Old Gnarl is quiet. I have Shard I, and it wants something done with it. Granna will know what.',
      100: 'I chose what to do with Shard I. It will show in the gear Old Gnarl gives up.',
    },
    markers: {
      0: { npc: 'granna', map: 'mainland', label: 'Talk to Granna' },
      10: { ...HOLLOW_MOUTH, map: 'mainland', label: 'Cut the roots from the Hollow' },
      20: { ...GNARL_SPAWN, map: 'hollow', label: 'Face Old Gnarl' },
      30: { npc: 'granna', map: 'mainland', label: 'Take the Shard to Granna' },
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'kill' || ev.npc !== 'old_gnarl') return;
      const s = g.questStage('thornheart');
      if (s === 20) {
        g.setQuestStage('thornheart', 30);
        g.giveItem('shard_one');
        g.message('Old Gnarl comes apart in a long, green sigh, and the plate of glass in his chest drops into your hands: Shard I, humming. Take it to Granna.', 'quest');
      } else if (s === 30 && !g.owned('shard_one')) {
        g.giveItem('shard_one'); // lost it? He gives it again
        g.message('The Shard falls again, and you take it up.', 'quest');
      }
    },
  },

  sleeping_grove: {
    id: 'sleeping_grove', name: 'The Sleeping Grove', difficulty: 'Adept', renown: 3, completeStage: 100,
    start: 'Ask Merrit at the Mossgrove woodcutters’ camp about the east oaks.',
    requirements: [], rewards: ['3 Renown', 'Woodcutting and Fletching XP', 'Your side: coin and timber, or Hollin standing and deadfall to gather'],
    journal: {
      0: 'Merrit says there is good timber in the old oaks east of the camp.',
      10: 'Merrit wants me to look over the old oaks east of the camp and say whether they can be felled.',
      20: 'The oaks are not dead, but asleep: Hollin, rooted. Thessaly begged me to leave them. I must tell Merrit what I will do.',
      100: 'I told Merrit what I decided about the sleeping oaks.',
    },
    markers: {
      0: { npc: 'camp_sawyer', map: 'mainland', label: 'Talk to Merrit' },
      10: { x: 166, y: 61, map: 'mainland', label: 'Look over the old oaks' },
      20: { npc: 'camp_sawyer', map: 'mainland', label: 'Tell Merrit' },
    },
    onObject: (g, o) => {
      if (o.def.id !== 'sleeping_oak') return false;
      const stage = g.questStage('sleeping_grove');
      if (stage === 10) {
        g.setQuestStage('sleeping_grove', 20);
        g.message('Your hand on the bark, you feel it breathe. A woman sits beneath them with her eyes shut: Thessaly. "They are not wood," she says. "They are my people, and they are only asleep. Please." Tell Merrit what you will do.', 'quest');
      } else if (stage >= 100 && g.player.flags[GROVE_FELLED_FLAG]) g.message('Stumps, and a smell of cut oak.');
      else g.message(stage >= 100 ? 'The old oaks sleep on, slow and green.' : 'Old oaks, broad as a cart. They seem to breathe. Merrit might want to hear about them.');
      return true;
    },
  },
};
