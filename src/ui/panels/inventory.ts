import type { UI } from '../ui';
import { item, type EquipSlot } from '../../data/items';
import { LORE } from '../../data/lore';
import { changeSign, compareGear } from '../../game/gear';
import { DAMAGE_TYPES, defenceFor } from '../../game/combat';
import { TYPE_NAMES } from '../../data/weapons';
import { usedIn } from '../../game/guide';
import { count } from '../../game/inventory';
import { SKILLS, SKILL_NAMES } from '../../game/skills';
import { iconUrl } from '../../render/icons';
import { bindPress, fmt, h } from '../dom';
import { type MenuOption, SHORT } from './shared';

export function gearChanges(ui: UI, id: string) {
  const p = ui.game.player;
  const c = compareGear(p.equipment, p.levels, id);
  if (!c) return null;
  const worn = p.equipment[c.slot] === id;
  const vs = worn ? 'worn' : c.replaces.length ? c.replaces.map((r) => item(r).name).join(' + ') : 'empty slot';
  const delta = (s: (typeof c.changes)[number]) => {
    const d = s.to - s.from;
    const n = s.key === 'speed' ? `${(Math.abs(d) * 0.6).toFixed(1)}s` : String(Math.abs(d));
    return `${d > 0 ? '+' : d < 0 ? '−' : ''}${n}`;
  };
  return { c, worn, vs, delta };
}

/** Comparison block for an item's long-press menu: stat changes against what's worn now. '' if it can't be worn. */
export function compareHtml(ui: UI, id: string): string {
  const r = ui.gearChanges(id);
  if (!r) return '';
  if (r.worn) return '<div class="vs">You are wearing one</div>';
  const chips = r.c.changes.filter((s) => s.to !== s.from).map((s) =>
    `<span class="${['down', 'same', 'up'][changeSign(s) + 1]}" title="${s.label}: ${s.from} → ${s.to}">${SHORT[s.key]} ${r.delta(s)}</span>`);
  const miss = r.c.missing.map((m) => `<span class="down">Needs ${SKILL_NAMES[m.skill]} ${m.level}</span>`);
  return `<div class="vs">vs ${r.vs}</div><div class="chips">${[...chips, ...miss].join('') || '<span class="same">No change</span>'}</div>`;
}

/** "Used in" for the long-press menu: what an item is made into, at most four lines. */
export function usedInHtml(ui: UI, id: string): string {
  const uses = usedIn(ui.game, id);
  if (!uses.length) return '';
  const more = uses.length > 4 ? ` and ${uses.length - 4} more` : '';
  return `<div class="vs">Used in: ${uses.slice(0, 4).join(', ')}${more}</div>`;
}

/** The same comparison as plain text, for hover tooltips. */
export function compareText(ui: UI, id: string): string {
  const r = ui.gearChanges(id);
  if (!r || r.worn) return '';
  const parts = r.c.changes.filter((s) => s.to !== s.from).map((s) => `${SHORT[s.key]} ${r.delta(s)}`);
  const miss = r.c.missing.map((m) => `needs ${SKILL_NAMES[m.skill]} ${m.level}`);
  return ` · vs ${r.vs}: ${[...parts, ...miss].join(', ') || 'no change'}`;
}

export function renderInventory(ui: UI, root: HTMLElement) {
  const g = ui.game;
  const used = g.player.inventory.filter(Boolean).length;
  ui.panelHead(root, 'Inventory', 'tab:bag', `<b>${used}</b> / ${g.player.inventory.length}`);
  const grid = h('div', 'inv');
  g.player.inventory.forEach((s, i) => {
    const el = ui.itemSlot(s?.id ?? null, s?.qty ?? 0);
    el.dataset.slot = String(i);
    if (ui.selectedSlot === i) el.classList.add('sel');
    if (s && g.isJunk(s.id)) { el.insertAdjacentHTML('beforeend', '<span class="junk">✗</span>'); el.title += ' (junk)'; }
    if (s) {
      bindPress(el, () => ui.inventoryTap(i), (x, y) => ui.inventoryMenu(i, x, y), {
        icon: iconUrl(item(s.id).icon),
        drop: (x, y) => {
          const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('.inv [data-slot]');
          if (target) { ui.clearSelection(); g.swapInventory(i, +target.dataset.slot!); }
        },
      });
    }
    grid.append(el);
  });
  root.append(grid);
}

export function inventoryOptions(ui: UI, i: number): MenuOption[] {
  const g = ui.game;
  const s = g.player.inventory[i];
  if (!s) return [];
  const d = item(s.id);
  const name = `<span class="itm">${d.name}</span>`;
  if (g.bankOpen) {
    return [
      { label: `Deposit-All ${name}`, run: () => g.deposit(i, true) },
      { label: `Deposit-1 ${name}`, run: () => g.deposit(i, false) },
      { label: `Examine ${name}`, run: () => g.examineItem(s.id) },
    ];
  }
  if (g.shopOpen) {
    const n = count(g.player.inventory, s.id);
    const sells = [1, 5, 10, Infinity].filter((q) => q === 1 || (q === Infinity ? n > 1 : q < n))
      .map((q) => ({ label: `Sell-${q === Infinity ? 'All' : q} ${name} <small>(${fmt(g.sellQuote(s.id, Math.min(q, n)))} coins)</small>`, run: () => ui.sellItem(s.id, q) }));
    return [
      ...(g.sellQuote(s.id, 1) > 0 || (d.value === 0 && d.tradeable !== false) ? sells : []),
      { label: `${g.isJunk(s.id) ? 'Unmark' : 'Mark'} ${name} as junk`, run: () => g.toggleJunk(s.id) },
      { label: `Examine ${name}`, run: () => g.examineItem(s.id) },
    ];
  }
  const opts: MenuOption[] = [];
  if (d.lore) {
    const lore = d.lore;
    opts.push({ label: `Read ${name}`, run: () => { g.addLore(lore); ui.openJournal(`lore:${LORE[lore].set}`); } });
  }
  if (d.lamp) opts.push({ label: `Rub ${name}`, run: () => ui.openLampPicker(i) });
  if (d.use) opts.push({ label: `${d.use} ${name}`, run: () => g.useItem(i) });
  if (d.food) opts.push({ label: `${d.food.verb ?? 'Eat'} ${name}`, run: () => g.eat(i) });
  if (d.equip) opts.push({ label: `${d.equip.slot === 'weapon' || d.equip.slot === 'shield' ? 'Wield' : 'Wear'} ${name}`, run: () => g.equip(i) });
  opts.push({ label: `Use ${name}`, run: () => ui.selectSlot(i) });
  opts.push({ label: `Drop ${name}`, run: () => { ui.clearSelection(); g.drop(i); } });
  if (g.isJunk(s.id)) {
    const junk = g.player.inventory.reduce((n, x) => n + (x && g.isJunk(x.id) ? x.qty : 0), 0);
    opts.push({ label: `Drop all junk <small>(${fmt(junk)})</small>`, run: () => { ui.clearSelection(); g.dropJunk(); } });
  }
  opts.push({ label: `${g.isJunk(s.id) ? 'Unmark' : 'Mark'} ${name} as junk`, run: () => g.toggleJunk(s.id) });
  opts.push({ label: `Examine ${name}`, run: () => g.examineItem(s.id) });
  return opts;
}

export function inventoryTap(ui: UI, i: number) {
  if (ui.selectedSlot !== null) {
    const a = ui.game.player.inventory[ui.selectedSlot];
    const b = ui.game.player.inventory[i];
    const sel = ui.selectedSlot;
    ui.clearSelection();
    if (sel !== i && a && b) ui.game.useItemOnItem(sel, i);
    return;
  }
  const s = ui.game.player.inventory[i];
  if (ui.game.shopOpen && s) { ui.sellItem(s.id, ui.shopQty); return; }
  ui.inventoryOptions(i)[0]?.run();
}

export function inventoryMenu(ui: UI, i: number, x: number, y: number) {
  if (!ui.game.player.inventory[i]) return;
  const s = ui.game.player.inventory[i]!;
  ui.openMenu(x, y, item(s.id).name, ui.inventoryOptions(i), ui.compareHtml(s.id) + ui.usedInHtml(s.id));
}

/** The XP lamp's skill picker: every skill with its level and the XP the lamp would give. */
export function openLampPicker(ui: UI, i: number) {
  const g = ui.game;
  const s = g.player.inventory[i];
  if (!s) return;
  const m = ui.menuEl;
  m.innerHTML = '';
  m.append(h('div', 't', `${item(s.id).name}: choose a skill`));
  const grid = h('div', 'skpick');
  for (const sk of SKILLS) {
    const b = h('button', '', `<img src="${iconUrl(`skill:${sk}`)}" alt=""><b>${g.player.levels[sk]}</b><small>+${fmt(g.lampXp(s.id, sk))}</small>`);
    b.title = `${SKILL_NAMES[sk]}: +${fmt(g.lampXp(s.id, sk))} XP`;
    b.addEventListener('click', () => { ui.closeMenu(); g.rubLamp(i, sk); });
    grid.append(b);
  }
  m.append(grid);
  ui.placeMenu(window.innerWidth / 2, window.innerHeight * 0.18);
}

export function renderEquipment(ui: UI, root: HTMLElement) {
  const g = ui.game;
  ui.panelHead(root, 'Combat', 'sword:steel', `Combat <b>${g.combatLevel}</b>`);
  // four across, like the bag, so the gear fills the panel: worn top to bottom down the second column
  const layout: (EquipSlot | null)[] = ['cape', 'head', 'neck', 'ammo', 'weapon', 'body', 'shield', 'hands', 'ring', 'legs', 'feet', null];
  const grid = h('div', 'equip');
  for (const slot of layout) {
    if (!slot) { grid.append(h('div')); continue; }
    const id = g.player.equipment[slot] ?? null;
    const el = ui.itemSlot(id, slot === 'ammo' ? g.player.ammoQty : 1);
    if (!id) { el.append(h('span', 'lbl', `<img src="${iconUrl(`slot:${slot}`)}" alt="${slot}">`)); el.title = slot; }
    else bindPress(el, () => g.unequip(slot), (x, y) => ui.openMenu(x, y, item(id).name, [
      { label: `Remove <span class="itm">${item(id).name}</span>`, run: () => g.unequip(slot) },
      { label: `Examine <span class="itm">${item(id).name}</span>`, run: () => g.examineItem(id) },
    ]));
    grid.append(el);
  }
  root.append(grid);
  ui.renderCombatStyle(root);
  const b = g.bonuses;
  const sign = (n: number) => `${n >= 0 ? '+' : ''}${n}`;
  const stat = (label: string, v: string) => `<span>${label}</span><b>${v}</b>`;
  // Defence by type in the tooltip; the cell shows plain Defence, starred when it varies by type.
  const statDef = () => {
    const per = DAMAGE_TYPES.map((t) => `${TYPE_NAMES[t]} ${sign(defenceFor(b, t))}`).join(' · ');
    const varies = DAMAGE_TYPES.some((t) => defenceFor(b, t) !== b.def);
    return `<span title="${per}">Defence</span><b title="${per}">${sign(b.def)}${varies ? '<sup>*</sup>' : ''}</b>`;
  };
  root.append(h('div', 'jsec stats', '<h4>Bonuses</h4><div class="statgrid">' +
    stat('Attack', sign(b.atk)) + stat('Strength', sign(b.str)) + statDef() +
    stat('Ranged', sign(b.rng ?? 0)) + stat('Arrows', sign(b.rngStr ?? 0)) + stat('Magic', sign(b.mag ?? 0)) +
    stat('Speed', `${(g.attackSpeed * 0.6).toFixed(1)}s`) + stat('Range', String(g.attackRange)) + '</div>'));
}
