import { ITEMS } from '../data/items';
import { LORE } from '../data/lore';
import { NPCS } from '../data/npcs';
import { QUESTS } from '../data/quests';
import { MAP_BUILDERS } from '../data/maps';
import { SHOPS } from '../data/shops';
import type { Game } from './game';
import { Npc } from './entities';
import { chebyshev, neighbours8 } from './pathfinding';
import { SKILLS, xpForLevel, type Skill } from './skills';

/** Developer console commands. Returns a reply line. */
export function runCommand(g: Game, line: string): string {
  const [cmd, ...args] = line.trim().replace(/^\//, '').split(/\s+/);
  const p = g.player;
  switch (cmd) {
    case 'help':
      return 'Commands: tele x y · give id [qty] · setlvl skill lvl · xp skill n · heal · spawn npc · talk npc · bank · shop id · goto map [x y] · wear id · face dir · use itemA itemB · walk x y · act x y · pos · items · quest id stage · flag name [0|1] · lore id|all · boss attack [last]|land attack|call|say|daze [hp%]';
    case 'tele': {
      const x = +args[0], y = +args[1];
      if (!g.world.walkable(x, y)) return 'That tile is not walkable.';
      g.teleport(x, y);
      return `Teleported to ${x},${y}.`;
    }
    case 'give': {
      const id = args[0];
      if (!ITEMS[id]) return `Unknown item "${id}". Try "items".`;
      g.giveItem(id, Math.max(1, Math.floor(+(args[1] ?? 1)) || 1));
      return `Gave ${id}.`;
    }
    case 'setlvl': {
      const s = args[0] as Skill;
      if (!SKILLS.includes(s)) return `Unknown skill. Skills: ${SKILLS.join(', ')}`;
      const lvl = Math.max(1, Math.min(99, +args[1]));
      p.xp[s] = xpForLevel(lvl);
      g.recalcLevels();
      if (s === 'vitality') p.curHp = p.maxHp;
      if (s === 'devotion') p.devPoints = lvl;
      g.touch();
      return `${s} set to ${lvl}.`;
    }
    case 'heal':
      p.curHp = p.maxHp;
      p.runEnergy = 100;
      g.touch();
      return 'Healed.';
    case 'spawn': {
      const def = NPCS[args[0]];
      if (!def) return `Unknown npc. NPCs: ${Object.keys(NPCS).join(', ')}`;
      const pos = g.world.nearestFree(p.x + 1, p.y);
      g.npcs.push(new Npc(def, pos));
      return `Spawned ${def.name}.`;
    }
    case 'talk': {
      const n = g.npcs.find((x) => x.def.id === args[0]);
      if (!n) return 'No such NPC on this map.';
      g.startDialogue(n);
      return `Talking to ${n.def.name}.`;
    }
    case 'bank':
      g.shopOpen = null;
      g.bankOpen = true;
      g.touch();
      return 'Bank opened.';
    case 'goto': {
      if (!g.areaFor(args[0] ?? '')) return `Maps: ${Object.keys(MAP_BUILDERS).join(', ')}`;
      const a = g.areaFor(args[0])!;
      const x = args[1] === undefined ? a.map.playerStart.x : +args[1], y = args[2] === undefined ? a.map.playerStart.y : +args[2];
      if (!Number.isFinite(x) || !Number.isFinite(y)) return 'Usage: goto map [x y]';
      g.enterMap(args[0], x, y);
      return `Now on ${a.map.name} at ${g.player.x},${g.player.y}.`;
    }
    case 'shop':
      if (!SHOPS[args[0]]) return `Shops: ${Object.keys(SHOPS).join(', ')}`;
      g.openShop(args[0]);
      return `${SHOPS[args[0]].name} opened.`;
    case 'wear': {
      const id = args[0];
      if (!ITEMS[id]) return `Unknown item "${id}".`;
      g.giveItem(id, 1);
      const slot = p.inventory.findIndex((s) => s?.id === id);
      if (slot >= 0) g.equip(slot);
      return `Wearing ${id}.`;
    }
    case 'face': {
      const d = args[0] as typeof p.facing;
      if (!['up', 'down', 'left', 'right'].includes(d)) return 'face up|down|left|right';
      p.facing = d;
      g.touch();
      return `Facing ${d}.`;
    }
    case 'use': {
      const a = p.inventory.findIndex((s) => s?.id === args[0]);
      const b = p.inventory.findIndex((s) => s?.id === args[1]);
      if (a < 0 || b < 0) return 'use itemA itemB (both must be in your inventory)';
      g.useItemOnItem(a, b);
      return `Used ${args[0]} on ${args[1]}.`;
    }
    case 'walk':
      g.walkTo(+args[0], +args[1]);
      return `Walking to ${args[0]},${args[1]}.`;
    case 'xp': {
      // gain xp in a skill as if by playing, e.g. "xp woodcutting 25" (shows the drop and the xp bar)
      const sk = args[0] as Skill;
      if (!SKILLS.includes(sk)) return `No skill called ${args[0]}.`;
      g.addXp(sk, +args[1] || 10);
      return `+${+args[1] || 10} ${sk} xp.`;
    }
    case 'act': {
      // do the first option of the object on a tile (walks there first), e.g. "act 18 12" to chop a tree
      const o = g.world.objects.get(g.world.key(+args[0], +args[1]));
      if (!o) return `Nothing at ${args[0]},${args[1]}.`;
      g.interact({ type: 'object', obj: o, option: o.def.actions[0] });
      g.tick(); // start right away if already next to it
      return `${o.def.actions[0]} ${o.def.name}.`;
    }
    case 'pos':
      return `You are at ${p.x},${p.y}.`;
    case 'items':
      return Object.keys(ITEMS).join(', ');
    case 'flag': // set (or with 0, clear) a player flag, e.g. flag charted_mainland
      if (!/^[a-z0-9_]{1,40}$/.test(args[0] ?? '')) return 'flag name [0|1]';
      g.player.flags[args[0]] = args[1] !== '0';
      return `Flag ${args[0]} ${args[1] === '0' ? 'cleared' : 'set'}.`;
    case 'lore': // add a lore-journal piece, or every piece
      if (args[0] === 'all') { for (const id of Object.keys(LORE)) g.addLore(id); return `${Object.keys(LORE).length} lore pieces known.`; }
      if (!Object.hasOwn(LORE, args[0] ?? '')) return `Unknown lore piece. Pieces: ${Object.keys(LORE).join(', ')}`;
      g.addLore(args[0]);
      return `Lore piece ${args[0]} added.`;
    case 'meet': { // enter a creature (or every creature) in the Bestiary, for screenshots
      const ids = args[0] === 'all' ? Object.values(NPCS).filter((n) => n.combat).map((n) => n.id) : [args[0] ?? ''];
      const bad = ids.find((id) => !NPCS[id]?.combat);
      if (bad !== undefined) return 'meet creature-id | all';
      for (const id of ids) g.player.bestiary[id] ??= { kills: 3, tried: [], drops: [] };
      g.uiVersion++;
      return `${ids.length} creature${ids.length === 1 ? '' : 's'} met.`;
    }
    case 'quest':
      if (!QUESTS[args[0]]) return `Unknown quest. Quests: ${Object.keys(QUESTS).join(', ')}`;
      if (!Number.isInteger(+args[1]) || +args[1] < 0) return 'quest id stage (stage is a whole number)';
      g.setQuestStage(args[0], +args[1]);
      return `Quest ${args[0]} set to stage ${args[1]}.`;
    case 'boss': { // put the nearest boss mid-fight, for screenshots: wind up an attack, shout, or be dazed
      const n = g.npcs.filter((m) => m.def.boss && !m.dead).sort((a, b) => chebyshev(a, p) - chebyshev(b, p))[0];
      if (!n) return 'No boss on this map.';
      const b = n.def.boss!;
      n.target = p;
      n.boss ??= { phase: 0, cast: null, nextSpecial: g.tickCount + 5, turn: 0, stunnedUntil: 0 };
      if (args[0] !== 'land' && args[1] !== undefined && args[1] !== 'last' && Number.isFinite(+args[1])) n.curHp = Math.max(1, Math.round((n.maxHp * +args[1]) / 100));
      n.lastCombatTick = p.lastCombatTick = g.tickCount;
      if (args[0] === 'say') { n.say = { text: b.intro, until: g.tickCount + 6 }; return `${n.def.name} speaks.`; }
      if (args[0] === 'daze') { n.boss.stunnedUntil = g.tickCount + 5; return `${n.def.name} is dazed.`; }
      if (args[0] === 'call') { n.boss.calledAt = g.tickCount; n.face(p); return `${n.def.name} calls for help.`; }
      const land = args[0] === 'land';
      const atk = b.attacks.find((a) => a.id === args[land ? 1 : 0]);
      if (!atk) return `boss ${b.attacks.map((a) => a.id).join('|')} [last]|land <attack>|call|say|daze [hp%]`;
      const tiles = atk.shape === 'area'
        ? neighbours8(p).concat([{ x: p.x, y: p.y }]).filter((q) => g.world.walkable(q.x, q.y))
        : neighbours8(n).filter((q) => g.world.walkable(q.x, q.y));
      n.face(p);
      if (land) { n.boss.struck = { atk, tick: g.tickCount, tiles }; return `${n.def.name}'s ${atk.id} lands.`; }
      // `last`: already in the final tick of the wind-up, the dodge window
      n.boss.cast = { atk, release: g.tickCount + (args.includes('last') ? 1 : atk.windup), tiles };
      return `${n.def.name} winds up ${atk.id}.`;
    }
    default:
      return `Unknown command "${cmd}". Type "help".`;
  }
}
