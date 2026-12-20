import { ITEMS, item } from '../../data/items';
import { FAMILY_NAMES, TYPE_NAMES, familyOfIcon, hitType, stylesOf } from '../../data/weapons';
import { usedIn } from '../../game/guide';
import { areaName, DEFAULT_AREA, itemArea, itemLevel, itemSkill, itemTier, levelBand, LEVEL_BANDS, QUEST_SOURCE } from '../../data/codex';
import { NPCS } from '../../data/npcs';
import { npcPictureUrl } from '../../render/npcPicture';
import { renderCodex, type CodexSpec } from './codex';
import type { CodexEntry } from './codexModel';
import { SKILL_NAMES, type Skill } from '../../game/skills';
import { iconUrl } from '../../render/icons';
import { escapeHtml, h } from '../dom';
import { BOOK_VIEW_KEY, BOOK_CATEGORIES, BOOK_CATEGORY_LABELS, BOOK_VIEWS, bookCategoryForItem } from './shared';
import type { UI } from '../ui';

const FAMILY_LABELS: Record<string, string> = {
  bird: 'Birds', vermin: 'Vermin', beast: 'Beasts', goblinkin: 'Goblin-kin', crawler: 'Crawlers', plant: 'Plants', outlaw: 'Outlaws',
};

const VIEW_LABELS: Record<(typeof BOOK_VIEWS)[number], string> = { bestiary: 'Bestiary', items: 'Items', bosses: 'Bosses' };

export function renderCompendium(ui: UI, root: HTMLElement) {
  ui.panelHead(root, 'Compendium', 'tab:compendium');
  const tabs = h('div', 'pills c3 book-tabs');
  for (const view of BOOK_VIEWS) {
    const button = h('button', ui.bookView === view ? 'on' : '', VIEW_LABELS[view]);
    button.addEventListener('click', () => {
      ui.bookView = view;
      ui.codexOpen = null;
      localStorage.setItem(BOOK_VIEW_KEY, view);
      ui.renderPanel();
    });
    tabs.append(button);
  }
  root.append(tabs);
  const spec = ui.bookView === 'bestiary' ? BESTIARY : ui.bookView === 'items' ? ITEM_CODEX : BOSS_CODEX;
  renderCodex(ui, root, spec);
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

const TIER_NAMES = (id: string) => (id === 'none' ? 'Not worn' : `Tier ${id.slice(1)}`);

/** The Items catalogue: every item, found ones in colour, with a page for each (and rumoured ones as teasers). */
const ITEM_CODEX: CodexSpec = {
  key: 'items',
  noun: 'items',
  facets: [
    { id: 'category', label: 'Category', all: 'All categories', names: BOOK_CATEGORY_LABELS, order: [...BOOK_CATEGORIES] },
    { id: 'tier', label: 'Tier', all: 'All tiers', names: Object.fromEntries(['none', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `t${n}`)].map((id) => [id, TIER_NAMES(id)])), order: ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 'none'] },
    { id: 'skill', label: 'Skill', all: 'All skills', names: { ...SKILL_NAMES, none: 'No skill' } },
  ],
  entries(ui) {
    const p = ui.game.player;
    return Object.values(ITEMS).filter((d) => !d.bundleOf).map((d, order): CodexEntry => {
      const seen = p.seenItems.includes(d.id), teased = !seen && p.toldItems.includes(d.id);
      return {
        id: d.id, name: d.name, img: iconUrl(d.icon), seen, teased, region: itemArea(d), level: itemLevel(d), order,
        facets: { category: bookCategoryForItem(d), tier: itemTier(d), skill: itemSkill(d) },
        foundAt: seen ? p.seenItems.indexOf(d.id) + 1 : 0,
        tip: seen ? d.name : teased ? 'Someone has mentioned this item' : 'An item you have not found yet',
      };
    });
  },
  detail: (ui, root, id) => renderBookItemPage(ui, root, id),
};

/** The Bosses codex: every boss (and a Quests entry for uniques that come from quests), each with the uniques it drops. */
const BOSS_CODEX: CodexSpec = {
  key: 'bosses',
  noun: 'bosses',
  facets: [{ id: 'kind', label: 'Kind', all: 'All kinds', names: { mini: 'Mini boss', main: 'Main boss', dungeon: 'Dungeon boss', raid: 'Raid boss', quest: 'Quest' }, order: ['mini', 'main', 'dungeon', 'raid', 'quest'] }],
  entries(ui) {
    const p = ui.game.player, met = Object.keys(p.bestiary);
    const list = Object.values(NPCS).filter((n) => n.boss).map((n, order): CodexEntry => {
      const seen = n.id in p.bestiary;
      return {
        id: n.id, name: n.name, img: npcPictureUrl(n), seen, region: n.region ?? '', level: n.combat?.level ?? 0, order,
        facets: { kind: n.boss!.kind }, foundAt: seen ? met.indexOf(n.id) + 1 : 0, badge: seen ? String(n.combat?.level ?? '') : undefined,
        tip: seen ? `${n.name} · ${n.boss!.kind} boss` : 'A boss you have not met yet',
      };
    });
    if (Object.values(ITEMS).some((d) => d.uniqueSource === QUEST_SOURCE)) {
      list.push({ id: QUEST_SOURCE, name: 'Quests', img: iconUrl('tab:quests'), seen: true, region: DEFAULT_AREA, level: 0, order: list.length, facets: { kind: 'quest' }, foundAt: 0, tip: 'Unique rewards from quests' });
    }
    return list;
  },
  detail(ui, root, id) {
    const npc = NPCS[id];
    const source = npc ? npc.name : id === QUEST_SOURCE ? QUEST_SOURCE : null;
    if (!source) { ui.codexOpen = null; return; }
    const entry = ui.game.player.bestiary[id];
    const page = h('article', 'book-item-page');
    page.append(h('div', 'book-item-page-head', npc
      ? `<img src="${npcPictureUrl(npc)}" alt=""><span><b>${escapeHtml(npc.name)}</b><small>Level ${npc.combat?.level ?? '?'} · ${escapeHtml(npc.boss!.kind)} boss · ${escapeHtml(areaName(npc.region ?? ''))}${entry ? ` · ${entry.kills} defeated` : ''}</small></span>`
      : `<img src="${iconUrl('tab:quests')}" alt=""><span><b>Quests</b><small>Unique rewards</small></span>`));
    if (npc) page.append(h('p', 'book-item-description', escapeHtml(npc.examine)));
    const uniques = Object.values(ITEMS).filter((d) => d.unique && !d.bundleOf && d.uniqueSource === source);
    const log = ui.game.player.collectionLog;
    page.append(h('h4', 'codex-sub', uniques.length ? `Uniques: ${uniques.filter((d) => (log[d.id] ?? 0) > 0).length} / ${uniques.length}` : 'No uniques'));
    const grid = h('div', 'book-item-grid');
    for (const d of uniques) {
      const got = (log[d.id] ?? 0) > 0, qty = log[d.id] ?? 0;
      const img = `<img src="${iconUrl(d.icon)}" alt=""${got ? '' : ' class="book-shadow"'}>`;
      const t = h(got ? 'button' : 'span', got ? 'book-item-tile' : 'book-item-tile book-item-unknown', `${img}${qty ? `<small class="book-item-qty">${qty}</small>` : ''}`);
      t.title = got ? `${d.name} (dropped ${qty})` : 'A unique not yet found';
      if (got) t.addEventListener('click', () => { ui.bookView = 'items'; ui.codexOpen = { key: 'items', id: d.id }; ui.renderPanel(); });
      grid.append(t);
    }
    page.append(grid);
    root.append(page);
  },
};

export function renderBookItemPage(ui: UI, root: HTMLElement, id: string) {
  const def = ITEMS[id];
  if (!def) {
    ui.codexOpen = null;
    return;
  }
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
  const uses = renderKnownUses(ui, id);
  if (uses) facts.push(uses);
  page.append(h('div', 'book-facts', facts.join('')));
  const worn = renderWornDetails(ui, id);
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
