import type { QuestDef } from '../game/dialogue';
import type { Game } from '../game/game';
import { NORTH_GATE, TOWN_OY, town } from './maps/layout';
import { TOWN_QUESTS } from './quests-town';
import { MOSSGROVE_QUESTS } from './quests-mossgrove';
import { COPPERHILL_QUESTS } from './quests-copperhill';

/** Move a quest on, with a chat message telling the player what's next. */
function advance(g: Game, id: string, stage: number, msg: string) {
  g.setQuestStage(id, stage);
  g.message(msg, 'quest');
}

/*
 * Saltmarrow's tutorial quests. Washed Ashore is the main thread; the five teachers' quests each
 * cover a group of core skills and can be done in any order.
 */
export const QUESTS: Record<string, QuestDef> = {
  washed_ashore: {
    id: 'washed_ashore',
    name: 'Washed Ashore',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Wren in the lighthouse at the north tip of Saltmarrow Isle.',
    requirements: [],
    rewards: ['1 Renown', '100 coins', '150 Fishing XP', '150 Woodcutting XP', '40 Cooking XP', 'Bronze sword & wooden shield'],
    journal: {
      0: 'I woke up on a beach in the south-west of Saltmarrow Isle. I should search the wreck, then find someone who lives here. There is a lighthouse to the north.',
      10: 'Wren the lighthouse keeper wants <b>3 logs</b> for the lamp and wants me to eat something: <b>1 cooked shrimp</b>. I can chop trees north of the village and net shrimp at the east dock, then cook on the range in the village kitchen.',
      20: 'Giant rats from the south-west burrows are gnawing the lighthouse ropes. Wren gave me a sword and shield. I need to kill <b>3 giant rats</b>. The equipment panel lets me choose which skill my melee hits train.',
      30: 'I dealt with the rats. I should report back to Wren at the lighthouse.',
      100: 'Wren helped me back on my feet. The islanders can teach me more: <b>Brann</b> (smithing), <b>Ash</b> (bows), <b>Sister Maren</b> (devotion and magic), <b>Orla</b> (crafting) and <b>Pip</b> (banking). Old Tamsin at the east dock will ferry me to the mainland once the storm passes.',
    },
    markers: {
      0: { npc: 'wren', label: 'Talk to Wren' },
      10: { npc: 'wren', label: 'Bring Wren 3 logs and a cooked shrimp' },
      20: { x: 19, y: 39, label: 'Kill 3 giant rats', count: { key: 'rats', need: 3 } },
      30: { npc: 'wren', label: 'Report back to Wren' },
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'kill' || ev.npc !== 'giant_rat' || g.questStage('washed_ashore') !== 20) return;
      const n = g.incQuestVar('washed_ashore', 'rats');
      if (n >= 3) advance(g, 'washed_ashore', 30, 'That should be enough rats. Time to report back to Wren.');
      else g.message(`Rats killed: ${n}/3`, 'quest');
    },
  },

  ore_and_anvil: {
    id: 'ore_and_anvil',
    name: 'Ore and Anvil',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Brann the Smith at the forge beside the quarry, south of the village.',
    requirements: [],
    rewards: ['1 Renown', '150 Smithing XP', '100 Mining XP', '3 bronze bars', 'Keep the hammer'],
    journal: {
      0: 'Brann the Smith works the forge beside the copper and tin quarry, south of the village.',
      10: 'Brann lent me a <b>hammer</b>. I need to mine <b>1 copper ore</b> and <b>1 tin ore</b> in the quarry (I need a pickaxe), then smelt them into a <b>bronze bar</b> at the furnace.',
      20: 'I smelted a bronze bar. Now I hammer it into a <b>bronze dagger</b> on the anvil.',
      30: 'I smithed my first dagger! I should show it to Brann.',
      100: 'Brann liked my dagger. Smithing turns bars into weapons, armour and arrowtips. Better metals and bigger pieces need higher levels; the Skills tab shows what comes next.',
    },
    markers: {
      0: { npc: 'brann', label: 'Talk to Brann the Smith' },
      10: { x: 35, y: 36, label: 'Mine copper & tin, smelt a bar' },
      20: { x: 42, y: 37, label: 'Smith a bronze dagger' },
      30: { npc: 'brann', label: 'Show Brann your dagger' },
    },
    onEvent: (g, ev) => {
      const s = g.questStage('ore_and_anvil');
      if (ev.type !== 'make' || s < 10 || s > 20) return;
      if (ev.item === 'bronze_dagger') advance(g, 'ore_and_anvil', 30, 'Your first dagger! Show it to Brann.');
      else if (ev.item === 'bronze_bar' && s === 10) advance(g, 'ore_and_anvil', 20, 'You made a bronze bar. Now use the anvil to smith a dagger.');
    },
  },

  feathers_and_flight: {
    id: 'feathers_and_flight',
    name: 'Feathers and Flight',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Ash the Bowyer by the chicken pen, west of the village green.',
    requirements: [],
    rewards: ['1 Renown', '150 Ranged XP', '100 Fletching XP', '50 bronze arrows'],
    journal: {
      0: 'Ash the Bowyer spends the day whittling by the chicken pen, west of the green.',
      10: 'Ash gave me a <b>knife</b> and 15 arrowtips. To make <b>bronze arrows</b>: use the knife on <b>logs</b> for arrow shafts, use <b>feathers</b> on the shafts (chickens drop feathers), then use the <b>arrowtips</b> on the headless arrows. Brann can teach me to smith more tips.',
      20: 'I made bronze arrows. Next: use the knife on another log and carve a <b>shortbow</b>.',
      30: 'Time to try it out. Wield the <b>shortbow</b>, wear the <b>arrows</b> (they go in the ammo slot), then shoot <b>2 chickens</b> from a distance.',
      40: 'Good shooting. I should tell Ash.',
      100: 'Ash taught me Fletching and Ranged. Bows hit from up to 7 tiles away, and about half my arrows can be picked up again where they land.',
    },
    markers: {
      0: { npc: 'ash', label: 'Talk to Ash the Bowyer' },
      10: { x: 16, y: 11, label: 'Make 15 bronze arrows' },
      20: { x: 16, y: 11, label: 'Fletch a shortbow' },
      30: { x: 15, y: 20, label: 'Shoot 2 chickens', count: { key: 'chickens', need: 2 } },
      40: { npc: 'ash', label: 'Report to Ash' },
    },
    onEvent: (g, ev) => {
      const id = 'feathers_and_flight';
      const s = g.questStage(id);
      if (ev.type === 'make' && (s === 10 || s === 20)) {
        if (ev.item === 'shortbow') g.incQuestVar(id, 'bow');
        if (ev.item === 'bronze_arrow') g.incQuestVar(id, 'arrows');
        const bow = g.questVar(id, 'bow') > 0, arrows = g.questVar(id, 'arrows') > 0;
        if (bow && arrows) advance(g, id, 30, 'You have a bow and arrows. Wield the bow, wear the arrows, and shoot 2 chickens.');
        else if (arrows && s === 10) advance(g, id, 20, 'Arrows done! Now use your knife on a log to carve a shortbow.');
      }
      if (ev.type === 'kill' && s === 30 && ev.mode === 'ranged' && ev.npc === 'chicken') {
        const n = g.incQuestVar(id, 'chickens');
        if (n >= 2) advance(g, id, 40, 'Two clean shots. Go and tell Ash.');
        else g.message(`Chickens shot: ${n}/2`, 'quest');
      }
    },
  },

  lanterns_light: {
    id: 'lanterns_light',
    name: "The Lantern's Light",
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Sister Maren beside the Lantern shrine on the village green.',
    requirements: [],
    rewards: ['1 Renown', '150 Magic XP', '100 Devotion XP', '60 gale glyphs', '20 tide glyphs', 'Driftwood staff'],
    journal: {
      0: 'Sister Maren tends the little Lantern shrine on the village green.',
      10: 'Maren asked me to offer <b>2 bones</b> at the shrine. Anything I defeat drops bones; chickens and rats are easy. I can tap the shrine, or use the bones on it.',
      20: 'The Lantern answered. Now I open the <b>Devotion tab</b> and turn on the <b>Thick Skin</b> blessing. Blessings drain my Devotion points; praying at a shrine fills them up again.',
      25: 'My skin feels like bark! I should go back to Sister Maren.',
      30: 'Maren gave me a <b>driftwood staff</b> and some <b>glyphs</b>. I choose <b>Gale Bolt</b> in the Magic tab, then defeat a <b>chicken</b> with magic. Each cast uses one gale glyph.',
      40: 'My first spell worked! Back to Maren.',
      100: 'Maren taught me Devotion and Magic. New blessings and spells unlock as I level up; she will give me more glyphs if I run low.',
    },
    markers: {
      0: { npc: 'maren', label: 'Talk to Sister Maren' },
      10: { x: 34, y: 25, label: 'Offer 2 bones at the shrine', count: { key: 'bones', need: 2 } },
      20: { npc: 'maren', label: 'Turn on Thick Skin (Devotion tab)' },
      25: { npc: 'maren', label: 'Talk to Sister Maren' },
      30: { x: 15, y: 20, label: 'Defeat a chicken with Gale Bolt' },
      40: { npc: 'maren', label: 'Report to Sister Maren' },
    },
    onEvent: (g, ev) => {
      const id = 'lanterns_light';
      const s = g.questStage(id);
      if (ev.type === 'offer' && s === 10) {
        const n = g.incQuestVar(id, 'bones');
        if (n >= 2) advance(g, id, 20, 'The shrine glows warmly. Open the Devotion tab and turn on the Thick Skin blessing.');
      }
      if (ev.type === 'bless' && s === 20) advance(g, id, 25, 'You feel the Lantern\'s protection. Go back to Sister Maren.');
      if (ev.type === 'kill' && s === 30 && ev.mode === 'magic') advance(g, id, 40, 'Your first spell! Report back to Sister Maren.');
    },
  },

  mending_ways: {
    id: 'mending_ways',
    name: 'Mending Ways',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: "Talk to Orla in the net-mender's cottage, east of the village green.",
    requirements: [],
    rewards: ['1 Renown', '150 Crafting XP', '3 leather'],
    journal: {
      0: "Orla the Net-mender lives in the mossy cottage east of the green.",
      10: 'Orla gave me a <b>needle</b>. I need a <b>goat hide</b> from the cliff goats in the south-east meadow, then I tan it into <b>leather</b> on the tanning rack in her cottage.',
      20: 'I tanned some leather. Now I use the needle on it to stitch <b>leather gloves</b>.',
      30: 'I made gloves! Orla will want to see them.',
      100: 'Orla taught me Crafting. Leather armour suits archers: boots, a cowl and a body come with higher levels, and jewellery waits on the mainland.',
    },
    markers: {
      0: { npc: 'orla', label: 'Talk to Orla' },
      10: { x: 52, y: 31, label: 'Get a goat hide and tan it' },
      20: { x: 43, y: 26, label: 'Stitch leather gloves' },
      30: { npc: 'orla', label: 'Show Orla your gloves' },
    },
    onEvent: (g, ev) => {
      const s = g.questStage('mending_ways');
      if (ev.type !== 'make' || s < 10 || s > 20) return;
      if (ev.item === 'leather_gloves') advance(g, 'mending_ways', 30, 'Your own gloves! Show them to Orla.');
      else if (ev.item === 'leather' && s === 10) advance(g, 'mending_ways', 20, 'Leather! Now use your needle on it to stitch some gloves.');
    },
  },

  safe_keeping: {
    id: 'safe_keeping',
    name: 'Safe Keeping',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Pip in the bank, the slate-roofed house west of the green.',
    requirements: [],
    rewards: ['1 Renown', '50 coins', '100 Foraging XP'],
    journal: {
      0: 'Pip looks after the bank chest in the slate-roofed house west of the green.',
      10: 'Pip wants me to try the bank. I should pick <b>2 marrowleaf</b> from the herb patches around the village (no tools needed), then <b>deposit</b> them in the bank chest.',
      20: 'My herbs are safe in the bank. I should tell Pip.',
      100: 'Pip showed me the bank. What I store there is safe even if I die, and I can take it out at any bank chest.',
    },
    markers: {
      0: { npc: 'pip', label: 'Talk to Pip' },
      10: { x: 21, y: 27, label: 'Forage 2 marrowleaf and bank them' },
      20: { npc: 'pip', label: 'Tell Pip' },
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'deposit' || ev.item !== 'marrowleaf' || g.questStage('safe_keeping') !== 10) return;
      const banked = g.player.bank.find((s) => s.id === 'marrowleaf')?.qty ?? 0;
      if (banked >= 2) advance(g, 'safe_keeping', 20, 'Your marrowleaf is safe in the bank. Tell Pip.');
      else g.message(`Marrowleaf banked: ${banked}/2`, 'quest');
    },
  },

  // ─── Gullwind Port ───

  tall_tales: {
    id: 'tall_tales',
    name: 'Tall Tales',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Sailor Brannick on the Gullwind quay, by the fishing pier.',
    requirements: ['Fishing 10'],
    rewards: ['1 Renown', '410 Fishing XP', 'A lobster pot (lobsters at Fishing 40)', '30 fishing bait'],
    journal: {
      0: 'Sailor Brannick tells stories on the Gullwind quay to anyone who stands still long enough.',
      10: 'Brannick bet me I couldn\'t land <b>3 raw herring</b>. He lent me a <b>fishing rod</b> and some <b>bait</b>. I can bait-fish for herring at the fishing spots off the pier; each catch uses one bait, and Marisol sells more.',
      20: 'Brannick swears a lobster as big as a rowboat, <b>Old Snapjaw</b>, stole his best pot. He says <b>Dunn</b> at the Salt & Lantern saw it happen.',
      30: 'Dunn says Brannick tied the pot on badly and the tide took it. It is snagged at the <b>end of the south breakwater</b>.',
      40: 'I pulled up Brannick\'s pot. No giant lobster in sight. I should take it back to <b>Brannick</b>.',
      100: 'Brannick got his pot back and gave me his spare. Lobsters live between the breakwater rocks; I can catch them with the pot from Fishing 40.',
    },
    markers: {
      0: { npc: 'brannick', map: 'mainland', label: 'Talk to Sailor Brannick' },
      10: { x: 2, y: 69 + TOWN_OY, map: 'mainland', label: 'Catch 3 raw herring' },
      20: { npc: 'dunn', map: 'mainland', label: 'Ask Dunn about Snapjaw' },
      30: { x: 2, y: 79 + TOWN_OY, map: 'mainland', label: "Find Brannick's pot" },
      40: { npc: 'brannick', map: 'mainland', label: 'Return the pot' },
    },
  },

  // ─── Brindlewick ───

  lanterns_call: {
    id: 'lanterns_call',
    name: "The Lantern's Call",
    difficulty: 'Novice',
    renown: 2,
    completeStage: 100,
    start: 'Talk to Brother Aldous in the Lantern Order chapel, east of the Brindlewick market.',
    requirements: ['Washed Ashore'],
    rewards: ['2 Renown', '400 Devotion XP', '150 coins', 'Chapel services: praying at the chapel altar also heals you fully'],
    journal: {
      0: 'Brother Aldous keeps the Lantern Order chapel in Brindlewick. He might know why I hum when I work.',
      10: 'Aldous says the Lantern marks those it needs. First he wants to know why the crops around Brindlewick are wilting. I should ask the people who work the land: <b>Miller Bess</b> at the windmill, <b>Farmer Odo</b> south of the river and <b>Herbalist Wynne</b> in her herb cottage.',
      20: 'Everyone says the rot is worst at the <b>top of the wheat field</b>, on the side nearest the northern woods. I should take a sample of the grey wheat.',
      30: 'I have a grey, rotten stalk. It smells of wet bark. I should bring it to <b>Brother Aldous</b>.',
      40: 'Aldous held the stalk to the altar flame and it burned grey. He wants the Lantern to read it: I should <b>offer bones at the chapel altar</b>.',
      50: 'The altar flame leaned north while I prayed. I should tell <b>Aldous</b>.',
      100: 'The rot comes from Mossgrove Woods to the north, from something old and rotting under the trees. When Sergeant Cord opens the north gate, Aldous wants me to follow it. Until then the chapel altar heals me whenever I pray there.',
    },
    markers: {
      0: { npc: 'aldous', map: 'mainland', label: 'Talk to Brother Aldous' },
      20: { ...town(85, 72), map: 'mainland', label: 'Take a sample of the grey wheat' },
      30: { npc: 'aldous', map: 'mainland', label: 'Bring the grey stalk to Aldous' },
      40: { ...town(79, 44), map: 'mainland', label: 'Offer bones at the chapel altar' },
      50: { npc: 'aldous', map: 'mainland', label: 'Tell Aldous' },
    },
    tasks: {
      10: { kind: 'talk', npcs: ['bess', 'odo', 'wynne'], next: 20, done: 'They all say the same: the grey rot is worst at the top of the wheat field, nearest the northern woods. Go and take a sample.' },
      30: { kind: 'bring', items: { blight_sample: 1 }, to: 'aldous', next: 40 },
    },
    onEvent: (g, ev) => {
      if (ev.type === 'offer' && ev.at === 'altar' && g.questStage('lanterns_call') === 40) {
        advance(g, 'lanterns_call', 50, 'The altar flame bends north, towards the woods, and holds there. Tell Brother Aldous.');
      }
    },
  },

  flour_power: {
    id: 'flour_power',
    name: 'Flour Power',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Miller Bess by the windmill, south of the Brindlewick market.',
    requirements: ['Cooking 5'],
    rewards: ['1 Renown', '350 Cooking XP', '150 Farming XP', '5 flour', 'Use of the windmill: grind grain into flour', 'Meat pies: 2 bites each'],
    journal: {
      0: 'Miller Bess grinds flour for the whole village. Her windmill is making an awful noise.',
      10: "The windmill's brake has rusted shut and the sails are jammed. Bess thinks a few good knocks with a <b>hammer</b> will free it. I should climb up and use the <b>windmill</b>.",
      20: 'The sails turn again! Now the bakery needs flour, and the mill needs grain: Bess wants <b>6 grain</b>. I can pick wheat in the field beside the mill.',
      30: 'Bess ground the grain and gave me some flour. To make a pie: use <b>flour</b> on <b>raw beef</b> (the cows south of the river), then bake the uncooked pie on a <b>range</b> (Cooking 5). The Gilded Goose has one.',
      40: 'I baked a meat pie. I should bring it to <b>Bess</b> before I eat it.',
      100: 'Bess ate half the pie in one bite and declared the bakery saved. The windmill is mine to use: grain becomes flour, and flour and beef make meat pies, which take two bites to eat.',
    },
    markers: {
      0: { npc: 'bess', map: 'mainland', label: 'Talk to Miller Bess' },
      10: { ...town(69, 75), map: 'mainland', label: 'Hammer the windmill brake free' },
      20: { ...town(80, 74), map: 'mainland', label: 'Pick 6 grain for Bess' },
      30: { ...town(54, 44), map: 'mainland', label: 'Bake a meat pie' },
      40: { npc: 'bess', map: 'mainland', label: 'Bring Bess the pie' },
    },
    tasks: {
      20: { kind: 'bring', items: { grain: 6 }, to: 'bess', next: 30 },
      40: { kind: 'bring', items: { meat_pie: 1 }, to: 'bess', next: 100 },
    },
    onEvent: (g, ev) => {
      if (ev.type === 'make' && ev.item === 'meat_pie' && g.questStage('flour_power') === 30) {
        advance(g, 'flour_power', 40, 'A golden meat pie! Bring it to Miller Bess.');
      }
    },
  },

  hens_tale: {
    id: 'hens_tale',
    name: "A Hen's Tale",
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Farmer Odo on his farm, south of the river in Brindlewick.',
    requirements: [],
    rewards: ['1 Renown', 'Chicken mask', '100 coins', 'Keep the hen-speak charm'],
    journal: {
      0: "Farmer Odo has lost a hen again. Third time this month, the townsfolk say.",
      10: 'Odo\'s bossy white hen, <b>Duchess</b>, has run off. He last saw her heading for the <b>graveyard</b> by the windmill. I should find her and talk to her, if you can talk to a hen.',
      20: 'Duchess clucked at me as if she had a great deal to say. <b>Herbalist Wynne</b> might know a charm for understanding animals.',
      30: 'Wynne made me a <b>hen-speak charm</b> from feathers and a bone. With it in my pack, I should talk to <b>Duchess</b> again.',
      40: 'Duchess says she is <b>Lord Bertram Quill</b>, Baron of the Lesser Wolds, turned into a hen by a hedge witch he forgot to pay. He wants me to tell <b>Odo</b> to stop calling him Duchess.',
      100: "Odo was not impressed: baron or not, Duchess lays an egg every morning. He gave me a chicken mask, as a joke. Lord Bertram did not laugh. With the charm, he will always have something to say to me.",
    },
    markers: {
      0: { npc: 'odo', map: 'mainland', label: 'Talk to Farmer Odo' },
      10: { npc: 'duchess', map: 'mainland', label: 'Find Duchess' },
      20: { npc: 'wynne', map: 'mainland', label: 'Ask Wynne about a charm' },
      30: { npc: 'duchess', map: 'mainland', label: 'Talk to Duchess with the charm' },
      40: { npc: 'odo', map: 'mainland', label: 'Tell Odo' },
    },
    tasks: {
      10: { kind: 'talk', npcs: ['duchess'], next: 20, done: 'Duchess clucked at you as if she had a great deal to say. Perhaps Herbalist Wynne knows a charm for that.' },
      20: { kind: 'bring', items: { feather: 5, bones: 1 }, to: 'wynne', next: 30, done: 'Wynne gives you a hen-speak charm. Talk to Duchess again.' },
    },
  },

  unfinished_map: {
    id: 'unfinished_map',
    name: 'The Unfinished Map',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: "Talk to Cartographer Fen in his map room, north of the Brindlewick market.",
    requirements: [],
    rewards: ['1 Renown', '200 coins', 'The whole mainland charted on your world map, with every region marked'],
    journal: {
      0: 'Cartographer Fen says half his map of the mainland is blank, and the other half is wrong.',
      10: 'Fen wants me to walk his map and check <b>8 places</b>: the Gullwind <b>lighthouse</b>, the <b>ferry pier</b>, the end of the <b>south breakwater</b>, the <b>brook mouth</b>, the <b>Gull Water bridge</b>, the <b>windmill</b>, the <b>cow pasture</b> and the <b>north gate</b>. The world map marks each one.',
      20: 'I have checked all 8 places. I should report back to <b>Fen</b>.',
      100: 'Fen inked in everything I told him, and filled in the rest from his old surveys. My world map now shows the whole mainland, beyond the gates too: Mossgrove Woods to the north, Copperhill to the north-east and Fenwick Bog to the south-east.',
    },
    markers: {
      0: { npc: 'fen', map: 'mainland', label: 'Talk to Cartographer Fen' },
      20: { npc: 'fen', map: 'mainland', label: 'Report to Fen' },
    },
    tasks: {
      10: {
        kind: 'visit', next: 20, done: "That's all 8 places. Report back to Cartographer Fen in Brindlewick.",
        places: [
          { id: 'light', x: 5, y: 43 + TOWN_OY, map: 'mainland', label: 'Gullwind lighthouse' },
          { id: 'pier', x: 5, y: 62 + TOWN_OY, map: 'mainland', label: 'Ferry pier' },
          { id: 'breakwater', x: 3, y: 79 + TOWN_OY, map: 'mainland', label: 'South breakwater' },
          { id: 'brook', x: 14, y: 90 + TOWN_OY, map: 'mainland', label: 'Brook mouth' },
          { id: 'bridge', x: 35, y: 62 + TOWN_OY, map: 'mainland', label: 'Gull Water bridge' },
          { id: 'mill', ...town(69, 77), map: 'mainland', label: 'Windmill' },
          { id: 'pasture', ...town(67, 96), map: 'mainland', label: 'Cow pasture' },
          { id: 'gate', x: NORTH_GATE.x, y: NORTH_GATE.y + 2, map: 'mainland', label: 'North gate' },
        ],
      },
    },
  },

  rats_in_cellar: {
    id: 'rats_in_cellar',
    name: 'Rats in the Cellar',
    difficulty: 'Novice',
    renown: 2,
    completeStage: 100,
    start: 'Talk to Innkeeper Pell in the Gilded Goose, north of the Brindlewick market.',
    // what the fight simulator says a skilled player needs for the quest's last fight (tests/boss.test.ts), per stat
    requirements: ['For the end of the quest: Attack, Strength and Defence about 10, Vitality 13 (Combat 13), and food that heals well (herring, not shrimp)'],
    rewards: ['2 Renown', '300 coins', '500 Strength XP', '300 Vitality XP', 'The sewer shortcut: the grate by the graveyard opens into Grisk\'s antechamber'],
    journal: {
      0: 'Innkeeper Pell keeps the Gilded Goose. Something is living in the cellar.',
      10: 'Rats are drinking Pell\'s ale, whole barrels a night. Pell gave me the cellar key: the <b>trapdoor</b> is in the corner of the inn. I should kill <b>4 giant rats</b> in the cellar.',
      20: 'The rats came through a <b>hole in the cellar wall</b>, into the town sewers. Something down there is organising them. I should follow the tunnels and find out what. A <b>valve</b> should lift the sluice gate, or a nimble adventurer could squeeze through the old pipe.',
      30: 'A crowned rat the size of a dog calls himself <b>Rat-King Grisk</b>. He has to be stopped. He <b>winds up</b> before his big attacks: step off the glowing tiles, or hit him hard while he gnashes to break his focus.',
      40: 'Grisk is beaten. I should tell <b>Pell</b>.',
      100: 'Pell\'s ale is safe, and the Goose is quiet again. Sergeant Cord unlocked the <b>sewer grate</b> by the graveyard for me: it drops straight into Grisk\'s antechamber. They say a new king always crawls up out of the dark.',
    },
    markers: {
      0: { npc: 'pell', map: 'mainland', label: 'Talk to Innkeeper Pell' },
      10: { ...town(54, 47), map: 'mainland', label: 'Climb down to the cellar: kill 4 giant rats', count: { key: 'rats', need: 4 } },
      30: { x: 37, y: 28, map: 'sewers', label: 'Defeat Rat-King Grisk' },
      40: { npc: 'pell', map: 'mainland', label: 'Tell Pell' },
    },
    tasks: {
      20: {
        kind: 'visit', next: 30, done: 'A throne of junk, and on it a rat in a crown. This is the one giving the orders.',
        places: [{ id: 'lair', x: 37, y: 25, map: 'sewers', r: 4, label: "The rats' lair" }],
      },
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'kill') return;
      const s = g.questStage('rats_in_cellar');
      if (s === 10 && ev.npc === 'giant_rat' && g.map.id === 'sewers') {
        if (g.incQuestVar('rats_in_cellar', 'rats') >= 4) advance(g, 'rats_in_cellar', 20, 'The rats came through a hole in the cellar wall. Follow it into the sewers.');
      }
      if (s >= 10 && s <= 30 && ev.npc === 'grisk') advance(g, 'rats_in_cellar', 40, 'The Rat-King falls! Tell Innkeeper Pell.');
    },
  },
  ...TOWN_QUESTS,
  ...MOSSGROVE_QUESTS,
  ...COPPERHILL_QUESTS,
};
