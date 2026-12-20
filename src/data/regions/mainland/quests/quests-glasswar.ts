import type { QuestDef } from '../../../../game/dialogue';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 60;

export const GLASSWAR_QUESTS: Record<string, QuestDef> = {
  old_forms: {
    id: 'old_forms', name: 'The Old Forms', difficulty: 'Novice', renown: 2, completeStage: 100,
    start: 'Ask Sergeant Cord in Brindlewick about the old school behind the militia drill.',
    requirements: [],
    rewards: ['2 Renown', 'Attack and Strength XP', 'The Downright Blow, a weapon art', 'Glass War Dispatch 1'],
    journal: {
      0: 'Cord says the militia drill is the tail end of something older.',
      10: 'Cord has heard that a soldier of the old school fell near the goblins’ <b>Warren mouth</b> with his papers. I should search the chest in the first chamber, among the goblins.',
      20: 'The papers are a sergeant’s letter naming <b>three forms</b>. I should read it to <b>Cord</b>, and let him test me.',
      100: 'Cord drilled the three forms into me: Downright, Guardant and Wheel. I can now set a <b>Downright Blow</b> in the combat style panel.',
    },
    markers: {
      0: { npc: 'cord', map: 'mainland', label: 'Talk to Cord' },
      10: { x: 4, y: 21, map: 'warren', label: 'Search the soldier’s chest' },
      20: { npc: 'cord', map: 'mainland', label: 'Show Cord the letter' },
    },
    onObject: (g, o, option) => {
      if (o.def.id !== 'soldiers_chest') return false;
      const stage = g.questStage('old_forms');
      if (option === 'Search' && stage === 10) {
        g.setQuestStage('old_forms', 20);
        g.addLore('dispatches_1');
        g.message('Under rotted leather you find a sergeant’s letter, still legible. Cord will want to see it.', 'quest');
      } else g.message(stage > 10 ? 'Just the empty chest of a dead soldier.' : 'An old chest, long since turned over by goblins. Nothing of use to you yet.');
      return true;
    },
  },
  hill_fort: {
    id: 'hill_fort', name: 'The Hill Fort', difficulty: 'Adept', renown: 3, completeStage: 100,
    start: 'Ask Sergeant Cord in Brindlewick about the old hill fort goblins have taken.',
    requirements: [],
    rewards: ['3 Renown', 'Attack, Strength and Defence XP', 'Glass War Dispatches 2 and 3'],
    journal: {
      0: 'Cord wants the old Glass War hill fort, east of the north road, taken back from the war-band.',
      10: 'The fort’s old defences still work: the <b>winch</b> (heavy, Strength 25) raises the portcullis, the <b>sluice</b> floods the ditch, and the <b>ballista</b> on the mound shoots through the bars. Take the yard, then raise the banner on the keep’s flagpole.',
      20: 'The banner flies over the fort. <b>Cord</b> will want to hear it.',
      100: 'The Hill Fort is the militia’s again, and its old papers are mine. Someone kept it dry; someone knew what a wet ditch was worth.',
    },
    markers: {
      0: { npc: 'cord', map: 'mainland', label: 'Talk to Cord' },
      10: { x: 22, y: 4, map: 'hill_fort', label: 'Raise the banner' },
      20: { npc: 'cord', map: 'mainland', label: 'Report to Cord' },
    },
    onObject: (g, o, option) => {
      if (o.def.id !== 'fort_flagpole') return false;
      const stage = g.questStage('hill_fort');
      if (option !== 'Raise banner') return false;
      if (stage !== 10) { g.message(stage > 10 ? 'The militia banner flies over the keep.' : 'A bare flagpole. Cord may have a banner for it.'); return true; }
      const held = [...g.npcs].filter((n) => !n.dead && n.packId === 'fort:garrison');
      if (held.length) { g.message(`The garrison still holds the yard (${held.length} left). The banner would not last an hour.`, 'warn'); return true; }
      g.setQuestStage('hill_fort', 20);
      g.player.flags.fort_banner = true;
      g.applyFort();
      g.addLore('dispatches_2'); g.addLore('dispatches_3');
      g.message('You run up the militia banner. Papers in the keep: two of the garrison’s letters, still dry. Cord will want to know.', 'quest');
      return true;
    },
  },
};
