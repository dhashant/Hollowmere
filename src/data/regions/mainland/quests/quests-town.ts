import type { QuestDef } from '../../../../game/dialogue';
import type { WorldObject } from '../../../../game/entities';
import type { Game } from '../../../../game/game';
import { count } from '../../../../game/inventory';
import { readBoard } from '../../../../game/slaying';
import { port, town } from '../map/layout';
import { OLD_LAMPS } from '../map/mainland';
import { OBJECTS, SIGNAL_POSTS } from '../../../objects';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 10;

/*
 * S10: the ten town tier quests in Gullwind and Brindlewick (docs/05 §4, docs/08 S10). Their
 * dialogue is in dialogues-town.ts. Full designs are spoilers: docs/lore/04-quests.md.
 */

function advance(g: Game, id: string, stage: number, msg: string) {
  g.setQuestStage(id, stage);
  g.message(msg, 'quest');
}
const inBag = (g: Game, id: string) => count(g.player.inventory, id);
const v = (g: Game, q: string, k: string) => g.questVar(q, k);
const onMainland = (g: Game) => g.map.id === 'mainland';
/** Swap what an object is (a post lit, a sheaf tied), keeping its place. */
function become(o: WorldObject | undefined, id: string) { if (o && o.def.id !== id && OBJECTS[id]) o.def = OBJECTS[id]; }

// ─── Wick and Wax ───

export const CANDLE_COLOURS = ['red', 'white', 'green'] as const;
type Colour = (typeof CANDLE_COLOURS)[number];
/** Hesper's signal code: red where the rocks are, white where the quay is clear, green where a boat is still out. */
export const SIGNAL_CODE: Record<string, Colour> = { rocks: 'red', quay: 'white', pier: 'green' };
export const SIGNAL_AT: Record<string, { x: number; y: number }> = { rocks: port(6, 78), quay: port(5, 60), pier: port(5, 67) };
const postOf = (o: WorldObject) => SIGNAL_POSTS.find((p) => o.def.id === `signal_${p.id}` || o.def.id.startsWith(`signal_${p.id}_`))?.id;

function setPosts(g: Game) {
  if (!onMainland(g)) return;
  const done = g.questStage('wick_and_wax') >= 30;
  for (const p of SIGNAL_POSTS) {
    const c = done ? SIGNAL_CODE[p.id] : CANDLE_COLOURS[v(g, 'wick_and_wax', `post_${p.id}`) - 1];
    become(g.objAt(SIGNAL_AT[p.id].x, SIGNAL_AT[p.id].y), c ? `signal_${p.id}_${c}` : `signal_${p.id}`);
  }
}

function checkPosts(g: Game) {
  const set = SIGNAL_POSTS.map((p) => CANDLE_COLOURS[v(g, 'wick_and_wax', `post_${p.id}`) - 1]);
  if (set.some((c) => !c)) return;
  if (SIGNAL_POSTS.some((p, i) => set[i] !== SIGNAL_CODE[p.id])) {
    g.message('Three lights burn over the harbour, but out in the strait nothing answers them. Something about them is wrong.', 'quest');
    return;
  }
  g.message('Fog rolls in off the strait, thick and white. The three lights burn through it: red over the rocks, white on the quay, green at the pier.', 'quest');
  g.message('Out in the grey, an oar knocks. A little boat feels its way in along the green light and bumps against the fishing pier.', 'quest');
  advance(g, 'wick_and_wax', 30, 'And high on the point, for one heartbeat, the dark lighthouse glows. Tell Corra.');
}

// ─── Spellbound ───

/** The undoing strokes, in order (Tobiah's primer and Wil's slate). */
export const STROKES = ['wave', 'crack', 'curl'] as const;
export const FROG_SPAWN = port(31, 56);

// ─── Militia Drill ───

/** The Straw Sergeant's tells: what each one says about the beats to come. */
export const TELLS = ['still', 'creak', 'sag', 'clack'] as const;
export const DRILL_STRIKES = 3;
/** Start (or restart) a sparring round. */
export function drillStart(g: Game) {
  for (const k of ['streak', 'cur', 'nxt', 'res']) g.setQuestVar('militia_drill', k, 0);
  drillTell(g);
}
/**
 * Pick the tell for the coming beat. `cur` is what the rig does this beat (0 nothing, 1 swing,
 * 2 an opening) and `nxt` the beat after. Creak: a swing now; sag: an opening now; clack: a swing
 * one beat later. A swing set up by a clack comes with no new warning, so the player must remember.
 */
function drillTell(g: Game) {
  const q = 'militia_drill';
  let tell: number;
  if (v(g, q, 'cur') === 1) tell = g.rng() < 0.6 ? 0 : 1;
  else {
    const r = g.rng() * 9;
    tell = r < 3 ? 1 : r < 6 ? 2 : r < 8 ? 3 : 0;
    if (tell === 1) g.setQuestVar(q, 'cur', 1);
    if (tell === 2) g.setQuestVar(q, 'cur', 2);
    if (tell === 3) g.setQuestVar(q, 'nxt', 1);
  }
  g.setQuestVar(q, 'tell', tell);
}
export const DRILL_RESULTS = ['', 'block', 'hit', 'strike', 'miss', 'counter', 'idle'] as const;
/** The player's move this beat: 0 block, 1 strike, 2 wait. */
export function drillAct(g: Game, act: number) {
  const q = 'militia_drill', p = g.player;
  const now = v(g, q, 'cur');
  let res: (typeof DRILL_RESULTS)[number];
  if (now === 1) res = act === 0 ? 'block' : 'hit';
  else if (now === 2) res = act === 1 ? 'strike' : 'miss';
  else res = act === 1 ? 'counter' : 'idle';
  if (res === 'strike') g.setQuestVar(q, 'streak', v(g, q, 'streak') + 1);
  if (res === 'hit' || res === 'counter') { g.setQuestVar(q, 'streak', 0); p.curHp = Math.max(1, p.curHp - 2); }
  g.setQuestVar(q, 'res', DRILL_RESULTS.indexOf(res));
  g.setQuestVar(q, 'cur', v(g, q, 'nxt'));
  g.setQuestVar(q, 'nxt', 0);
  drillTell(g);
  if (v(g, q, 'streak') >= DRILL_STRIKES && g.questStage(q) === 10) advance(g, q, 20, 'Three clean strikes! Tell Sergeant Cord.');
  g.touch();
}

// ─── Bandages ───

export const PATIENT_LOG = town(60, 37);
/** Back to the start of the triage: nobody treated, and two bandages in the bag. */
export function bandagesReset(g: Game) {
  for (const k of ['hale', 'rook', 'bryn']) g.setQuestVar('bandages', k, 0);
  const have = inBag(g, 'bandage');
  if (have < 2) g.giveItem('bandage', 2 - have);
}

// ─── Harvest Give ───

export const BOWED_WHEAT = town(76, 76);

// ─── Lamp Roads ───

/**
 * Ticks the parcel's candle stub burns, and the ticks each old road lamp adds as you pass it (a
 * lamplighter's seal drinks from every lamp). Running the old road makes it; the main road doesn't
 * (tests/quests-s10.test.ts checks both with the pathfinder). Since the River Road (S11a) the two
 * roads are about as long, so the lamps are what win the race: retuned from 26 to 46, then 48
 * once Brindlewick's wall sent the old road's route out through the north gate.
 */
export const FUSE_TICKS = 48;
export const LAMP_TICKS = 3;
const lampAt = (i: number) => port(OLD_LAMPS[i][0], OLD_LAMPS[i][1]);
function setLamps(g: Game) {
  if (!onMainland(g)) return;
  const done = g.questStage('lamp_roads') >= 100, lit = v(g, 'lamp_roads', 'lamps');
  OLD_LAMPS.forEach((_, i) => { const at = lampAt(i); become(g.objAt(at.x, at.y), done || lit & (1 << i) ? 'old_lamp_lit' : 'old_lamp'); });
}
export function giveParcel(g: Game) {
  g.giveItem('sealed_parcel');
  g.setQuestVar('lamp_roads', 'fuse', FUSE_TICKS);
  g.setQuestVar('lamp_roads', 'lamps', 0);
  setLamps(g);
}

// ─── What Grisk Ate ───

export const SLIVER_SEWERS = { map: 'sewers', x: 14, y: 15 };
export const SLIVER_FARM = { map: 'mainland', ...town(86, 100) };

function checkSlivers(g: Game) {
  const q = 'what_grisk_ate';
  if (g.questStage(q) !== 20 || !v(g, q, 'a') || v(g, q, 'b') < 2) return;
  g.message('Side by side in your hand, the two slivers and the chip hum together: a tune, and you know it. It is the skipping rhyme Poppy sings on the Gullwind quay.', 'quest');
  g.addLore('rhymes_2');
  advance(g, q, 30, 'Take the slivers to Tobiah.');
}

function hum(g: Game) {
  const q = 'what_grisk_ate', st = g.questStage(q), p = g.player;
  if (st < 20) { g.message('You hum. The chip hums back, one clear note, then falls quiet.'); return; }
  if (st >= 30) { g.message('You hum, and the chip and the slivers hum Poppy\'s skipping rhyme back at you.'); return; }
  const targets = [!v(g, q, 'a') ? SLIVER_SEWERS : null, !v(g, q, 'b') ? SLIVER_FARM : null].filter((t) => t !== null);
  const here = targets.filter((t) => t.map === g.map.id);
  if (!here.length) {
    g.message(targets.some((t) => t.map === 'sewers') && g.map.id === 'mainland'
      ? 'You hum. The chip answers faintly, and the sound seems to come from somewhere under your feet.'
      : 'You hum. The chip answers faintly. Nothing of its kin is near.');
    return;
  }
  const t = here.sort((a, b) => Math.max(Math.abs(a.x - p.x), Math.abs(a.y - p.y)) - Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y)))[0];
  const d = Math.max(Math.abs(t.x - p.x), Math.abs(t.y - p.y));
  if (d <= 1) {
    if (t === SLIVER_SEWERS) {
      g.setQuestVar(q, 'a', 1);
      g.giveItem('glass_sliver');
      g.message('The chip sings out loud. In the muck at your feet, something glints: a sliver of the same strange glass.', 'quest');
      checkSlivers(g);
    } else {
      g.setQuestVar(q, 'b', 1);
      g.syncQuestWorld();
      g.message('The chip shrieks. The ground heaves, and a rat bursts out of its burrow, glittering, and far too bold.', 'quest');
    }
    return;
  }
  g.message(d > 30 ? 'You hum. The chip hums back, faint and far away.' : d > 15 ? 'You hum. The chip hums back, a little louder.'
    : d > 6 ? 'You hum. The chip hums back warmly. Close now.' : 'You hum. The chip is almost singing. Very close.');
}

export const TOWN_QUESTS: Record<string, QuestDef> = {
  wick_and_wax: {
    id: 'wick_and_wax',
    name: 'Wick and Wax',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: "Talk to Corra the Chandler in her chandlery on Quay Lane, Gullwind.",
    requirements: [],
    rewards: ['1 Renown', '250 Crafting XP', "Corra's candle bench is yours to use", 'The harbour lights stay lit'],
    journal: {
      0: 'Corra the Chandler is clearing out her loft.',
      10: "Corra found an old letter in her loft, from someone called <b>Hesper</b>, about a candle code (I can <b>read</b> it from my bag). She gave me wax and wicks: I should work out at her <b>candle bench</b> which wax and which wick burn <b>red</b>, <b>white</b> and <b>green</b>.",
      20: 'I can make all three colours. Now to set them in the harbour\'s three <b>signal posts</b> the way Hesper\'s letter reads: the rocks, the quay and the fishing pier. Is any boat still out? Harbourmaster <b>Nell</b> would know.',
      30: 'The fog came in, and the lights brought a boat home. I should tell <b>Corra</b>.',
      100: "Hesper's code works, after all these years. Corra says her bench is mine to use, and the harbour lights stay lit.",
    },
    markers: {
      0: { npc: 'corra', map: 'mainland', label: 'Talk to Corra' },
      10: { ...port(19, 68), map: 'mainland', label: 'Make a red, a white and a green candle' },
      20: (['rocks', 'quay', 'pier'] as const).map((post) => ({
        ...SIGNAL_AT[post], map: 'mainland', label: `Light the ${post} post`,
        done: (g: Game) => v(g, 'wick_and_wax', `post_${post}`) > 0,
      })),
      30: { npc: 'corra', map: 'mainland', label: 'Tell Corra' },
    },
    npcs: [{ npc: 'kip', map: 'mainland', ...port(6, 70), when: (g) => g.questStage('wick_and_wax') >= 30 }],
    onArea: setPosts,
    onEvent: (g, ev) => {
      if (ev.type !== 'make' || g.questStage('wick_and_wax') !== 10) return;
      const c = CANDLE_COLOURS.find((col) => ev.item === `${col}_candle`);
      if (c) g.setQuestVar('wick_and_wax', `made_${c}`, 1);
      if (ev.item === 'sputter_candle') g.message('It spits, hisses and smells of wet dog. Not one for the code.');
      if (CANDLE_COLOURS.every((col) => v(g, 'wick_and_wax', `made_${col}`))) advance(g, 'wick_and_wax', 20, 'Red, white and green. Now for the signal posts.');
    },
    onObject: (g, o, option) => {
      if (o.def.id === 'candle_bench' && g.questStage('wick_and_wax') === 0) { g.message("Corra's bench. Better ask her before you use it."); return true; }
      const post = postOf(o);
      if (!post) return false;
      const st = g.questStage('wick_and_wax');
      if (option === 'Take-candle') {
        if (st >= 30) { g.message('Best leave it burning. Boats are reading it.'); return true; }
        const c = CANDLE_COLOURS[v(g, 'wick_and_wax', `post_${post}`) - 1];
        if (c) g.giveItem(`${c}_candle`);
        g.setQuestVar('wick_and_wax', `post_${post}`, 0);
        become(o, `signal_${post}`);
        g.message('You take the candle back out.');
        return true;
      }
      g.message(st >= 10 ? `${o.def.examine} Use a candle on it to light it.` : o.def.examine);
      return true;
    },
    onUseItem: (g, itemId, on) => {
      if (!on.obj) return false;
      const post = postOf(on.obj);
      if (!post) return false;
      const st = g.questStage('wick_and_wax');
      if (itemId === 'sputter_candle' || itemId === 'lumpy_candle') { g.message('It sputters out at once. Not that one.'); return true; }
      const c = CANDLE_COLOURS.find((col) => itemId === `${col}_candle`);
      if (!c) return false;
      if (st < 10) { g.message('An old signal post. Corra the Chandler might know what it was for.'); return true; }
      if (st >= 30) { g.message('The post is lit already.'); return true; }
      if (v(g, 'wick_and_wax', `post_${post}`)) { g.message('There is a candle in it already. Take that one out first.'); return true; }
      g.takeItem(itemId);
      g.setQuestVar('wick_and_wax', `post_${post}`, CANDLE_COLOURS.indexOf(c) + 1);
      become(on.obj, `signal_${post}_${c}`);
      g.message(`You set the ${c} candle in the ${on.obj.def.name.toLowerCase()}.`);
      checkPosts(g);
      return true;
    },
  },

  weeds_and_wonders: {
    id: 'weeds_and_wonders',
    name: 'Weeds and Wonders',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: "Talk to Herbalist Wynne in her cottage, south of the Brindlewick road.",
    requirements: [],
    rewards: ['1 Renown', '300 Foraging XP', "Wynne's herb patches stay yours to pick"],
    journal: {
      0: 'Herbalist Wynne is teaching someone the herbs. It could be me.',
      10: "Wynne won't tell me the names, only riddles. Bring her the three herbs they describe:<br>&bull; <i>Lace that grows by the well and tastes of the sweetshop.</i><br>&bull; <i>Bitter little daisies, leaning on the dead.</i><br>&bull; <i>Soft as a lamb's ear, ringing purple bells, with its feet in the river.</i><br>Some herbs look alike. Examine them, and smell them.",
      100: 'Sweet cicely, feverfew and comfrey. Wynne says I have a nose for it.',
    },
    markers: { 0: { npc: 'wynne', map: 'mainland', label: 'Talk to Wynne' }, 10: { npc: 'wynne', map: 'mainland', label: 'Bring Wynne the three herbs' } },
    tasks: { 10: { kind: 'bring', items: { sweet_cicely: 1, feverfew: 1, comfrey: 1 }, to: 'wynne', next: 100 } },
  },

  spellbound: {
    id: 'spellbound',
    name: 'Spellbound',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: "Talk to Tobiah in his crooked tower, north of the Gullwind road.",
    requirements: [],
    rewards: ['1 Renown', '250 Magic XP', "Tobiah's glyph shop (gale, tide, stone and ember glyphs)"],
    journal: {
      0: 'Tobiah the hedge wizard looks harried. His apprentice is missing.',
      10: "Tobiah's apprentice <b>Wil</b> turned himself into a <b>frog</b>, and hopped off. He's somewhere behind the tower, and he won't let anyone near. Tobiah gave me <b>stone glyphs</b>: use one on the frog, close up, to hold him still.",
      20: 'I caught Wil. I should take him to <b>Tobiah</b>.',
      30: "Tobiah can't undo Wil's glyph without knowing how it went wrong. I should read the <b>scorched slate</b> in Wil's corner of the tower and Tobiah's <b>primer</b>, then tell Tobiah the three strokes in the right order.",
      100: 'Wil is a boy again, mostly. Tobiah will sell me glyphs now.',
    },
    markers: {
      0: { npc: 'tobiah', map: 'mainland', label: 'Talk to Tobiah' },
      10: { ...FROG_SPAWN, map: 'mainland', label: 'Catch the frog' },
      20: { npc: 'tobiah', map: 'mainland', label: 'Bring Wil to Tobiah' },
      30: [
        { ...port(30, 50), map: 'mainland', label: "Read Wil's slate", done: (g: Game) => v(g, 'spellbound', 'slate') > 0 },
        { npc: 'tobiah', map: 'mainland', label: 'Tell Tobiah the strokes' },
      ],
    },
    npcs: [
      { npc: 'frog', map: 'mainland', ...FROG_SPAWN, when: (g) => g.questStage('spellbound') === 10 },
      { npc: 'wil', map: 'mainland', ...port(28, 50), when: (g) => g.questStage('spellbound') >= 100 },
    ],
    onUseItem: (g, itemId, on) => {
      if (on.npc?.def.id !== 'frog') return false;
      if (itemId === 'stone_glyph') {
        g.takeItem('stone_glyph');
        g.giveItem('frog_wil');
        advance(g, 'spellbound', 20, 'The glyph flares, the frog freezes mid-hop, and you scoop him up. Take Wil to Tobiah.');
        return true;
      }
      if (itemId === 'gale_glyph') { g.takeItem('gale_glyph'); g.message('A gust bowls the frog over three times. It looks deeply offended.'); return true; }
      if (itemId === 'tide_glyph') { g.takeItem('tide_glyph'); g.message('You soak the frog. It seems to enjoy it, which is no help at all.'); return true; }
      return false;
    },
    onObject: (g, o) => {
      if (o.def.id !== 'scorched_slate') return false;
      if (g.questStage('spellbound') >= 30 && g.questStage('spellbound') < 100) {
        g.setQuestVar('spellbound', 'slate', 1);
        g.message("Three strokes are carved round the scorch: a <b>curl</b>, a <b>wave</b> and a <b>crack</b>. Under them, in Wil's handwriting: <i>curl first, to get it going?</i> The scorch is right where the curl starts.");
      } else g.message('Three strokes carved round a scorch mark: a curl, a wave and a crack.');
      return true;
    },
  },

  cords_warning: {
    id: 'cords_warning',
    name: "Cord's Warning",
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Get caught stealing from a Brindlewick market stall, or ask Sergeant Cord at the militia post if he needs help.',
    requirements: [],
    rewards: ['1 Renown', '300 Thieving XP', 'A lesson lamp', 'A glass token', 'Stallkeepers forgive you twice as fast'],
    journal: {
      0: 'Sergeant Cord keeps an eye on the market.',
      5: 'I was caught at a market stall, and Sergeant Cord wants a word at the <b>militia post</b>.',
      10: "Purses go missing at the market and the stallkeepers blame everyone. Cord wants me to find the real cutpurse. I should ask the four <b>stallkeepers</b> what they've seen.",
      20: 'I have heard from all four stallkeepers. Who fits? I should tell <b>Cord</b> who I think it is.',
      30: 'It was little <b>Tam</b>. Cord wants proof: I should lift Tam\'s pouch without getting caught.',
      40: "I have Tam's pouch. I should take it to <b>Cord</b>.",
      100: 'Tam was cutting purses for someone else, and the pouch held a glass token stamped with a hand. Cord kept Tam out of trouble, and put in a word for me with the stallkeepers.',
    },
    markers: {
      0: { npc: 'cord', map: 'mainland', label: 'Talk to Sergeant Cord' },
      5: { npc: 'cord', map: 'mainland', label: 'Report to Sergeant Cord' },
      20: { npc: 'cord', map: 'mainland', label: 'Tell Cord who did it' },
      30: { npc: 'tam', map: 'mainland', label: "Lift Tam's pouch" },
      40: { npc: 'cord', map: 'mainland', label: 'Bring Cord the pouch' },
    },
    tasks: {
      10: { kind: 'talk', npcs: ['baker_keeper', 'silk_keeper', 'spice_keeper', 'gems_keeper'], next: 20, done: 'All four stallkeepers have had their say. Who fits? Tell Sergeant Cord.' },
    },
    onEvent: (g, ev) => {
      const st = g.questStage('cords_warning');
      if (ev.type === 'caught' && st === 0) {
        g.setQuestVar('cords_warning', 'caught', 1);
        advance(g, 'cords_warning', 5, 'A heavy hand lands on your shoulder. "Sergeant Cord. My post, by the river. Now." Report to the militia post.');
      }
      if (ev.type === 'steal' && ev.npc === 'tam' && st === 30) {
        if (ev.ok) { g.giveItem('tams_pouch'); advance(g, 'cords_warning', 40, "Among Tam's crumbs and pebbles, a pouch, heavier than it looks. Take it to Cord."); }
        else g.message('Tam squeals and darts away. Gentler, next time.', 'quest');
      }
    },
  },

  militia_drill: {
    id: 'militia_drill',
    name: 'Militia Drill',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Ask Sergeant Cord at the militia post about training.',
    requirements: [],
    rewards: ['1 Renown', 'A militia jerkin', 'A lesson lamp', '200 Attack, Strength and Defence XP'],
    journal: {
      0: 'Sergeant Cord drills the militia beside the post.',
      10: "Cord wants three clean strikes in a row on the <b>Straw Sergeant</b>, the rig beside the post. A hit resets the count. Cord's advice: <i>a creak means it swings now; a sag means it's open now; a clack means it swings on the beat after. And never hit straw that isn't open.</i>",
      20: 'Three clean strikes! I should tell <b>Cord</b>.',
      100: 'Cord gave me a militia jerkin, let out at the shoulders.',
    },
    markers: {
      0: { npc: 'cord', map: 'mainland', label: 'Talk to Sergeant Cord' },
      10: { npc: 'drill_rig', map: 'mainland', label: 'Spar with the Straw Sergeant' },
      20: { npc: 'cord', map: 'mainland', label: 'Tell Cord' },
    },
  },

  bandages: {
    id: 'bandages',
    name: 'Bandages',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: "Ask Herbalist Wynne in her cottage if she needs a hand.",
    requirements: [],
    rewards: ['1 Renown', '250 Vitality XP', 'A lesson lamp', 'Bandage-making: a knife on linen, and comfrey on a bandage'],
    journal: {
      0: 'Herbalist Wynne is the nearest thing Brindlewick has to a doctor.',
      10: "A tree came down on three woodcutters by the <b>fallen log</b> north of the inn. Wynne gave me <b>2 bandages</b> and ran for her bag. Wynne's advice: <i>look before you bind. The fastest bleeding first, and a bandage isn't the answer to everything.</i>",
      20: 'All three woodcutters are seen to. I should tell <b>Wynne</b>.',
      100: 'Wynne taught me to make bandages: a knife on linen (Gus sells it), and comfrey packed into a bandage heals more.',
    },
    markers: {
      0: { npc: 'wynne', map: 'mainland', label: 'Talk to Wynne' },
      10: { ...PATIENT_LOG, map: 'mainland', label: 'See to the woodcutters' },
      20: { npc: 'wynne', map: 'mainland', label: 'Tell Wynne' },
    },
    npcs: [
      { npc: 'rook', map: 'mainland', ...town(59, 36), when: (g) => g.questStage('bandages') === 10 },
      { npc: 'hale', map: 'mainland', ...town(61, 38), when: (g) => g.questStage('bandages') === 10 },
      { npc: 'bryn', map: 'mainland', ...town(59, 38), when: (g) => g.questStage('bandages') === 10 },
    ],
  },

  harvest_give: {
    id: 'harvest_give',
    name: 'Harvest Give',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Miller Bess at the windmill, once the mill is turning again.',
    requirements: [],
    rewards: ['1 Renown', '500 Farming XP', 'Golden grain', 'The wheat field sometimes gives a little extra'],
    journal: {
      0: "Miller Bess says it's nearly Harvest Give.",
      10: "Bess wrote out the old <b>Give rhyme</b> for me (I can <b>read</b> it from my bag). I should find the sheaf in her wheat field that <b>bows to the town</b>, and tie it with <b>red</b>. The silk stall sells ribbon.",
      20: "I tied the sheaf. But Farmer <b>Odo</b> is cutting Bess's field this year, and he'll cut it with the rest unless I talk him round.",
      30: 'Odo will leave the sheaf. Now I should say the words from the rhyme at the <b>tied sheaf</b>.',
      40: 'The field answered. I should tell <b>Bess</b>.',
      100: "Bess gave me a sheaf of golden grain. She says the field will remember me.",
    },
    markers: {
      0: { npc: 'bess', map: 'mainland', label: 'Talk to Bess' },
      10: { ...BOWED_WHEAT, map: 'mainland', label: 'Tie the bowing sheaf with red' },
      20: { npc: 'odo', map: 'mainland', label: 'Talk Odo round' },
      30: { ...BOWED_WHEAT, map: 'mainland', label: 'Say the words at the sheaf' },
      40: { npc: 'bess', map: 'mainland', label: 'Tell Bess' },
    },
    onArea: (g) => { if (onMainland(g)) become(g.objAt(BOWED_WHEAT.x, BOWED_WHEAT.y), g.questStage('harvest_give') >= 20 ? 'sheaf_given' : 'bowed_wheat'); },
    onObject: (g, o) => {
      const st = g.questStage('harvest_give');
      if (o.def.id === 'bowed_wheat') {
        g.message(st === 10 ? 'It leans hard towards the town, though there is no wind. The sheaf in the rhyme.' : o.def.examine);
        return true;
      }
      if (o.def.id !== 'sheaf_given') return false;
      if (st === 30) {
        g.message('You kneel by the sheaf and say it: <i>"Sleep, sheaf, and keep the seed; what we leave is what we need."</i>', 'quest');
        advance(g, 'harvest_give', 40, 'The whole field sighs, and every stalk bows west for one long moment. Tell Bess.');
      } else g.message(st === 20 ? "Odo will cut this with the rest unless someone talks him round." : o.def.examine);
      return true;
    },
    onUseItem: (g, itemId, on) => {
      if (on.obj?.def.id !== 'bowed_wheat' || itemId !== 'red_ribbon') return false;
      if (g.questStage('harvest_give') !== 10) { g.message('Better ask Miller Bess first. It is her field.'); return true; }
      g.takeItem('red_ribbon');
      become(on.obj, 'sheaf_given');
      advance(g, 'harvest_give', 20, "You tie the ribbon round the sheaf. But Odo is cutting Bess's field this year. Talk him round.");
      return true;
    },
    onEvent: (g, ev) => {
      if (ev.type === 'gather' && ev.item === 'grain' && g.questStage('harvest_give') >= 100 && g.rng() < 0.25) {
        g.giveItem('grain');
        g.message('The field gives a little extra.');
      }
    },
  },

  lamp_roads: {
    id: 'lamp_roads',
    name: 'Lamp Roads',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Cartographer Fen in his map room, once his map is finished.',
    requirements: [],
    rewards: ['1 Renown', '300 Agility XP', 'Run energy comes back half as fast again', 'The old lamp road stays lit'],
    journal: {
      0: 'Cartographer Fen has a parcel that needs to go somewhere in a hurry.',
      10: "Fen gave me a parcel for <b>Ness</b>, at the Gullwind lighthouse. It's sealed with a burning candle stub: if the stub burns out first, the seal is spoiled. Fen says the <b>old lamp road</b> runs straight there along the north of the outskirts, if I can get over Gull Water where its bridge fell, and that a lamplighter's seal drinks from every lamp it passes.",
      100: "Ness got her parcel, seal unbroken. She taught me a lamplighter's way of breathing on the run, and the old road's lamps are burning again.",
    },
    markers: {
      0: { npc: 'fen', map: 'mainland', label: 'Talk to Fen' },
      10: { npc: 'ness', map: 'mainland', label: 'Get the parcel to Ness, fast' },
    },
    onArea: setLamps,
    onTick: (g) => {
      // The stub burns wherever the parcel is: banking it doesn't stop the clock.
      if (g.questStage('lamp_roads') !== 10 || !g.owned('sealed_parcel')) return;
      g.setQuestVar('lamp_roads', 'fuse', v(g, 'lamp_roads', 'fuse') - 1);
      if (onMainland(g)) {
        const p = g.player;
        OLD_LAMPS.forEach((_, i) => {
          const at = lampAt(i), bit = 1 << i, lit = v(g, 'lamp_roads', 'lamps');
          if (!(lit & bit) && Math.max(Math.abs(at.x - p.x), Math.abs(at.y - p.y)) <= 3) {
            g.setQuestVar('lamp_roads', 'lamps', lit | bit);
            g.setQuestVar('lamp_roads', 'fuse', v(g, 'lamp_roads', 'fuse') + LAMP_TICKS);
            become(g.objAt(at.x, at.y), 'old_lamp_lit');
            if (!lit) g.message('As you pass, the old road lamp flickers and catches, and the stub on the parcel burns taller.', 'quest');
          }
        });
      }
      const fuse = v(g, 'lamp_roads', 'fuse');
      if (fuse === Math.floor(FUSE_TICKS / 2)) g.message('The candle stub on the parcel is half gone.', 'warn');
      if (fuse === 6) g.message('The candle stub is guttering!', 'warn');
      if (fuse <= 0) {
        g.takeItem('sealed_parcel', inBag(g, 'sealed_parcel'));
        g.player.bank = g.player.bank.filter((s) => s.id !== 'sealed_parcel');
        g.setQuestVar('lamp_roads', 'lamps', 0);
        setLamps(g);
        g.message('The candle stub gutters out, and the seal is spoiled. Back to Fen for another parcel.', 'warn');
      }
    },
  },

  hespers_candle: {
    id: 'hespers_candle',
    name: "Hesper's Candle",
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Brother Aldous in the Brindlewick chapel, once the Gullwind harbour lights are lit again.',
    requirements: [],
    rewards: ['1 Renown', '400 Devotion XP', 'A lesson lamp', "Hesper's candle, lit"],
    journal: {
      0: "Brother Aldous has heard about the harbour lights.",
      10: "The Order kept another of <b>Hesper's letters</b> (I can <b>read</b> it from my bag), and her candle mould. I should make her candle in the mould at <b>Corra's candle bench</b>, the way her letter says. Corra sells wax and wicks.",
      20: "I made Hesper's candle. Her letter says it must be lit from a <b>given flame</b>, never a struck one.",
      30: "Lit from the altar, it burns gold. I should show <b>Aldous</b>.",
      100: 'Aldous had never seen a flame that colour. Neither had I.',
    },
    markers: {
      0: { npc: 'aldous', map: 'mainland', label: 'Talk to Brother Aldous' },
      10: { ...port(19, 68), map: 'mainland', label: "Make Hesper's candle at Corra's bench" },
      20: { npc: 'aldous', map: 'mainland', label: 'Light it from a given flame' },
      30: { npc: 'aldous', map: 'mainland', label: 'Show Aldous' },
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'make' || g.questStage('hespers_candle') !== 10) return;
      if (ev.item === 'hesper_candle') advance(g, 'hespers_candle', 20, "It slides out of the mould whole: white, a ring of red, green at the heart. Now to light it, from a given flame.");
      if (ev.item === 'lumpy_candle') g.message("It comes out lumpy and brown. That's not it. Read Hesper's letter again.", 'quest');
    },
    onUseItem: (g, itemId, on) => {
      if (itemId !== 'hesper_candle') return false;
      if (on.item === 'tinderbox') { g.message('It catches, then goes out at once, as if it is waiting for something else.'); return true; }
      if (on.obj?.def.id === 'range' || on.obj?.def.id === 'furnace') { g.message('Not that flame.'); return true; }
      if (on.obj?.def.id !== 'altar') return false;
      g.takeItem('hesper_candle');
      g.giveItem('hesper_candle_lit');
      if (g.questStage('hespers_candle') === 20) advance(g, 'hespers_candle', 30, 'You hold the wick to the altar flame. It takes, and burns gold, and does not flicker. Show Aldous.');
      return true;
    },
  },

  what_grisk_ate: {
    id: 'what_grisk_ate',
    name: 'What Grisk Ate',
    difficulty: 'Novice',
    renown: 1,
    completeStage: 100,
    start: 'Talk to Innkeeper Pell in the Gilded Goose, after dealing with the Rat-King.',
    requirements: [],
    rewards: ['1 Renown', '500 Slaying XP', '200 coins', "Pell's contract board: Slaying contracts"],
    journal: {
      0: 'Innkeeper Pell has been hearing things in the cellar again.',
      10: "Tobiah has been asking Pell about the glass chip in Grisk's crown. I should go and see <b>Tobiah</b> in Gullwind.",
      15: "Tobiah wants the chip from Grisk's crown. I don't have the crown, but it might have fallen off: I should search Grisk's <b>junk throne</b> in the sewers.",
      20: 'The chip hums back when I hum to it (Hum it in my bag), louder the nearer it is to more of the same glass. Tobiah thinks there are <b>two more slivers</b>. I should hum my way to them.',
      30: 'I found both slivers. Together they hum a tune I know. I should take them to <b>Tobiah</b>.',
      100: "Tobiah thinks the rats grew bold on the glass. Someone should keep count of the bold ones: Pell's <b>contract board</b> in the Goose now hands out Slaying contracts.",
    },
    markers: {
      0: { npc: 'pell', map: 'mainland', label: 'Talk to Innkeeper Pell' },
      10: { npc: 'tobiah', map: 'mainland', label: 'Talk to Tobiah' },
      15: { x: 37, y: 26, map: 'sewers', label: "Search Grisk's throne" },
      30: { npc: 'tobiah', map: 'mainland', label: 'Bring Tobiah the slivers' },
    },
    npcs: [{ npc: 'shard_rat', ...SLIVER_FARM, when: (g) => g.questStage('what_grisk_ate') === 20 && v(g, 'what_grisk_ate', 'b') === 1 }],
    onItem: (g, itemId) => { if (itemId !== 'humming_chip') return false; hum(g); return true; },
    onObject: (g, o) => {
      if (o.def.id === 'contract_board') {
        if (g.questStage('what_grisk_ate') >= 100) readBoard(g);
        else g.message('Old notices about rats, curling at the edges. Nobody has pinned up anything new in months.');
        return true;
      }
      if (o.def.id !== 'junk_throne') return false;
      if (g.questStage('what_grisk_ate') === 15 && !g.owned('humming_chip')) {
        g.giveItem('humming_chip');
        advance(g, 'what_grisk_ate', 20, 'Among the spoons and buckles: a chip of strange glass, warm to the touch. It must have fallen from the crown. Hum to it, and follow the answer.');
      } else g.message('Spoons, buckles, a teapot and a lot of string.');
      return true;
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'kill' || ev.npc !== 'shard_rat' || g.questStage('what_grisk_ate') !== 20) return;
      g.setQuestVar('what_grisk_ate', 'b', 2);
      g.giveItem('glass_sliver');
      g.message('Something glints in the fallen rat\'s fur: a sliver of the strange glass.', 'quest');
      checkSlivers(g);
    },
  },
};
