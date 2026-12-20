import { item } from '../../data/items';
import { count } from '../../game/inventory';
import { shopBuys } from '../../game/shop';
import { SHOPS } from '../../data/shops';
import { iconUrl } from '../../render/icons';
import { bindPress, fmt, h, qtyLabel } from '../dom';
import type { UI } from '../ui';

export function renderShop(ui: UI) {
  const g = ui.game;
  const shop = g.shopOpen ? SHOPS[g.shopOpen] : undefined;
  const b = ui.shop;
  if (!shop) return;
  const scroll = b.querySelector('.grid')?.scrollTop ?? 0;
  b.innerHTML = '';
  const coins = count(g.player.inventory, 'coins');
  const head = h('header', 'bhead');
  head.append(h('div', 'btitle', `<h3>${shop.name}</h3><span class="small">You have <b>${qtyLabel(coins)}</b> coins</span>`));
  const close = h('button', 'x', '✕');
  close.addEventListener('click', () => g.closeShop());
  head.append(close);
  b.append(head);

  // Buy / Sell tabs
  const bag = [...new Set(g.player.inventory.filter((s) => s && s.id !== 'coins').map((s) => s!.id))];
  const shelf = g.shopShelf(shop.id);
  const tabs = h('div', 'btabs');
  // A shop that buys nothing (the tavern) has no Sell tab; the Sell count is what this shop will take.
  const buysAny = shop.buys === 'all' || shop.buys.length > 0;
  if (!buysAny) ui.shopTab = 'buy';
  const sellN = bag.filter((id) => shopBuys(shop, item(id))).length;
  for (const [t, icon, label, n] of [['buy', 'coins', 'Buy', shelf.filter((x) => x.qty > 0).length], ['sell', 'tab:bag', 'Sell', sellN]] as const) {
    if (t === 'sell' && !buysAny) continue;
    const btn = h('button', ui.shopTab === t ? 'on' : '', `<img src="${iconUrl(icon)}" alt=""><span>${label}</span><i>${n}</i>`);
    btn.addEventListener('click', () => { ui.shopTab = t; ui.renderShop(); });
    tabs.append(btn);
  }
  b.append(tabs);

  const grid = h('div', 'grid');
  if (ui.shopTab === 'buy') {
    for (const x of shelf) {
      const d = item(x.id);
      const el = ui.itemSlot(x.id, x.qty);
      el.querySelector('.q')?.remove();
      el.insertAdjacentHTML('beforeend', `<span class="q">${qtyLabel(x.qty)}</span><span class="v">${qtyLabel(x.price)}</span>`);
      if (x.qty <= 0) el.classList.add('out');
      el.title = `${d.name} · ${fmt(x.price)} coins each${x.qty <= 0 ? ' · sold out' : ''}${ui.compareText(x.id)}`;
      const name = `<span class="itm">${d.name}</span>`;
      bindPress(el, () => g.buy(x.id, ui.shopQty), (px, py) => ui.openMenu(px, py, `${d.name} · ${fmt(x.price)} coins`, [
        { label: `Buy-1 ${name}`, run: () => g.buy(x.id, 1) },
        { label: `Buy-5 ${name}`, run: () => g.buy(x.id, 5) },
        { label: `Buy-10 ${name}`, run: () => g.buy(x.id, 10) },
        { label: `Examine ${name}`, run: () => g.examineItem(x.id) },
      ], ui.compareHtml(x.id)));
      grid.append(el);
    }
  } else {
    for (const id of bag) {
      const d = item(id);
      const n = count(g.player.inventory, id);
      const each = g.sellQuote(id, 1);
      const el = ui.itemSlot(id, n);
      const takes = each > 0 || (d.value === 0 && d.tradeable !== false);
      if (takes) el.insertAdjacentHTML('beforeend', `<span class="v">${qtyLabel(each)}</span>`);
      else el.classList.add('no');
      if (g.isJunk(id)) el.insertAdjacentHTML('beforeend', '<span class="junk">✗</span>');
      el.title = takes ? `${d.name} · shop pays ${fmt(each)} coins` : `${d.name} · ${d.tradeable === false ? "can't be sold" : "this shop doesn't buy it"}`;
      bindPress(el, () => ui.sellItem(id, ui.shopQty), (px, py) => {
        const i = g.player.inventory.findIndex((s) => s?.id === id);
        if (i >= 0) ui.openMenu(px, py, d.name, ui.inventoryOptions(i), ui.compareHtml(id));
      });
      grid.append(el);
    }
    if (!bag.length) grid.append(h('div', 'small empty', 'Your pack is empty.'));
  }
  b.append(grid);
  grid.scrollTop = scroll;

  // Footer: amount per tap + sell junk
  const foot = h('div', 'bfoot');
  const qtys = h('div', 'bqty', `<span class="small">${ui.shopTab === 'buy' ? 'Buy' : 'Sell'}</span>`);
  for (const q of [1, 5, 10, Infinity]) {
    const btn = h('button', ui.shopQty === q ? 'on' : '', q === Infinity ? 'All' : `${q}`);
    btn.addEventListener('click', () => { ui.shopQty = q; ui.renderShop(); });
    qtys.append(btn);
  }
  foot.append(qtys);
  const junk = g.junkQuote();
  const jb = h('button', 'bjunk', junk.items ? `Sell junk · <b>${fmt(junk.coins)}</b>` : 'Sell junk');
  jb.title = junk.items ? `Sell ${junk.items} junk item${junk.items === 1 ? '' : 's'} for ${fmt(junk.coins)} coins` : 'Long-press an item in your pack to mark it as junk';
  (jb as HTMLButtonElement).disabled = !junk.items;
  jb.addEventListener('click', () => ui.confirmSale(junk.coins, 'all your junk', () => g.sellJunk()));
  if (buysAny) foot.append(jb);
  b.append(foot);
}
