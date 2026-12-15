import { TILE } from '../core/constants';
import { item } from '../data/items';
import { COOKING } from '../data/objects';
import { count } from '../game/inventory';
import type { Npc } from '../game/entities';
import type { Game } from '../game/game';
import type { Renderer } from '../render/renderer';
import { bindPress } from './dom';
import type { MenuOption, UI } from './ui';

interface TileOption extends MenuOption { kind: 'npc' | 'obj' | 'item' | 'walk' | 'examine' }

/** All interaction options at a screen point, best default first. */
function optionsAt(game: Game, renderer: Renderer, ui: UI, clientX: number, clientY: number, t: number): TileOption[] {
  const tile = renderer.screenToTile(clientX, clientY);
  const opts: TileOption[] = [];
  const examines: TileOption[] = [];

  // "Use item with ..." mode
  if (ui.selectedSlot !== null) {
    const s = game.player.inventory[ui.selectedSlot];
    const o = game.world.objectAt(tile.x, tile.y) ?? [1, 2].map((dy) => game.world.objectAt(tile.x, tile.y + dy)).find((b) => b?.def.resource?.skill === 'woodcutting');
    if (s && o) {
      const slot = ui.selectedSlot;
      return [{
        kind: 'obj', label: `Use ${item(s.id).name} → <span class="obj">${o.def.name}</span>`,
        run: () => { ui.clearSelection(); game.interact({ type: 'use-on-object', itemId: game.player.inventory[slot]?.id ?? s.id, obj: o }); },
      }];
    }
    // Using an item on anyone: a shopkeeper buys it, and quests catch the rest (a glyph on a frog).
    const keeper = game.npcs.find((n) => !n.dead && n.x === tile.x && n.y === tile.y) ?? renderer.npcNear(clientX, clientY, t);
    if (s && keeper) {
      const slot = ui.selectedSlot;
      return [{
        kind: 'npc', label: `Use ${item(s.id).name} → <span class="npc">${keeper.def.name}</span>`,
        run: () => { ui.clearSelection(); game.interact({ type: 'use-on-npc', itemId: game.player.inventory[slot]?.id ?? s.id, npc: keeper }); },
      }];
    }
  }

  // NPCs: exact tile first, else the closest drawn NPC (finger-friendly).
  const onTile = game.npcs.filter((n) => !n.dead && n.x === tile.x && n.y === tile.y);
  const near = renderer.npcNear(clientX, clientY, t);
  const npcs: Npc[] = onTile.length ? onTile : near ? [near] : [];
  for (const n of npcs) {
    const level = n.def.combat?.level;
    const diff = level === undefined ? 0 : level - game.combatLevel;
    const danger = diff <= -5 ? 'easy' : diff >= 5 ? 'hard' : 'near';
    const levelTag = level === undefined ? '' : ` <small class="npc-level ${danger}" title="Your combat level is ${game.combatLevel}">(level ${level})</small>`;
    const name = `<span class="npc">${n.def.name}${levelTag}</span>`;
    if (n.def.combat) opts.push({ kind: 'npc', label: `Attack ${name}`, run: () => game.interact({ type: 'npc', npc: n, option: 'Attack' }) });
    if (n.def.dialogue) opts.push({ kind: 'npc', label: `Talk-to ${name}`, run: () => game.interact({ type: 'npc', npc: n, option: 'Talk-to' }) });
    if (n.def.shop) opts.push({ kind: 'npc', label: `Trade ${name}`, run: () => game.interact({ type: 'npc', npc: n, option: 'Trade' }) });
    if (n.def.thieving) opts.push({ kind: 'npc', label: `Pickpocket ${name}`, run: () => game.interact({ type: 'npc', npc: n, option: 'Pickpocket' }) });
    examines.push({ kind: 'examine', label: `Examine ${name}`, run: () => game.examineNpc(n) });
  }

  for (const gi of game.groundItems.filter((g) => g.x === tile.x && g.y === tile.y)) {
    const d = item(gi.id);
    opts.push({ kind: 'item', label: `Take <span class="itm">${d.name}${gi.qty > 1 ? ` (${gi.qty})` : ''}</span>`, run: () => game.interact({ type: 'pickup', gi }) });
    examines.push({ kind: 'examine', label: `Examine <span class="itm">${d.name}</span>`, run: () => game.examineItem(gi.id) });
  }

  let o = game.world.objectAt(tile.x, tile.y);
  // Tall trees: tapping the canopy above a trunk means the tree, not the tile behind it.
  if (!o && !npcs.length) {
    for (const dy of [1, 2]) {
      const below = game.world.objectAt(tile.x, tile.y + dy);
      if (below?.def.resource?.skill === 'woodcutting') { o = below; break; }
    }
  }
  if (o) {
    const name = `<span class="obj">${o.def.name}</span>`;
    for (const a of o.def.actions) opts.push({ kind: 'obj', label: `${a} ${name}`, run: () => game.interact({ type: 'object', obj: o, option: a }) });
    // a range lists each kind of raw food you carry, so you can pick one
    if (o.def.id === 'range') {
      for (const c of COOKING.filter((c) => count(game.player.inventory, c.raw) > 0)) {
        opts.push({ kind: 'obj', label: `Cook <span class="itm">${item(c.raw).name}</span>`, run: () => game.interact({ type: 'object', obj: o, option: `Cook:${c.raw}` }) });
      }
    }
    examines.push({ kind: 'examine', label: `Examine ${name}`, run: () => game.examineObject(o) });
  }

  // Critters never stop a tap from walking: examining one is in the long-press menu.
  for (const c of game.critters) {
    if (c.hidden || c.x !== tile.x || c.y !== tile.y) continue;
    examines.push({ kind: 'examine', label: `Examine <span class="npc">${c.def.name}</span>`, run: () => game.examineCritter(c) });
  }

  opts.push({
    kind: 'walk', label: 'Walk here',
    run: () => game.walkTo(tile.x, tile.y),
  });
  return [...opts, ...examines];
}

export function setupCanvasInput(canvas: HTMLCanvasElement, game: Game, renderer: Renderer, ui: UI, progress: () => number) {
  const markerFor = (opt: TileOption, clientX: number, clientY: number) => {
    const w = renderer.screenToWorld(clientX, clientY);
    const tile = renderer.screenToTile(clientX, clientY);
    const walk = opt.kind === 'walk';
    renderer.marker = {
      x: walk ? tile.x * TILE + TILE / 2 : w.x, y: walk ? tile.y * TILE + TILE / 2 : w.y,
      color: walk ? '#f0e040' : '#e03030', time: performance.now(),
    };
  };

  bindPress(
    canvas,
    (e) => {
      ui.closeMenu();
      const opts = optionsAt(game, renderer, ui, e.clientX, e.clientY, progress());
      if (ui.selectedSlot !== null && opts[0]?.kind === 'walk') ui.clearSelection();
      const first = opts[0];
      if (!first) return;
      markerFor(first, e.clientX, e.clientY);
      first.run();
    },
    (x, y) => {
      const opts = optionsAt(game, renderer, ui, x, y, progress());
      ui.openMenu(x, y, 'Choose option', opts.map((o) => ({
        label: o.label,
        run: () => { markerFor(o, x, y); o.run(); },
      })));
    },
  );

  // Desktop hover text: shows what a left-click will do.
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const opts = optionsAt(game, renderer, ui, e.clientX, e.clientY, progress());
    const first = opts[0];
    const extra = opts.length > 2 ? ` <span style="color:#aaa">/ ${opts.length - 1} more options</span>` : '';
    ui.setHover(first && first.kind !== 'walk' ? `${first.label}${extra}` : '');
  });

  canvas.addEventListener('wheel', (e) => { e.preventDefault(); renderer.setZoom(e.deltaY > 0 ? -1 : 1); }, { passive: false });
}
