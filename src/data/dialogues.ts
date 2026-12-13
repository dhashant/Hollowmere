import type { DialogueDef } from '../game/dialogue';
import type { Game } from '../game/game';
import { count } from '../game/inventory';

/** Owned anywhere (bag, bank or worn): teachers only replace what the player has really lost. */
const has = (g: Game, id: string) => g.owned(id) > 0;
/** Give an item only if the player owns none anywhere. */
const replace = (g: Game, id: string) => { if (!has(g, id)) g.giveItem(id); };
const hasPickaxe = (g: Game) => has(g, 'bronze_pickaxe');

/** Coins for each ferry crossing after the first (which Wren pays for). */
export const FERRY_FARE = 10;
const firstCrossing = (g: Game) => !g.player.flags.ferried;

/** No fare for the first crossing, or to go back for your gravestone after dying on the far side. */
const freeCrossing = (g: Game, to: string) => firstCrossing(g) || g.gravestoneAt?.area.map.id === to;

/** Take Old Tamsin's ferry to (x, y) on map `to`, paying the fare unless the crossing is free. */
function sail(g: Game, to: string, x: number, y: number, text: string) {
  if (!freeCrossing(g, to)) {
    if (count(g.player.inventory, 'coins') < FERRY_FARE) { g.message(`The crossing costs ${FERRY_FARE} coins.`, 'warn'); return; }
    g.takeItem('coins', FERRY_FARE);
  }
  g.player.flags.ferried = true;
  g.startTravel(to, x, y, text);
}

/** Where the ferry lands on each side. */
export const FERRY_LANDING = { saltmarrow: { x: 58, y: 21 }, mainland: { x: 5, y: 62 } } as const;
const toGullwind = (g: Game) => sail(g, 'mainland', FERRY_LANDING.mainland.x, FERRY_LANDING.mainland.y, 'Old Tamsin rows you east across the strait to Gullwind Port.');
const toSaltmarrow = (g: Game) => sail(g, 'saltmarrow', FERRY_LANDING.saltmarrow.x, FERRY_LANDING.saltmarrow.y, 'Old Tamsin rows you back to Saltmarrow Isle.');
const fareText = (g: Game, to: string) => (firstCrossing(g) ? 'free, Wren paid' : freeCrossing(g, to) ? 'free, for your gravestone' : `${FERRY_FARE} coins`);

export const DIALOGUES: Record<string, DialogueDef> = {
  juno: {
    start: (g) => (g.player.flags.met_juno ? 'again' : 'intro'),
    nodes: {
      intro: { speaker: 'npc', text: "Oh! A customer, and a damp one. Juno, travelling pedlar. The storm stranded my cart here the same as you.", action: (g) => { g.player.flags.met_juno = true; }, next: 'intro2' },
      intro2: { speaker: 'npc', text: "I'll buy near anything, though not at a fine price. A cart only holds so much, and the more of one thing I've got, the less I'll pay for another.", next: 'again' },
      again: {
        speaker: 'npc', text: 'Buying, selling, or just sheltering under my awning?',
        options: [
          { text: "Let's trade.", next: null, action: (g) => g.openShop('juno') },
          { text: 'How does selling work?', next: 'help' },
          { text: 'Just passing.', next: null },
        ],
      },
      help: { speaker: 'npc', text: "Tap a thing in your pack to sell it to me. Hold it to choose how many, or mark it as junk, and one tap of Sell junk clears the lot. I pay less for things I'm already stacked with, and my shelves fill back up slowly.", next: 'again' },
    },
  },
  wren: {
    start: (g) => {
      const s = g.questStage('washed_ashore');
      if (s === 0) return 'intro';
      if (s === 10) return count(g.player.inventory, 'logs') >= 3 && count(g.player.inventory, 'shrimp') >= 1 ? 'deliver' : 'remind1';
      if (s === 20) return 'remind2';
      if (s === 30) return 'finish';
      return 'after';
    },
    nodes: {
      intro: { speaker: 'npc', text: "Well, look what the tide dragged in. You're the one from that wreck on the south beach? Lucky to be breathing.", next: 'intro2' },
      intro2: { speaker: 'player', text: "Where am I? I can't remember much since the storm.", next: 'intro3' },
      intro3: { speaker: 'npc', text: "Saltmarrow Isle. I'm Wren; I keep the light. Hold on, what's that on your hand? That mark...", next: 'intro4' },
      intro4: { speaker: 'npc', text: "Never mind. Old stories. Make yourself useful first. The lamp needs fuel, and you look half-starved.", next: 'intro5' },
      intro5: {
        speaker: 'npc', text: 'Bring me 3 logs and a cooked shrimp: one for the lamp, one for your belly. Trees grow north of the village, shrimp gather by the east dock.',
        options: [
          { text: "I'll get right on it.", next: 'accept' },
          { text: "I don't have any tools.", next: 'tools', if: (g) => !g.player.flags.wren_tools },
        ],
      },
      tools: {
        speaker: 'npc', text: 'Hah, nobody does when they wash up. Take these. Mind you bring them back. Or don\'t, I have a dozen.',
        action: (g) => { g.player.flags.wren_tools = true; replace(g, 'bronze_axe'); replace(g, 'small_net'); replace(g, 'bronze_pickaxe'); },
        next: 'accept',
      },
      accept: { speaker: 'npc', text: 'The range is in the village kitchen, the east building. Tap the trees and the fishing spots and you\'ll keep at it until your pack is full. Off you go.', action: (g) => g.setQuestStage('washed_ashore', 10) },
      remind1: {
        speaker: 'npc', text: '3 logs and 1 cooked shrimp. Trees north of the village, shrimp by the east dock, range in the kitchen.',
        options: [
          { text: 'On my way.', next: null },
          { text: 'I lost my tools.', next: 'tools', if: (g) => !g.hasAnyTool() },
        ],
      },
      deliver: {
        speaker: 'npc', text: "That'll keep the light burning. Now eat that shrimp... There. Colour's back in your cheeks.",
        action: (g) => { g.takeItem('logs', 3); g.takeItem('shrimp', 1); g.addXp('cooking', 40); g.setQuestStage('washed_ashore', 20); },
        next: 'rats1',
      },
      rats1: { speaker: 'npc', text: 'One more thing. Giant rats from the south-west burrows keep gnawing my ropes. Thin them out: three should do.', next: 'rats2' },
      rats2: {
        speaker: 'npc', text: "Here, you'll want these. Tap a rat to attack it, and eat food if you get hurt. The Combat tab picks which skill your hits train.",
        action: (g) => { g.giveItem('bronze_sword'); g.giveItem('wooden_shield'); },
      },
      remind2: { speaker: 'npc', text: (g) => `The rats live in the burrows on the south-west coast. You've killed ${g.questVar('washed_ashore', 'rats')} of 3.` },
      finish: { speaker: 'npc', text: 'The ropes are safe, and you held your own. Whatever that mark on your hand is, you\'re tougher than you look.', next: 'finish2' },
      finish2: {
        speaker: 'npc', text: "Old Tamsin at the east dock runs the ferry to Gullwind. Once this storm calms, she'll take you. Here's a little coin for the trip.",
        action: (g) => g.completeQuest('washed_ashore', () => { g.giveItem('coins', 100); g.addXp('fishing', 150); g.addXp('woodcutting', 150); }),
        next: 'finish3',
      },
      finish3: { speaker: 'npc', text: "Until then, learn what you can. Brann at the forge, Ash by the chicken pen, Sister Maren at the shrine, Orla the net-mender and Pip at the bank all have something to teach. Look for the gold marks on your map." },
      after: {
        speaker: 'npc', text: "Keep an eye on that mark of yours. The old stories say... no. Not yet. Have you met everyone in the village?",
        options: [
          { text: 'Who should I talk to?', next: 'who' },
          { text: 'Goodbye.', next: null },
        ],
      },
      who: { speaker: 'npc', text: "Brann will teach you mining and smithing, Ash the bow, Sister Maren devotion and magic, Orla crafting, and Pip will show you the bank. Gale on the dock knows fish. Open your Skills tab to see what each skill leads to." },
    },
  },

  tamsin: {
    start: (g) => (g.map.id === 'mainland' ? 'gullwind' : g.questStage('washed_ashore') >= 100 ? 'ready' : 'early'),
    nodes: {
      early: { speaker: 'npc', text: "Ferry's not running, dear. Storm's still churning. Go see Wren at the lighthouse if you need a hand." },
      ready: {
        speaker: 'npc', text: (g) => (firstCrossing(g)
          ? "Wren vouched for you, and the storm's blown itself out. Gullwind Port, is it? Your first crossing's paid for. After that it's ten coins a trip."
          : 'Back to Gullwind? Ten coins, same as always.'),
        options: [
          { text: (g) => `Take me to Gullwind (${fareText(g, 'mainland')}).`, next: null, action: toGullwind },
          { text: 'What is Gullwind like?', next: 'about' },
          { text: 'Not yet.', next: null },
        ],
      },
      about: { speaker: 'npc', text: "Fish, gulls and gossip. Marisol pays fair for fish, Corra sells thread and needles, and Dunn pours a decent ale at the Salt & Lantern. Brindlewick's further east, past the bridge, if the bridge is standing.", next: 'ready' },
      gullwind: {
        speaker: 'npc', text: 'Had enough of the mainland already? Saltmarrow is ten coins away.',
        options: [
          { text: (g) => `Take me to Saltmarrow (${fareText(g, 'saltmarrow')}).`, next: null, action: toSaltmarrow },
          { text: 'Not yet.', next: null },
        ],
      },
    },
  },

  fisher: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: 'Shrimp bite near the dock all year round. Get your Fishing to 5 and you\'ll start pulling up sardines too.', next: 'b' },
      b: { speaker: 'npc', text: 'Raw fish is no good to you. Cook it on the range in the kitchen. You\'ll burn a lot less as your Cooking improves, and better fish heal more.' },
    },
  },

  villager: {
    start: (g) => (g.rngPick(['a', 'b', 'c', 'd', 'e', 'f'])),
    nodes: {
      a: { speaker: 'npc', text: 'Bank chest is in the slate-roofed house. Stash your things there before you go poking at goblins.' },
      b: { speaker: 'npc', text: 'Goblins in the east woods have been bolder lately. Something has them stirred up. Don\'t go there until you can handle rats easily.' },
      c: { speaker: 'npc', text: 'Sister Maren keeps the Lantern shrine on the green. Offer bones there and the Lantern will look after you.' },
      d: { speaker: 'npc', text: 'Another wreck... third this season. The sea\'s been angry ever since the light out east went dark.' },
      e: { speaker: 'npc', text: 'If you\'re stuck, long-press anything. Everything on this island has more than one use.' },
      f: { speaker: 'npc', text: 'Those stepping stones over the creek save a long walk, if you keep your balance. Good for the legs, too.' },
    },
  },

  // ─── Saltmarrow's teachers ───

  brann: {
    start: (g) => {
      const s = g.questStage('ore_and_anvil');
      return s === 0 ? 'intro' : s === 30 ? 'finish' : s >= 100 ? 'after' : 'remind';
    },
    nodes: {
      intro: {
        speaker: 'npc', text: "Ho there, driftwood! You've the look of someone who's never held a hammer. Want to learn smithing?",
        options: [
          { text: 'Yes, teach me.', next: 'teach1' },
          { text: 'What is smithing for?', next: 'about' },
          { text: 'Not now.', next: null },
        ],
      },
      about: {
        speaker: 'npc', text: 'Smithing turns metal into gear. Mine ore, smelt it into bars at my furnace, then hammer the bars into weapons, armour and arrowtips on the anvil. Copper and tin make bronze. Iron, steel and cobalt want more skill, and they\'re found on the mainland.',
        options: [
          { text: 'Teach me.', next: 'teach1' },
          { text: 'Not now.', next: null },
        ],
      },
      teach1: {
        speaker: 'npc', text: "Good! Here's a hammer. Keep it in your pack whenever you work the anvil.",
        action: (g) => { g.giveItem('hammer'); if (!hasPickaxe(g)) g.giveItem('bronze_pickaxe'); },
        next: 'teach2',
      },
      teach2: {
        speaker: 'npc', text: 'Mine one copper ore and one tin ore in the quarry there. Tap a rock and keep swinging. Then tap my furnace to smelt them into a bronze bar.',
        action: (g) => g.setQuestStage('ore_and_anvil', 10),
      },
      remind: {
        speaker: 'npc',
        text: (g) => g.questStage('ore_and_anvil') === 10
          ? 'One copper ore, one tin ore, then smelt them at the furnace. The reddish rocks are copper, the grey ones tin.'
          : "You've a bar! Now tap the anvil with your hammer in your pack, and pick the dagger.",
        options: [
          { text: "I'm on it.", next: null },
          { text: 'I lost my hammer.', next: 'hammer', if: (g) => !has(g, 'hammer') },
          { text: "I don't have a pickaxe.", next: 'pick', if: (g) => !hasPickaxe(g) },
        ],
      },
      hammer: { speaker: 'npc', text: 'Lost it already? Here. I make them by the dozen.', action: (g) => g.giveItem('hammer') },
      pick: { speaker: 'npc', text: "Can't mine with your fingernails. Take this one.", action: (g) => g.giveItem('bronze_pickaxe') },
      finish: {
        speaker: 'npc', text: "Let's see it... A fine edge, for a first try! Keep it. And here are three bars to practise with. Helms, swords, even a platebody one day. Check your Smithing guide to see what's next.",
        action: (g) => g.completeQuest('ore_and_anvil', () => { g.addXp('smithing', 150); g.addXp('mining', 100); g.giveItem('bronze_bar', 3); }),
      },
      after: {
        speaker: 'npc', text: 'The forge is always lit. One bar makes fifteen arrowtips, and Ash will thank you for them.',
        options: [
          { text: 'I lost my hammer.', next: 'hammer', if: (g) => !has(g, 'hammer') },
          { text: 'Thanks, Brann.', next: null },
        ],
      },
    },
  },

  ash: {
    start: (g) => {
      const s = g.questStage('feathers_and_flight');
      return s === 0 ? 'intro' : s === 40 ? 'finish' : s >= 100 ? 'after' : 'remind';
    },
    nodes: {
      intro: {
        speaker: 'npc', text: 'Mm? Oh. Hello. ...You want to learn the bow? Most folk just ask for arrows.',
        options: [
          { text: 'Teach me to make arrows.', next: 't1' },
          { text: 'What is Ranged?', next: 'about' },
          { text: 'Bye.', next: null },
        ],
      },
      about: {
        speaker: 'npc', text: 'Fighting from a distance. Wield a bow, wear arrows in your ammo slot, tap a target. Fletching is how you make the bows and arrows. Better Fletching, better bows; better Ranged, and you can use them.',
        options: [
          { text: 'Teach me.', next: 't1' },
          { text: 'Bye.', next: null },
        ],
      },
      t1: {
        speaker: 'npc', text: 'Take this knife, and fifteen arrowtips. Use the knife on logs to cut shafts, feathers on the shafts, then the tips on those. Chickens in the pen drop feathers. Pick an item, choose "Use", then tap the other.',
        action: (g) => { g.giveItem('knife'); g.giveItem('bronze_arrowtips', 15); g.setQuestStage('feathers_and_flight', 10); },
      },
      remind: {
        speaker: 'npc',
        text: (g) => ({
          10: 'Shafts from logs, feathers on the shafts, tips on the end. Fifteen at a time.',
          20: 'Arrows done? Good. Now use the knife on another log and carve a shortbow.',
          30: (`Wield the bow, wear the arrows, shoot two chickens. You've shot ${g.questVar('feathers_and_flight', 'chickens')}.`),
        } as Record<number, string>)[g.questStage('feathers_and_flight')] ?? 'Keep at it.',
        options: [
          { text: 'On my way.', next: null },
          { text: 'I lost my knife.', next: 'knife', if: (g) => !has(g, 'knife') },
          { text: 'I need more arrowtips.', next: 'tips', if: (g) => g.questStage('feathers_and_flight') === 10 && count(g.player.inventory, 'bronze_arrowtips') === 0 && count(g.player.inventory, 'bronze_arrow') === 0 },
        ],
      },
      knife: { speaker: 'npc', text: 'Here. Try not to whittle your fingers.', action: (g) => g.giveItem('knife') },
      tips: { speaker: 'npc', text: "Fifteen more. After this, ask Brann: one bronze bar makes fifteen tips.", action: (g) => g.giveItem('bronze_arrowtips', 15) },
      finish: {
        speaker: 'npc', text: "Clean shots. You've a steady hand. Take these arrows; you'll go through them quicker than you think. Pick them up after a fight.",
        action: (g) => g.completeQuest('feathers_and_flight', () => { g.addXp('ranged', 150); g.addXp('fletching', 100); g.giveItem('bronze_arrow', 50); }),
      },
      after: {
        speaker: 'npc', text: 'Oak makes a better bow, once your Fletching is good enough. Your Skills tab will tell you when.',
        options: [
          { text: 'I lost my knife.', next: 'knife', if: (g) => !has(g, 'knife') },
          { text: 'Thanks, Ash.', next: null },
        ],
      },
    },
  },

  maren: {
    start: (g) => {
      const s = g.questStage('lanterns_light');
      return s === 0 ? 'intro' : s === 25 ? 'staff' : s === 40 ? 'finish' : s >= 100 ? 'after' : 'remind';
    },
    nodes: {
      intro: {
        speaker: 'npc', text: 'Welcome, child of the tide. The Lantern watches over all who wash up here. Would you learn its ways?',
        options: [
          { text: 'Yes, teach me.', next: 't1' },
          { text: 'What is Devotion?', next: 'aboutDev' },
          { text: 'What is Magic?', next: 'aboutMag' },
          { text: 'Not now.', next: null },
        ],
      },
      aboutDev: {
        speaker: 'npc', text: 'Devotion grows when you offer bones at a shrine. In return the Lantern grants blessings: small strengths at first, and later, wards against whole kinds of harm. Blessings use up your Devotion points; pray at a shrine to restore them.',
        options: [
          { text: 'Teach me.', next: 't1' },
          { text: 'What is Magic?', next: 'aboutMag' },
          { text: 'Not now.', next: null },
        ],
      },
      aboutMag: {
        speaker: 'npc', text: 'Magic is the art of glyphs. Each spell uses up glyphs as you cast it, and a staff steadies your aim. Higher Magic brings stronger bolts, and later teleports and enchantments.',
        options: [
          { text: 'Teach me.', next: 't1' },
          { text: 'What is Devotion?', next: 'aboutDev' },
          { text: 'Not now.', next: null },
        ],
      },
      t1: {
        speaker: 'npc', text: 'Then begin with an offering. Bring bones from anything you defeat, and offer two at the shrine here.',
        action: (g) => g.setQuestStage('lanterns_light', 10),
      },
      remind: {
        speaker: 'npc',
        text: (g) => ({
          10: `Two bones, offered at the shrine. Chickens and rats will give you plenty. You've offered ${g.questVar('lanterns_light', 'bones')}.`,
          20: 'Open your Devotion tab, the star, and turn on Thick Skin. You will feel it.',
          30: 'Choose Gale Bolt in your Magic tab, then attack a chicken. The spell flies on its own.',
        } as Record<number, string>)[g.questStage('lanterns_light')] ?? 'The Lantern is patient.',
        options: [
          { text: 'I will.', next: null },
          { text: 'I need more glyphs.', next: 'refill', if: (g) => g.questStage('lanterns_light') >= 30 && g.owned('gale_glyph') < 5 },
        ],
      },
      staff: {
        speaker: 'npc', text: 'I felt that. The Lantern likes you. Now, something louder: take this staff and these glyphs. Choose Gale Bolt in your Magic tab and try it on a chicken.',
        action: (g) => { g.giveItem('driftwood_staff'); g.giveItem('gale_glyph', 30); g.giveItem('tide_glyph', 10); g.setQuestStage('lanterns_light', 30); },
      },
      refill: { speaker: 'npc', text: 'Here. Glyphs are only slate and patience. On the mainland, Inscription will let you carve your own.', action: (g) => { g.giveItem('gale_glyph', 30); g.giveItem('tide_glyph', 10); } },
      finish: {
        speaker: 'npc', text: 'The wind listens to you. Good. Keep the staff, and take these glyphs to practise with. When you run low, come back to me.',
        action: (g) => g.completeQuest('lanterns_light', () => { g.addXp('magic', 150); g.addXp('devotion', 100); g.giveItem('gale_glyph', 60); g.giveItem('tide_glyph', 20); }),
      },
      after: {
        speaker: 'npc', text: 'May the Lantern light your way. New blessings come with Devotion, new spells with Magic.',
        options: [
          { text: 'I need more glyphs.', next: 'refill', if: (g) => g.owned('gale_glyph') < 10 },
          { text: 'Thank you, Sister.', next: null },
        ],
      },
    },
  },

  orla: {
    start: (g) => {
      const s = g.questStage('mending_ways');
      return s === 0 ? 'intro' : s === 30 ? 'finish' : s >= 100 ? 'after' : 'remind';
    },
    nodes: {
      intro: {
        speaker: 'npc', text: "Mind the nets, love, they're everywhere. You look like you could use a proper pair of gloves. Shall I teach you to make some?",
        options: [
          { text: 'Yes please.', next: 't1' },
          { text: 'What is Crafting?', next: 'about' },
          { text: 'Maybe later.', next: null },
        ],
      },
      about: {
        speaker: 'npc', text: 'Making things with your hands: leather now, jewellery and pottery once you reach the mainland. Leather armour is light, so archers love it.',
        options: [
          { text: 'Teach me.', next: 't1' },
          { text: 'Maybe later.', next: null },
        ],
      },
      t1: {
        speaker: 'npc', text: "Here's a needle. Leather comes from hides, and the cliff goats in the south-east meadow have plenty. Bring a hide back and tan it on my rack, just there.",
        action: (g) => { g.giveItem('needle'); g.setQuestStage('mending_ways', 10); },
      },
      remind: {
        speaker: 'npc',
        text: (g) => g.questStage('mending_ways') === 10
          ? 'A goat hide from the south-east meadow, then tan it on my rack.'
          : 'Now use the needle on your leather and stitch some gloves.',
        options: [
          { text: 'Right away.', next: null },
          { text: 'I lost my needle.', next: 'needle', if: (g) => !has(g, 'needle') },
        ],
      },
      needle: { speaker: 'npc', text: 'Needles do wander off. Here, take another.', action: (g) => g.giveItem('needle') },
      finish: {
        speaker: 'npc', text: "Let's see... neat stitches! You're a natural. Take some leather. Try boots next, once your Crafting is up to it.",
        action: (g) => g.completeQuest('mending_ways', () => { g.addXp('crafting', 150); g.giveItem('leather', 3); }),
      },
      after: {
        speaker: 'npc', text: 'More Crafting, better leather goods: boots at 5, a cowl at 9, a full body at 14.',
        options: [
          { text: 'I lost my needle.', next: 'needle', if: (g) => !has(g, 'needle') },
          { text: 'Thanks, Orla.', next: null },
        ],
      },
    },
  },

  pip: {
    start: (g) => {
      const s = g.questStage('safe_keeping');
      return s === 0 ? 'intro' : s === 20 ? 'finish' : s >= 100 ? 'after' : 'remind';
    },
    nodes: {
      intro: {
        speaker: 'npc', text: 'Welcome to the Bank of Saltmarrow! Well. The bank chest of Saltmarrow. Have you used a bank before?',
        options: [
          { text: 'No, show me.', next: 't1' },
          { text: 'What is a bank for?', next: 'about' },
          { text: 'Bye.', next: null },
        ],
      },
      about: {
        speaker: 'npc', text: 'Your pack only holds 28 things. The bank holds as much as you like, and it\'s safe: if you fall in battle, what\'s banked stays banked.',
        options: [
          { text: 'Show me.', next: 't1' },
          { text: 'Bye.', next: null },
        ],
      },
      t1: {
        speaker: 'npc', text: 'Easy! Pick two marrowleaf from the herb patches around the village. No tools needed, just your hands. Then tap the bank chest, and tap the herbs to put them in.',
        action: (g) => g.setQuestStage('safe_keeping', 10),
      },
      remind: { speaker: 'npc', text: 'Two marrowleaf from the herb patches, then deposit them in the bank chest. That\'s the one behind me.' },
      finish: {
        speaker: 'npc', text: "There! Safe as houses. Here's a little something for your trouble. Your herbs stay in the chest until you take them out.",
        action: (g) => g.completeQuest('safe_keeping', () => { g.giveItem('coins', 50); g.addXp('foraging', 100); }),
      },
      after: { speaker: 'npc', text: 'Bank\'s open! Tap the chest any time. Tap an item in the bank to take it out; long-press for more choices.' },
    },
  },

  // ─── Gullwind Port ───

  brannick: {
    start: (g) => {
      const s = g.questStage('tall_tales');
      if (s === 0) return 'intro';
      if (s === 10) return count(g.player.inventory, 'raw_herring') >= 3 ? 'herring' : 'remind10';
      if (s === 20) return 'remind20';
      if (s === 30) return 'remind30';
      if (s === 40) return count(g.player.inventory, 'brannicks_pot') > 0 ? 'finish' : 'remind40';
      return 'after';
    },
    nodes: {
      intro: {
        speaker: 'npc', text: "Ahoy! Did I ever tell you about the herring I hooked off Gull Head? Long as an oar, it was. Towed me halfway to Saltmarrow before it tired.",
        options: [
          { text: 'That sounds like a tall tale.', next: 'bet' },
          { text: 'Fascinating. Goodbye.', next: null },
        ],
      },
      bet: {
        speaker: 'npc', text: "Tall? Hah! I'll wager you can't land three herring of any size. Rod and bait, off the end of the quay.",
        options: [
          { text: "You're on.", next: 'accept', if: (g) => g.player.levels.fishing >= 10 },
          { text: "You're on.", next: 'notyet', if: (g) => g.player.levels.fishing < 10 },
          { text: 'Maybe later.', next: null },
        ],
      },
      notyet: { speaker: 'npc', text: "Hold your horses. A herring won't look at you below Fishing level 10. Net some sardines first, then come and take my bet." },
      accept: {
        speaker: 'npc', text: "Ha! Here, take my old rod and a fistful of bait, so you can't blame the gear. Each catch eats one bait; Marisol sells more. Three raw herring, mind. No buying them.",
        action: (g) => {
          replace(g, 'fishing_rod');
          const bait = count(g.player.inventory, 'fishing_bait');
          if (bait < 20) g.giveItem('fishing_bait', 20 - bait);
          g.setQuestStage('tall_tales', 10);
        },
      },
      remind10: {
        speaker: 'npc', text: (g) => `Three raw herring, rod and bait, off the quay. You've got ${count(g.player.inventory, 'raw_herring')} in your pack.`,
        options: [
          { text: 'Right.', next: null },
          { text: 'I lost the rod.', next: 'rod', if: (g) => !has(g, 'fishing_rod') },
        ],
      },
      rod: { speaker: 'npc', text: "Lost it? Here's another. My nephew makes them faster than I lose them.", action: (g) => replace(g, 'fishing_rod') },
      herring: {
        speaker: 'npc', text: "Three herring! Well. Fine. Maybe it was a small oar.",
        action: (g) => { g.takeItem('raw_herring', 3); g.addXp('fishing', 60); g.setQuestStage('tall_tales', 20); },
        next: 'snap1',
      },
      snap1: { speaker: 'npc', text: "But Old Snapjaw, now, that's no tall tale. A lobster as big as a rowboat. It snatched my best pot right off the line, rope and all.", next: 'snap2' },
      snap2: { speaker: 'npc', text: "Don't believe me? Ask Dunn at the Salt & Lantern. He was there. He saw the whole thing." },
      remind20: { speaker: 'npc', text: "Go on, ask Dunn at the Salt & Lantern. He'll tell you about Snapjaw." },
      remind30: { speaker: 'npc', text: "A granny knot? Dunn said that? Hmph. Well, if my pot's on the breakwater, go and fetch it. The south breakwater, at the end of the stones." },
      remind40: { speaker: 'npc', text: "No pot? Go back to the end of the south breakwater. If it fell back in, the rope will still be snagged there." },
      finish: { speaker: 'npc', text: "My pot! And not one claw mark on it. Snapjaw must have let it go, out of respect.", next: 'finish2' },
      finish2: {
        speaker: 'npc', text: "Tell you what. My knees can't take the rocks any more. Here's my spare pot. Lobsters lurk between the breakwater rocks, once you've Fishing 40.",
        action: (g) => g.completeQuest('tall_tales', () => {
          g.takeItem('brannicks_pot', 1);
          g.giveItem('lobster_pot');
          g.giveItem('fishing_bait', 30);
          g.addXp('fishing', 350);
        }),
      },
      after: {
        speaker: 'npc', text: (g) => g.rngPick([
          "Did I tell you about the time I sailed through a whale? In one side, out the other. Bit dark in the middle.",
          "Old Snapjaw's still out there. I've seen the bubbles.",
          "The lighthouse on the north point used to shine all night. Then one winter, it didn't. Nobody talks about why.",
        ]),
        options: [
          { text: 'I lost the lobster pot.', next: 'pot', if: (g) => !has(g, 'lobster_pot') },
          { text: 'Goodbye.', next: null },
        ],
      },
      pot: { speaker: 'npc', text: "Careless! Lucky I've another. Don't let Snapjaw have this one.", action: (g) => replace(g, 'lobster_pot') },
    },
  },

  dunn: {
    start: (g) => (g.questStage('tall_tales') === 20 ? 'tale' : 'menu'),
    nodes: {
      menu: {
        speaker: 'npc', text: "Welcome to the Salt & Lantern. The ale's sweet, the fish is fresh and the gossip's free. The range in the back is yours if you've fish to cook.",
        options: [
          { text: "Let's see the menu.", next: null, action: (g) => g.openShop('tavern') },
          { text: 'Heard any rumours?', next: 'rumour' },
          { text: 'Just warming up.', next: null },
        ],
      },
      rumour: {
        speaker: 'npc', text: (g) => g.rngPick([
          "Brannick's been telling folk about a giant lobster again. If he tells you, nod and buy him an ale.",
          "The bridge to Brindlewick washed out in the storm. Their crews are at it, but you'll be ferrying fish for a while yet.",
          "Tobiah, up in the crooked tower? Harmless. Mostly. Don't touch anything that hums.",
          "Nell watches every crate that comes off a boat. Every crate except some, if you follow me.",
          "There's trout where the brook runs into the sea, south of town. Fishing 20, mind, and a rod.",
          "The old lighthouse on the north point has been dark for years. The keeper left in the night and never came back.",
          "Dockhands carry their wages in their pockets. Not that I'm suggesting anything.",
        ]),
        next: 'menu',
      },
      tale: { speaker: 'npc', text: "Snapjaw? Ha! Brannick tied that pot on with a granny knot, and the tide took it. Nothing bigger than a crab was involved.", next: 'tale2' },
      tale2: {
        speaker: 'npc', text: "I saw a pot snagged on the end of the south breakwater this morning. Bet you a herring it's his.",
        action: (g) => { g.setQuestStage('tall_tales', 30); g.message('Dunn says the pot is snagged at the end of the south breakwater.', 'quest'); },
      },
    },
  },

  nell: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Harbourmaster Nell. Every boat, crate and coin through Gullwind passes my desk. The bank chest's in my office, if you'd rather not carry your fortune about.",
        options: [
          { text: "What's in all the crates?", next: 'crates' },
          { text: 'Why is the lighthouse dark?', next: 'light' },
          { text: 'Goodbye.', next: null },
        ],
      },
      crates: { speaker: 'npc', text: "Fish, rope, flour, nails. And none of your business. Some of them are none of mine either, which is what bothers me.", next: 'a' },
      light: { speaker: 'npc', text: "Ask the Lantern Order. They built it, and they let it go dark. Ships have been finding the rocks ever since.", next: 'a' },
    },
  },

  tobiah: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "A visitor! Mind the cat. There is no cat. Mind it anyway.",
        options: [
          { text: 'Are you a wizard?', next: 'wiz' },
          { text: 'Goodbye.', next: null },
        ],
      },
      wiz: { speaker: 'npc', text: (g) => (g.player.levels.magic >= 10
        ? "A hedge wizard, thank you. No towers of ivory, just this crooked one. You've a spark about you. When I've found my notes, I may have work for you."
        : "A hedge wizard, thank you. Come back when your magic has a bit more spark. Magic 10, say. I may have work for you then.") },
    },
  },

  marisol: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Fresh fish, rods and bait! And I pay better for fish than any pedlar, raw or cooked.",
        options: [
          { text: "Let's trade.", next: null, action: (g) => g.openShop('marisol') },
          { text: 'Where are the fish?', next: 'where' },
          { text: 'Goodbye.', next: null },
        ],
      },
      where: { speaker: 'npc', text: "Net shrimp and sardines off the quay. A rod and bait brings up herring there too, from Fishing 10. Trout run where the brook meets the sea, south of town, from 20. Every catch eats one bait.", next: 'a' },
    },
  },

  corra: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Thread, needles, knives, leather. Everything a ship forgets. I'll buy hides and leather too, at a fair price.",
        options: [
          { text: "Let's trade.", next: null, action: (g) => g.openShop('chandler') },
          { text: 'Goodbye.', next: null },
        ],
      },
    },
  },

  dockhand: {
    start: (g) => g.rngPick(['a', 'b', 'c', 'd']),
    nodes: {
      a: { speaker: 'npc', text: "Can't stop, crates won't lift themselves. Well. Some of Tobiah's do." },
      b: { speaker: 'npc', text: "Mind the gulls. They'll have the fish off your plate and the plate after it." },
      c: { speaker: 'npc', text: "Tamsin's been rowing that ferry since my gran was a girl. Nobody knows how old she is. Nobody dares ask." },
      d: { speaker: 'npc', text: "Pay day tomorrow. Not that I've got anything worth pinching till then." },
    },
  },

  poppy: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: "The gulls are my friends. That one's called Captain. That one's also called Captain. They all are, so nobody gets jealous." },
    },
  },

  gullwinder: {
    start: (g) => g.rngPick(['a', 'b', 'c']),
    nodes: {
      a: { speaker: 'npc', text: "Welcome to Gullwind. If it isn't fish, it smells of fish." },
      b: { speaker: 'npc', text: "The road east goes to Brindlewick, once they've mended the bridge. Market, chapel, the lot. Very grand. Very far from the sea." },
      c: { speaker: 'npc', text: "Marisol pays more for fish than anyone. Corra's for thread and leather. Dunn's for ale. That's all of Gullwind, really." },
    },
  },

  // ─── Brindlewick ───

  aldous: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Welcome to the Lantern Order's chapel, traveller. Rest here a while. Should you fall anywhere near, the Lantern will lead you back to this door.",
        options: [
          { text: 'What is the Lantern Order?', next: 'order' },
          { text: 'Can I use the altar?', next: 'altar' },
          { text: 'Goodbye.', next: null },
        ],
      },
      order: { speaker: 'npc', text: "We keep the old lights burning, the ones that hold back the dark. Fewer each year, I'm sorry to say. The lighthouse at Gullwind was one of ours.", next: 'a' },
      altar: { speaker: 'npc', text: 'Of course. Offer your bones there and the Lantern will hear you, or simply pray to restore your strength of spirit.', next: 'a' },
    },
  },

  bess: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: "Mind the sails, love, they don't stop for anyone. Wheat from the field there, flour from the mill, bread for the whole village. When the mill behaves, that is." },
    },
  },

  pell: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: "Welcome to the Gilded Goose! Warm beds, hot food, and the range in the corner is yours to cook on. Just... don't go down to the cellar. Something's living down there." },
    },
  },

  odo: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: "You haven't seen a hen, have you? Brown, bossy, answers to Duchess? No? Well. The cows are south past the river, if you need hides. They don't bite. Much." },
    },
  },

  hobb: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Hobb's Arms & Armour. If it's metal and it's meant for hitting or not being hit, I sell it. I'll buy yours too, at a fair rate. The forge out back is free to use.",
        options: [
          { text: "Let's trade.", next: null, action: (g) => g.openShop('hobb') },
          { text: 'Goodbye.', next: null },
        ],
      },
    },
  },

  wynne: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: "Mind where you step, those are my marrowleaf beds. Herbs for this, herbs for that. If you ever find yourself out in Fenwick, you'll want something for poison. Ask me then." },
    },
  },

  moss: {
    start: (g) => (g.gravestoneAt ? 'grave' : 'a'),
    nodes: {
      a: { speaker: 'npc', text: "Quiet lot, my neighbours here. If you ever take a tumble and leave your things lying in a gravestone, come and see me. For a fee, I'll have them fetched to your bank." },
      grave: {
        speaker: 'npc', text: (g) => `Left your things behind, have you? I can have them fetched to your bank for ${g.gravestoneFee()} coins. From your pack first, then the bank.`,
        options: [
          { text: (g) => `Yes, fetch them (${g.gravestoneFee()} coins).`, next: null, action: (g) => { g.fetchGravestone(); } },
          { text: "No, I'll fetch them myself.", next: null },
        ],
      },
    },
  },

  yara: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: "Jugs, bowls, pots. Everything starts as mud, you know. My kiln's not fired today, but come back when you've a bit of Crafting in your fingers." },
    },
  },

  fen: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: "Half my map of the mainland is blank, and the other half is wrong. Gullwind, Brindlewick, I've got those. Past the gates? Guesswork. One day I'll pay someone to walk it all for me." },
    },
  },

  cord: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Sergeant Cord, Brindlewick militia. The gates stay barred: wolves in Mossgrove to the north, bandits on the east road. Nobody goes through until I say so.",
        options: [
          { text: 'When will the gates open?', next: 'when' },
          { text: 'Goodbye.', next: null },
        ],
      },
      when: { speaker: 'npc', text: "When the Ranger says the woods are safe, and when I've enough spears for the road. Not today. Train up on the farm rats meanwhile, if you're itching to hit something." },
    },
  },

  tilda: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Bank of Brindlewick. Everything you left with Pip on Saltmarrow is here too. Don't ask how. Banker's secret.",
        options: [
          { text: 'Open my bank.', next: null, action: (g) => g.openBank() },
          { text: 'Goodbye.', next: null },
        ],
      },
    },
  },

  gus: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: "Gus's General Store! Tools, buckets, jugs, tinderboxes. I'll buy anything you've got, though I won't pay much for it. Specialists pay better, if you can be bothered to walk.",
        options: [
          { text: "Let's trade.", next: null, action: (g) => g.openShop('general') },
          { text: 'Goodbye.', next: null },
        ],
      },
    },
  },

  stallkeeper: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: 'Fresh today, the finest in Brindlewick! Have a look.',
        options: [
          { text: "Let's trade.", next: null, action: (g, npc) => { if (npc.def.shop) g.openShop(npc.def.shop); } },
          { text: 'Just looking.', next: null },
        ],
      },
    },
  },

  townsfolk: {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: (g) => g.rngPick([
          "Welcome to Brindlewick! Market's in the square, chapel's to the east, and the Goose does the best stew this side of the river.",
          'The bridge to Gullwind is mended at last. Fresh fish again! I was getting sick of bread.',
          "Sergeant Cord won't open the gates. Wolves to the north, bandits to the east. Can't say I blame him.",
          'Steal from the market stalls and the stall-holders won\'t serve you. Not that I\'d know.',
          "Moss the gravedigger will fetch your belongings back if you come to grief. For a price. Everything's for a price with Moss.",
          "Farmer Odo's lost a hen again. Third time this month.",
          ...(g.questStage('tall_tales') >= 100 ? ["I hear old Brannick finally got his lobster pot back. Now he won't stop talking about it."] : []),
          ...(g.player.flags.wreck_searched ? ["You came in on the ferry from Saltmarrow? Shipwrecked, they say. Lucky the Lantern was watching."] : []),
        ]),
      },
    },
  },

  gate_guard: {
    start: (_g, npc) => (npc.x > 85 ? 'east' : 'north'),
    nodes: {
      north: { speaker: 'npc', text: "Mossgrove Woods, beyond this gate. Wolves have been bold, and the Ranger's asked us to keep folk out for now. Sergeant's orders." },
      east: { speaker: 'npc', text: "East road to Copperhill and Fenwick. Bandits on it, bold as you like. Nobody through until the Sergeant says." },
    },
  },
};
