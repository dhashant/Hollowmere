import { EAST_OX } from '../map/layout';
import type { QuestDef } from '../../../../game/dialogue';
import { count } from '../../../../game/inventory';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 50;

/** Flags *Warchief's Toll* sets (docs/07): which way it went. */
export const WARREN_TRADE_FLAG = 'warren_trade';
export const MILITIA_WARREN_FLAG = 'militia_warren';
/** The goblins to drive off the north road before the trail leads to the Warren. */
export const TOLL_GOBLINS = 5;
/** Where Nikk waits, outside the cave mouth (and later keeps his post). */
export const NIKK_POST = { x: EAST_OX + 72, y: 47 } as const;

export const WARREN_QUESTS: Record<string, QuestDef> = {
  warchiefs_toll: {
    id: 'warchiefs_toll', name: "Warchief's Toll", difficulty: 'Adept', renown: 3, completeStage: 100,
    start: 'Ask Sergeant Cord in Brindlewick about the goblins on the north road.',
    requirements: [],
    rewards: ['3 Renown', 'Attack and Strength XP', 'Your side: Skarg’s Cleaver, or Nikk’s Shiv and a Warren trading post'],
    journal: {
      0: 'Goblins have begun taxing the north road. Sergeant Cord may want them dealt with.',
      10: 'Cord wants the goblins on the north road driven off: <b>5 goblins</b>, east of the road near the Warren.',
      20: 'A scrap of hide among the goblins’ loot is scratched with a name: <b>Nikk</b>, at the cave mouth. I should find him outside the Goblin Warren.',
      30: 'Nikk says the war-band’s chief is <b>Skarg</b>, and the toll goes to him. Inside the Warren, beat Skarg in his hall and take his war-horn.',
      40: 'Skarg is beaten and I hold his <b>war-horn</b>. Whoever has it, the war-band follows. I must choose: give it to <b>Cord</b> (the militia ends the toll by force) or to <b>Nikk</b> (he takes the chief’s place and the goblins stand down).',
      100: 'The toll is over. It shows in what I carry and who will trade with me.',
    },
    markers: {
      0: { npc: 'cord', map: 'mainland', label: 'Talk to Cord' },
      10: { x: EAST_OX + 80, y: 50, map: 'mainland', label: 'Drive off the goblins', count: { key: 'goblins', need: TOLL_GOBLINS } },
      20: { npc: 'nikk', map: 'mainland', label: 'Find Nikk' },
      30: { x: 49, y: 15, map: 'warren', label: 'Beat Skarg in his hall' },
      40: [{ npc: 'cord', map: 'mainland', label: 'Give Cord the horn' }, { npc: 'nikk', map: 'mainland', label: 'Give Nikk the horn' }],
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'kill') return;
      const s = g.questStage('warchiefs_toll');
      if (s === 10 && (ev.npc === 'goblin' || ev.npc === 'goblin_archer')) {
        const n = g.incQuestVar('warchiefs_toll', 'goblins');
        if (n >= TOLL_GOBLINS) { g.setQuestStage('warchiefs_toll', 20); g.message('A scrap of hide among the loot is scratched with a name: Nikk, at the cave mouth.', 'quest'); }
        else g.message(`Goblins driven off: ${n}/${TOLL_GOBLINS}`, 'quest');
      } else if (ev.npc === 'skarg' && s >= 30 && s < 100) {
        if (s === 30) { g.setQuestStage('warchiefs_toll', 40); g.message('Skarg falls. His war-horn is yours. Cord or Nikk will want it.', 'quest'); }
        if (count(g.player.inventory, 'skarg_horn') === 0) g.giveItem('skarg_horn');
      }
    },
    npcs: [{ npc: 'nikk', map: 'mainland', x: NIKK_POST.x, y: NIKK_POST.y, when: (g) => (g.questStage('warchiefs_toll') >= 20 && g.questStage('warchiefs_toll') < 100) || !!g.player.flags[WARREN_TRADE_FLAG] }],
  },
};
