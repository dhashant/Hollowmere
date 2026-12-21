import { muffleGong } from './warren';
import { COLLAPSE_FLAG } from '../../data/regions/mainland/map/quarry';
import { SHORTCUT_FLAG } from '../../data/regions/mainland/map/sewers';
import { COOKING, OBJECTS } from '../../data/objects';
import { SHOPS } from '../../data/shops';
import type { Npc, WorldObject } from '../entities';
import { add, count, freeSlots, hasRoomFor, type Stack } from '../inventory';
import { cutHollowRoots } from './hollow';
import { HOLLIN_DEADFALL_FLAG } from '../../data/regions/mainland/quests/quests-gnarlroot';
import { fireBallista, openSluice, turnWinch } from './fort';
import { STALL_BAN_TICKS } from './shared';
import type { Game } from '../game';

/** Thieving from a market stall; getting caught bans you from trading there for a while. */
export function stealFromStall(game: Game, o: WorldObject) {
  const st = o.def.stall!;
  const p = game.player;
  if (p.levels.thieving < st.level) { game.message(`You need Thieving level ${st.level} to steal from this stall.`, 'warn'); return; }
  if (freeSlots(p.inventory) === 0) { game.message('Your inventory is too full.', 'warn'); return; }
  p.face(o);
  p.lastActionTick = game.tickCount;
  const chance = Math.min(0.95, 0.6 + (p.levels.thieving - st.level) * 0.01);
  if (game.rng() < chance) {
    for (const d of game.rollDrops(st.loot)) game.giveItem(d.id, d.qty);
    game.addXp('thieving', st.xp);
    game.message(`You swipe something from the ${o.def.name.toLowerCase()}.`);
  } else {
    // After Cord's Warning, Cord puts in a word for his informant: bans last half as long.
    game.stallBans[st.shop] = game.tickCount + (game.questStage('cords_warning') >= 100 ? STALL_BAN_TICKS / 2 : STALL_BAN_TICKS);
    p.stunnedUntil = game.tickCount + 3;
    game.message(`${SHOPS[st.shop]?.name ?? o.def.name}: "Thief! Away from my stall!" They won't trade with you for a while.`, 'warn');
    game.emit({ type: 'caught', shop: st.shop });
  }
  game.touch();
}

export function pickpocket(game: Game, n: Npc) {
  const t = n.def.thieving;
  const p = game.player;
  if (!t) { game.message("You can't steal from that."); return; }
  if (p.levels.thieving < t.level) { game.message(`You need Thieving level ${t.level} to pickpocket them.`, 'warn'); return; }
  if (!hasRoomFor(p.inventory, 'coins')) { game.message('Your inventory is too full.', 'warn'); return; }
  // 60% at the required level, rising to 95%.
  const chance = Math.min(0.95, 0.6 + (p.levels.thieving - t.level) * 0.01);
  if (game.rng() < chance) {
    for (const d of game.rollDrops(t.loot)) {
      game.recordItemSource(d.id, `Taken from ${n.def.name}`);
      game.giveItem(d.id, d.qty);
    }
    game.addXp('thieving', t.xp);
    game.message(`You pick the ${n.def.name.toLowerCase()}'s pocket.`);
    game.emit({ type: 'steal', npc: n.def.id, ok: true });
  } else {
    game.message(`${n.def.name}: "Hey! Hands off!" You've been stunned.`, 'warn');
    n.face(p);
    n.talkingUntil = game.tickCount + 2;
    p.stunnedUntil = game.tickCount + t.stunTicks;
    game.hit(p, Math.min(p.curHp - 1, t.damage));
    p.lastCombatTick = game.tickCount;
    game.touch();
    game.emit({ type: 'steal', npc: n.def.id, ok: false });
  }
}

export function crossAgility(game: Game, o: WorldObject) {
  const p = game.player;
  const ag = o.def.agility!;
  if (p.levels.agility < ag.level) { game.message(`You need Agility level ${ag.level} to cross here.`, 'warn'); return; }
  // Land on the far side: mirror the player's position through the obstacle.
  // From a diagonal, land straight across along either axis if the mirrored tile is no good.
  const dx = o.x - p.x, dy = o.y - p.y;
  const land = [{ x: o.x + dx, y: o.y + dy }, { x: o.x + dx, y: o.y }, { x: o.x, y: o.y + dy }]
    .find((t) => (t.x !== o.x || t.y !== o.y) && game.world.walkable(t.x, t.y));
  if (!land) { game.message('You need to approach it straight on.', 'warn'); return; }
  const tx = land.x, ty = land.y;
  p.stepTo(tx, ty); // px/py still hold the start tile, so the hop animates across
  game.addXp('agility', ag.xp);
  game.message(ag.text ?? 'You hop nimbly across the stones.');
}

/** Old Quarry Depths: the roof comes down, and the rubble blocking the south passage shakes loose. */
export function collapseQuarry(game: Game, announce: boolean) {
  for (const o of game.world.objects.values()) {
    if (o.def.id === 'rubble_wall') o.def = OBJECTS.rubble_clear;
    else if (o.def.id === 'timber_prop') o.def = OBJECTS.timber_prop_down;
  }
  if (!announce) return;
  game.player.flags[COLLAPSE_FLAG] = true;
  game.message('The last prop gives. The roof groans, and a great fall shakes down the hall. When the dust clears, the rubble in the south passage is loose and the way is open!', 'quest');
}

export function objectOption(game: Game, o: WorldObject, option: string) {
  const p = game.player;
  if (o.def.agility) { game.crossAgility(o); return; }
  if ((o.def.id === 'deadfall' || o.def.id === 'deadfall_bare') && !p.flags[HOLLIN_DEADFALL_FLAG]) { game.message('Fallen boughs. They are not yours to take: the Hollin leave their deadfall for their friends.', 'warn'); return; }
  if (o.def.id === 'hollow_entrance' || o.def.id === 'hollow_entrance_part') { cutHollowRoots(game, o); return; }
  const link = game.linkAt(o.x, o.y, 'object');
  if (link) {
    if ((o.def.id === 'sewer_grate' || o.def.id === 'sewer_ladder') && !p.flags[SHORTCUT_FLAG]) {
      game.message(o.def.id === 'sewer_grate' ? 'The grate is bolted shut. The militia keep the key.' : 'The grate at the top is bolted shut from above.', 'warn');
      return;
    }
    game.startTravel(link.to, link.tx, link.ty, link.text);
    return;
  }
  if (game.questHook((q) => q.onObject?.(game, o, option))) return;
  if (option === 'Give back' && o.def.resource?.skill === 'foraging') {
    if (game.questStage('take_whats_given') < 10) { game.message('A woodland healer may know how to give back to the patch.', 'warn'); return; }
    if (!count(p.inventory, 'redberries')) { game.message('Bring a redberry to leave its seeds.', 'warn'); return; }
    game.startGather(o, o.def.resource);
    if (p.activity?.type === 'gather' && p.activity.obj === o) p.activity.giveBack = true;
    return;
  }
  if (o.def.stall) {
    if (option === 'Steal-from') game.stealFromStall(o);
    else game.openShop(o.def.stall.shop);
    return;
  }
  const res = o.def.methods?.[option] ?? o.def.resource;
  if (res) { game.startGather(o, res); return; }
  switch (o.def.id) {
    case 'range': {
      // "Cook:<raw>" from the range's long-press menu cooks that food
      if (option.startsWith('Cook:')) { game.cook(o, option.slice(5)); return; }
      const stock = COOKING.filter((c) => count(p.inventory, c.raw) > 0);
      if (!stock.length) { game.message('You have nothing to cook.'); return; }
      const have = stock.filter((c) => p.levels.cooking >= c.level);
      if (!have.length) { game.message(`You need Cooking level ${Math.min(...stock.map((c) => c.level))} to cook what you have.`, 'warn'); return; }
      // one kind: cook it; several: the last one chosen if you still have it, else ask
      const last = have.find((c) => c.raw === game.lastCook);
      if (have.length === 1 || last) { game.cook(o, (last ?? have[0]).raw); return; }
      game.choice = { title: 'What would you like to cook?', recipes: [], obj: o, cook: have.map((c) => c.raw) };
      game.touch();
      return;
    }
    case 'snagged_pot': {
      const st = game.questStage('tall_tales');
      if (st === 30 || (st === 40 && game.owned('brannicks_pot') === 0)) {
        if (freeSlots(p.inventory) === 0) { game.message('You need a free space in your pack.', 'warn'); return; }
        game.giveItem('brannicks_pot');
        if (st === 30) game.setQuestStage('tall_tales', 40);
        game.message('You haul up the rope. A battered lobster pot! No sign of any giant lobster.', 'quest');
      } else game.message('Just rope and weed, snagged on the stones.');
      return;
    }
    case 'valve': { // the Sewers: one wheel lifts every sluice gate on the map
      const gates = [...game.world.objects.values()].filter((g) => g.def.id === 'sluice');
      if (!gates.length) { game.message('The wheel spins freely. The gates are already up.'); return; }
      for (const g of gates) g.def = OBJECTS.sluice_open;
      p.face(o);
      game.message('You heave the wheel round. Somewhere a chain rattles, and the sluice gates grind upward.');
      return;
    }
    case 'fort_winch': turnWinch(game, o); return;
    case 'fort_sluice': openSluice(game, o); return;
    case 'ballista': fireBallista(game, o); return;
    case 'alarm_gong': // the Goblin Warren: stop it ringing
      muffleGong(game, o);
      return;
    case 'timber_prop': { // Old Quarry Depths: knock out all three props and the roof sheds a fall
      p.face(o);
      o.def = OBJECTS.timber_prop_down;
      const left = [...game.world.objects.values()].filter((g) => g.def.id === 'timber_prop').length;
      if (left > 0) { game.message(`You knock the prop out. The roof creaks. ${left === 1 ? 'One more' : 'Two more'} hold it up.`); return; }
      collapseQuarry(game, true);
      return;
    }
    case 'signpost':
    case 'signpost_gate':
    case 'milestone':
      game.message(o.def.examine);
      return;
    case 'windmill': { // Flour Power: hammer the seized brake free, then the millstones are yours
      const st = game.questStage('flour_power');
      if (st === 10) {
        if (count(p.inventory, 'hammer') === 0) { game.message('The brake is rusted fast. A few good knocks with a hammer might free it.', 'warn'); return; }
        p.face(o);
        p.lastActionTick = game.tickCount;
        game.setQuestStage('flour_power', 20);
        game.message('You climb the ladder and hammer the seized brake. With a groan, the sails begin to turn! Tell Bess.', 'quest');
        return;
      }
      if (st < 30) { game.message(st === 0 ? "The sails are jammed and the door's locked. Miller Bess will know what's wrong." : 'Bess wants grain for the bakery before anyone else uses the millstones.'); return; }
      game.openStation(o);
      return;
    }
    case 'blighted_wheat': { // The Lantern's Call: a sample of the grey rot for Aldous
      const st = game.questStage('lanterns_call');
      if (st === 20 || (st === 30 && game.owned('blight_sample') === 0)) {
        if (freeSlots(p.inventory) === 0) { game.message('You need a free space in your pack.', 'warn'); return; }
        game.giveItem('blight_sample');
        if (st === 20) game.setQuestStage('lanterns_call', 30);
        game.message('You pull up a grey stalk. The root crumbles like wet bark. Brother Aldous should see this.', 'quest');
      } else game.message('Grey, rotten wheat. It smells of wet bark, not of wheat at all.');
      return;
    }
    case 'bank_booth':
      game.openBank();
      return;
    case 'shrine':
    case 'altar':
      if (option === 'Pray' || count(p.inventory, 'bones') === 0) { game.pray(o.def.id); return; }
      p.activity = { type: 'offer', timer: 0, at: o.def.id };
      return;
    case 'furnace':
    case 'anvil':
    case 'tanning_rack':
    case 'candle_bench':
      game.openStation(o);
      return;
    case 'wreck':
      if (p.flags.wreck_searched) { game.message('You find nothing else of use in the wreck.'); return; }
      p.flags.wreck_searched = true;
      game.giveItem('leather_boots');
      game.giveItem('coins', 12);
      game.message('You find a pair of leather boots and a few soggy coins. Maybe someone at the lighthouse up north can help.', 'quest');
      return;
    case 'gravestone': {
      const items = o.items ?? [];
      const left: Stack[] = [];
      for (const s of items) {
        const n = add(p.inventory, s.id, s.qty);
        if (n < s.qty) left.push({ id: s.id, qty: s.qty - n });
      }
      if (left.length) { o.items = left; game.message('You could not carry everything. The rest remains in the gravestone.', 'warn'); }
      else { game.world.objects.delete(game.world.key(o.x, o.y)); game.message('You retrieve your belongings.'); }
      game.touch();
      return;
    }
  }
  game.message(`Nothing interesting happens. (${option})`);
}

/** Pray at a shrine or altar. After *The Lantern's Call*, the chapel altar also heals you fully. */
export function pray(game: Game, at = 'shrine') {
  const p = game.player;
  const heal = at === 'altar' && game.questStage('lanterns_call') >= 100 && p.curHp < p.maxHp;
  if (p.devPoints >= p.levels.devotion && !heal) { game.message('Your Devotion points are already full.'); return; }
  p.devPoints = p.levels.devotion;
  p.devDrain = 0;
  if (heal) p.curHp = p.maxHp;
  game.message(heal ? 'You kneel at the altar. The Lantern restores your Devotion and heals your wounds.' : `You kneel at the ${at}. Your Devotion points are restored.`);
  game.touch();
}
