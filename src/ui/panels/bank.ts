import { ITEM_CATEGORIES, ITEMS, bundleId, item, itemCategory } from '../../data/items';
import { SELL_CONFIRM_COINS } from '../../game/game';
import { count } from '../../game/inventory';
import { iconUrl } from '../../render/icons';
import { bindPress, escapeHtml, fmt, h, qtyLabel } from '../dom';
import { BANK_BUNDLE_KEY, type BankSort } from './shared';
import type { UI } from '../ui';

export function renderBank(ui: UI) {
  const g = ui.game;
  const b = ui.bank;
  const bank = g.player.bank;
  if (!ui.bankHead) {
    const el = h('header', 'bhead');
    const title = h('div', 'btitle');
    const search = h('input', 'bsearch') as HTMLInputElement;
    search.type = 'search';
    search.placeholder = 'Search';
    search.addEventListener('input', () => ui.renderBank());
    search.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') search.blur(); });
    const close = h('button', 'x', '✕');
    close.addEventListener('click', () => { g.bankOpen = false; });
    el.append(title, search, close);
    ui.bankHead = { el, title, search };
  }
  const { el: head, title, search } = ui.bankHead;
  const query = search.value.trim().toLowerCase();
  const scroll = b.querySelector('.grid')?.scrollTop ?? 0;
  for (const c of [...b.children]) if (c !== head) c.remove();
  if (!head.parentElement) b.prepend(head);
  const worth = bank.reduce((n, s) => n + item(s.id).value * s.qty, 0);
  title.innerHTML = `<h3>Bank</h3><span class="small">${bank.length} items · worth <b>${qtyLabel(worth)}</b> coins</span>`;

  // Tabs, with a count on each
  const tabs = h('div', 'btabs');
  const tabIcon: Record<string, string> = { all: 'tab:bag', gear: 'helm:steel', ammo: 'arrow:bronze', food: 'fish:shrimp:cooked', materials: 'ore:copper', tools: 'pickaxe:iron', misc: 'coins' };
  const tabName: Record<string, string> = { all: 'All', gear: 'Gear', ammo: 'Ammo', food: 'Food', materials: 'Materials', tools: 'Tools', misc: 'Misc' };
  for (const t of ['all', ...ITEM_CATEGORIES] as const) {
    const n = t === 'all' ? bank.length : bank.filter((s) => itemCategory(item(s.id)) === t).length;
    const btn = h('button', `${ui.bankView.tab === t ? 'on' : ''}${n ? '' : ' empty'}`,
      `<img src="${iconUrl(tabIcon[t])}" alt=""><span>${tabName[t]}</span><i>${n}</i>`);
    btn.title = tabName[t];
    btn.addEventListener('click', () => { ui.bankView.tab = t; ui.saveBankView(); ui.renderBank(); });
    tabs.append(btn);
  }
  b.append(tabs);

  // Sort
  const sorts: [BankSort, string][] =[['custom', 'My order'], ['value', 'Value'], ['qty', 'Quantity'], ['name', 'Name'], ['type', 'Type']];
  const sortRow = h('div', 'bsort', '<span class="small">Sort</span>');
  for (const [id, label] of sorts) {
    const btn = h('button', ui.bankView.sort === id ? 'on' : '', label);
    btn.addEventListener('click', () => { ui.bankView.sort = id; ui.saveBankView(); ui.renderBank(); });
    sortRow.append(btn);
  }
  b.append(sortRow);

  // Items: filter, then sort a list of bank indices (withdrawing always uses the real index)
  let shown = bank.map((s, i) => ({ s, i, d: item(s.id) }));
  if (ui.bankView.tab !== 'all') shown = shown.filter((x) => itemCategory(x.d) === ui.bankView.tab);
  if (query) shown = shown.filter((x) => x.d.name.toLowerCase().includes(query));
  const catOrder = (x: (typeof shown)[number]) => ITEM_CATEGORIES.indexOf(itemCategory(x.d));
  const sorters: Record<string, (a: (typeof shown)[number], b: (typeof shown)[number]) => number> = {
    custom: (a, c) => a.i - c.i,
    value: (a, c) => c.d.value * c.s.qty - a.d.value * a.s.qty || c.d.value - a.d.value,
    qty: (a, c) => c.s.qty - a.s.qty,
    name: (a, c) => a.d.name.localeCompare(c.d.name),
    type: (a, c) => catOrder(a) - catOrder(c) || a.d.name.localeCompare(c.d.name),
  };
  shown.sort(sorters[ui.bankView.sort]);
  const canDrag = ui.bankView.sort === 'custom' && !query;

  const grid = h('div', 'grid');
  for (const { s, i, d } of shown) {
    const el = ui.itemSlot(s.id, s.qty);
    el.dataset.bank = String(i);
    el.querySelector('.q')?.remove();
    el.insertAdjacentHTML('beforeend', `<span class="q">${qtyLabel(s.qty)}</span>`);
    if (ui.bankView.sort === 'value') el.insertAdjacentHTML('beforeend', `<span class="v">${qtyLabel(d.value * s.qty)}</span>`);
    el.title = `${d.name} ×${fmt(s.qty)} · ${fmt(d.value * s.qty)} coins${ui.compareText(s.id)}`;
    const name = `<span class="itm">${d.name}</span>`;
    const bun = ui.withdrawBundle && !!ITEMS[bundleId(s.id)];
    const as = bun ? ' <small>(bundle)</small>' : '';
    bindPress(el, () => g.withdraw(i, ui.withdrawQty, bun), (x, y) => ui.openMenu(x, y, `${d.name} ×${fmt(s.qty)}`, [
      { label: `Withdraw-1 ${name}${as}`, run: () => g.withdraw(i, 1, bun) },
      { label: `Withdraw-5 ${name}${as}`, run: () => g.withdraw(i, 5, bun) },
      { label: `Withdraw-10 ${name}${as}`, run: () => g.withdraw(i, 10, bun) },
      { label: `Withdraw-All ${name}${as}`, run: () => g.withdraw(i, Infinity, bun) },
      { label: `Examine ${name}`, run: () => g.examineItem(s.id) },
    ], ui.compareHtml(s.id)), canDrag ? {
      icon: iconUrl(d.icon),
      drop: (x, y) => {
        const t = document.elementFromPoint(x, y)?.closest<HTMLElement>('#bank [data-bank]');
        if (t) g.moveBankItem(i, +t.dataset.bank!);
      },
    } : undefined);
    grid.append(el);
  }
  if (!shown.length) {
    grid.append(h('div', 'small empty', !bank.length ? 'Your bank is empty. Tap items in your inventory to deposit them.'
      : query ? `Nothing called "${escapeHtml(query)}" here.` : 'Nothing in this tab yet.'));
  }
  b.append(grid);
  grid.scrollTop = scroll;

  // Footer: withdraw amount + deposit buttons
  const foot = h('div', 'bfoot');
  const qtys = h('div', 'bqty', '<span class="small">Take</span>');
  for (const q of [1, 5, 10, Infinity]) {
    const btn = h('button', ui.withdrawQty === q ? 'on' : '', q === Infinity ? 'All' : `${q}`);
    btn.addEventListener('click', () => { ui.withdrawQty = q; ui.renderBank(); });
    qtys.append(btn);
  }
  const bundle = h('button', ui.withdrawBundle ? 'on' : '', 'Bundle');
  bundle.title = 'Take items that don\'t stack as one bundle: one slot, sells as the item, unties in the bank';
  bundle.addEventListener('click', () => {
    ui.withdrawBundle = !ui.withdrawBundle;
    localStorage.setItem(BANK_BUNDLE_KEY, ui.withdrawBundle ? '1' : '0');
    ui.renderBank();
  });
  qtys.append(bundle);
  foot.append(qtys);
  const deps = h('div', 'bdep');
  const dep = h('button', '', `<img src="${iconUrl('tab:bag')}" alt="">${ui.compact ? 'Bag' : 'Deposit bag'}`);
  dep.title = 'Deposit everything in your inventory';
  dep.addEventListener('click', () => g.depositAll());
  const depEq = h('button', '', `<img src="${iconUrl('helm:steel')}" alt="">${ui.compact ? 'Worn' : 'Deposit worn'}`);
  depEq.title = 'Deposit everything you are wearing';
  depEq.addEventListener('click', () => g.depositEquipment());
  deps.append(dep, depEq);
  foot.append(deps);
  b.append(foot);
  if (canDrag && bank.length > 1) b.append(h('div', 'small bhint', 'Tip: drag items to rearrange them in "My order".'));
}

/** Ask before a sale worth a lot of coins; otherwise sell straight away. */
export function confirmSale(ui: UI, coins: number, what: string, sell: () => void) {
  if (coins < SELL_CONFIRM_COINS) { sell(); return; }
  ui.openMenu(window.innerWidth / 2, window.innerHeight / 2, `Sell ${what} for ${fmt(coins)} coins?`, [
    { label: 'Yes, sell', run: sell },
    { label: 'No', run: () => {} },
  ]);
}

export function sellItem(ui: UI, id: string, qty: number) {
  const g = ui.game;
  const n = Math.min(qty, count(g.player.inventory, id));
  if (n <= 0) return;
  ui.confirmSale(g.sellQuote(id, n), `${n > 1 ? `${fmt(n)} × ` : ''}${item(id).name.toLowerCase()}`, () => g.sell(id, n));
}
