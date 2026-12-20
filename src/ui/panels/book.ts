import { ITEMS, item, itemCategory, type ItemDef } from '../../data/items';
import { FAMILY_NAMES, TYPE_NAMES, familyOfIcon, hitType, stylesOf } from '../../data/weapons';
import { usedIn } from '../../game/guide';
import { areaName, levelBand, LEVEL_BANDS } from '../../data/codex';
import { NPCS } from '../../data/npcs';
import { npcPictureUrl } from '../../render/npcPicture';
import { renderCodex, type CodexSpec } from './codex';
import type { CodexEntry } from './codexModel';
import { SKILL_NAMES, type Skill } from '../../game/skills';
import { iconUrl } from '../../render/icons';
import { escapeHtml, h } from '../dom';
import { BOOK_VIEW_KEY, BOOK_CATEGORY_KEY, BOOK_CATEGORIES, BOOK_CATEGORY_LABELS, isBookCategory, bookCategoryForItem } from './shared';
import type { UI } from '../ui';

const FAMILY_LABELS: Record<string, string> = {
  bird: 'Birds', vermin: 'Vermin', beast: 'Beasts', goblinkin: 'Goblin-kin', crawler: 'Crawlers', plant: 'Plants', outlaw: 'Outlaws',
};

export function renderCompendium(ui: UI, root: HTMLElement) {
  ui.panelHead(root, 'Compendium', 'tab:compendium');
  const tabs = h('div', 'pills c3 book-tabs');
  for (const [view, label] of [['bestiary', 'Bestiary'], ['catalogue', 'Items'], ['collection', 'Uniques']] as const) {
    const button = h('button', ui.bookView === view ? 'on' : '', label);
    button.addEventListener('click', () => {
      ui.bookView = view;
      ui.bookItem = null;
      ui.codexOpen = null;
      localStorage.setItem(BOOK_VIEW_KEY, view);
      ui.renderPanel();
    });
    tabs.append(button);
  }
  root.append(tabs);
  if (ui.bookItem) ui.renderBookItemPage(root, ui.bookItem);
  else if (ui.bookView === 'bestiary') ui.renderBestiary(root);
  else if (ui.bookView === 'catalogue') ui.renderItemCatalogue(root);
  else ui.renderCollectionLog(root);
}

/** The Bestiary as a picture grid: every combat creature, met ones in colour, the rest as silhouettes. */
const BESTIARY: CodexSpec = {
  key: 'bestiary',
  noun: 'creatures',
  empty: 'Creatures are entered here as you meet them. Examine one or land a blow to begin.',
  facets: [
    { id: 'family', label: 'Family', all: 'All families', names: FAMILY_LABELS },
    { id: 'style', label: 'Attack', all: 'All attacks', names: TYPE_NAMES },
    { id: 'band', label: 'Level', all: 'All levels', names: Object.fromEntries(LEVEL_BANDS.map((x) => [x.id, x.name])), order: LEVEL_BANDS.map((x) => x.id) },
  ],
  entries(ui) {
    const met = Object.keys(ui.game.player.bestiary);
    return Object.values(NPCS).filter((n) => n.combat).map((n, order): CodexEntry => {
      const seen = n.id in ui.game.player.bestiary, c = n.combat!;
      return {
        id: n.id, name: n.name, img: npcPictureUrl(n), seen, region: n.region ?? '', level: c.level, order,
        facets: { family: n.family ?? '', style: c.type ?? 'blunt', band: levelBand(c.level) },
        foundAt: seen ? met.indexOf(n.id) + 1 : 0,
        badge: seen ? String(c.level) : undefined,
        tip: seen ? `${n.name} · level ${c.level}` : 'A creature you have not met yet',
      };
    });
  },
  detail(ui, root, id) {
    const npc = NPCS[id], entry = ui.game.player.bestiary[id];
    if (!npc?.combat || !entry) { ui.codexOpen = null; return; }
    const c = npc.combat;
    const page = h('article', 'book-item-page');
    page.append(h('div', 'book-item-page-head', `<img src="${npcPictureUrl(npc)}" alt=""><span><b>${escapeHtml(npc.name)}</b><small>Level ${c.level} · ${escapeHtml(FAMILY_LABELS[npc.family ?? ''] ?? '')} · ${escapeHtml(areaName(npc.region ?? ''))} · ${entry.kills} defeated</small></span>`));
    page.append(h('p', 'book-item-description', escapeHtml(npc.examine)));
    const facts = [
      `<span><b>Attack</b>${escapeHtml(TYPE_NAMES[c.type ?? 'blunt'])}</span>`,
      `<span><b>Clue</b>${escapeHtml(c.hint ?? npc.examine)}</span>`,
      entry.weakness ? `<span><b>Weak to</b>${escapeHtml(TYPE_NAMES[entry.weakness as keyof typeof TYPE_NAMES])}</span>` : '',
      entry.resist ? `<span><b>Resists</b>${escapeHtml(TYPE_NAMES[entry.resist as keyof typeof TYPE_NAMES])}</span>` : '',
      entry.tried.length ? `<span><b>Tried</b>${entry.tried.map((type) => escapeHtml(TYPE_NAMES[type])).join(', ')}</span>` : '',
      entry.drops.length ? `<span><b>Found on defeat</b>${entry.drops.map((drop) => escapeHtml(item(drop).name)).join(', ')}</span>` : '',
    ].filter(Boolean).join('');
    page.append(h('div', 'book-facts', facts));
    root.append(page);
  },
};

export function renderBestiary(ui: UI, root: HTMLElement) {
  renderCodex(ui, root, BESTIARY);
}

export function renderItemCatalogue(ui: UI, root: HTMLElement) {
  const filter = h('label', 'book-filter');
  filter.append(h('span', '', 'Category'));
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Item category');
  for (const category of BOOK_CATEGORIES) {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = BOOK_CATEGORY_LABELS[category];
    option.selected = ui.bookCategory === category;
    select.append(option);
  }
  select.addEventListener('change', () => {
    if (!isBookCategory(select.value)) return;
    ui.bookCategory = select.value;
    ui.bookItem = null;
    localStorage.setItem(BOOK_CATEGORY_KEY, ui.bookCategory);
    ui.renderPanel();
  });
  filter.append(select);
  root.append(filter);
  const defs = Object.values(ITEMS)
    .filter((def) => ui.bookCategory === 'all-gear' ? itemCategory(def) === 'gear' : bookCategoryForItem(def) === ui.bookCategory)
    .sort((a, b) => a.name.localeCompare(b.name));
  ui.renderBookItemGrid(root, defs);
}

export function renderBookItemGrid(ui: UI, root: HTMLElement, defs: ItemDef[], showCollectionCount = false) {
  const p = ui.game.player;
  const known = defs.filter((def) => p.seenItems.includes(def.id)).length;
  root.append(h('div', 'book-unseen', `${known} known · ${defs.length - known} undiscovered`));
  const grid = h('div', 'book-item-grid');
  for (const def of defs) {
    const seen = p.seenItems.includes(def.id);
    const told = p.toldItems.includes(def.id);
    const qty = showCollectionCount ? p.collectionLog[def.id] ?? 0 : 0;
    const image = `<img src="${iconUrl(def.icon)}" alt=""${seen ? '' : ' class="book-shadow"'}>`;
    if (seen || told) {
      const tile = h('button', 'book-item-tile', `${image}${qty ? `<small class="book-item-qty">${qty}</small>` : ''}`) as HTMLButtonElement;
      tile.type = 'button';
      tile.title = seen ? def.name : 'Someone has mentioned this item';
      tile.setAttribute('aria-label', tile.title);
      tile.addEventListener('click', () => {
        ui.bookItem = def.id;
        ui.bookItemReturn = ui.bookView;
        ui.renderPanel();
      });
      grid.append(tile);
    } else {
      grid.append(h('span', 'book-item-tile book-item-unknown', image));
    }
  }
  root.append(grid);
}

export function renderBookItemPage(ui: UI, root: HTMLElement, id: string) {
  const def = ITEMS[id];
  if (!def) {
    ui.bookItem = null;
    return;
  }
  const returnLabel = ui.bookItemReturn === 'collection' ? 'Back to uniques' : 'Back to items';
  const back = h('button', 'book-back', `‹ ${returnLabel}`);
  back.addEventListener('click', () => {
    ui.bookItem = null;
    ui.renderPanel();
  });
  root.append(back);

  const page = h('article', 'book-item-page');
  const seen = ui.game.player.seenItems.includes(id);
  const head = h('div', 'book-item-page-head',
    `<img src="${iconUrl(def.icon)}" alt=""${seen ? '' : ' class="book-shadow"'}><span><b>${seen ? escapeHtml(def.name) : 'Rumoured item'}</b><small>${seen ? (def.unique ? 'Unique' : escapeHtml(BOOK_CATEGORY_LABELS[bookCategoryForItem(def)])) : 'Not yet discovered'}</small></span>`);
  page.append(head);
  if (!seen) {
    page.append(h('p', 'book-item-description', 'Someone has mentioned this item. Find it to learn more.'));
    root.append(page);
    return;
  }

  page.append(h('p', 'book-item-description', escapeHtml(def.examine)));
  const facts = [
    `<span><b>Value</b>${def.value} coin${def.value === 1 ? '' : 's'}</span>`,
    ...(ui.game.player.itemSources[id]?.length ? [`<span><b>Found</b>${ui.game.player.itemSources[id].map((source) => escapeHtml(source)).join(', ')}</span>`] : []),
  ];
  const uses = ui.renderKnownUses(id);
  if (uses) facts.push(uses);
  page.append(h('div', 'book-facts', facts.join('')));
  const worn = ui.renderWornDetails(id);
  if (worn) page.append(h('div', '', worn));
  root.append(page);
}

export function renderKnownUses(ui: UI, id: string): string {
  const lines = usedIn(ui.game, id);
  return lines.length ? `<span><b>Used in</b>${lines.map((line) => escapeHtml(line)).join(', ')}</span>` : '';
}

export function renderWornDetails(_ui: UI, id: string): string {
  const def = ITEMS[id];
  const equip = def.equip;
  if (!equip) return '';
  const parts: string[] = [];
  if (equip.slot === 'weapon') {
    const family = familyOfIcon(def.icon);
    const styles = stylesOf(family);
    parts.push(`<span><b>Family</b>${escapeHtml(FAMILY_NAMES[family])}</span>`);
    if (styles) parts.push(`<span><b>Styles</b>${styles.map((style) => `${escapeHtml(style.name)} (${escapeHtml(TYPE_NAMES[hitType(family, style.style)])})`).join(', ')}</span>`);
    else parts.push('<span><b>Style</b>Ranged attacks</span>');
    if (equip.speed) parts.push(`<span><b>Speed</b>${equip.speed}</span>`);
    if (equip.range) parts.push(`<span><b>Reach</b>${equip.range}</span>`);
    if (equip.bane) parts.push(`<span><b>Favoured against</b>${escapeHtml(equip.bane)}</span>`);
    if (equip.kinship) parts.push(`<span><b>Repels</b>${escapeHtml(equip.kinship)} creatures</span>`);
  }
  const bonuses = Object.entries(equip.bonuses).filter(([, value]) => typeof value === 'number' && value !== 0)
    .map(([key, value]) => `${escapeHtml(key)} ${Number(value) > 0 ? '+' : ''}${value}`);
  if (bonuses.length) parts.push(`<span><b>Bonuses</b>${bonuses.join(', ')}</span>`);
  const defences = Object.entries(equip.bonuses.defT ?? {}).map(([type, value]) => `${escapeHtml(TYPE_NAMES[type as keyof typeof TYPE_NAMES] ?? type)} ${Number(value) > 0 ? '+' : ''}${value}`);
  if (defences.length) parts.push(`<span><b>Type defence</b>${defences.join(', ')}</span>`);
  const reqs = Object.entries(equip.reqs ?? {}).map(([skill, level]) => `${SKILL_NAMES[skill as Skill]} ${level}`);
  if (reqs.length) parts.push(`<span><b>Requires</b>${reqs.map(escapeHtml).join(', ')}</span>`);
  return parts.length ? `<section class="book-worn"><h4>Equipment</h4><div class="book-facts">${parts.join('')}</div></section>` : '';
}

export function renderCollectionLog(ui: UI, root: HTMLElement) {
  const uniques = Object.values(ITEMS)
    .filter((d) => d.unique && !d.bundleOf)
    .sort((a, b) => (a.uniqueSource ?? '').localeCompare(b.uniqueSource ?? '') || a.name.localeCompare(b.name));
  const found = uniques.filter((d) => (ui.game.player.collectionLog[d.id] ?? 0) > 0).length;
  root.append(h('div', 'qprog', `<i style="width:${Math.round((found / Math.max(1, uniques.length)) * 100)}%"></i><span>${found} / ${uniques.length} unique items collected</span>`));
  const groups = new Map<string, ItemDef[]>();
  for (const def of uniques) {
    if (!def.uniqueSource) throw new Error(`Unique item ${def.id} has no source`);
    const group = groups.get(def.uniqueSource) ?? [];
    group.push(def);
    groups.set(def.uniqueSource, group);
  }
  for (const [source, drops] of groups) {
    const section = h('section', 'book-boss-group');
    section.append(h('h3', 'book-boss-heading', escapeHtml(source)));
    ui.renderBookItemGrid(section, drops, true);
    root.append(section);
  }
}
