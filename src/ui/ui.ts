import { ITEM_CATEGORIES, ITEMS, bundleId, item, itemCategory, type EquipSlot, type ItemCategory, type ItemDef } from '../data/items';
import { BLESSING, BLESSINGS, SPELL, SPELLS } from '../data/magic';
import { LORE, LORE_SET, LORE_SETS } from '../data/lore';
import { QUESTS } from '../data/quests';
import { CHAPTERS, LADDER, TREE, TREES } from '../data/trees';
import { runCommand } from '../game/debug';
import { SELL_CONFIRM_COINS, type Game } from '../game/game';
import { changeSign, compareGear } from '../game/gear';
import { DAMAGE_TYPES, defenceFor } from '../game/combat';
import { FAMILY_NAMES, FAMILY_NOTE, TYPE_NAMES, familyOfIcon, hitType, stylesOf } from '../data/weapons';
import { guideEntries, usedIn } from '../game/guide';
import { COOKING } from '../data/objects';
import { count } from '../game/inventory';
import { shopBuys } from '../game/shop';
import { chapterNeeds, questNeeds, questPlaceLine, tierName, tierNeeds, tierState, type TierState } from '../game/trees';
import { SHOPS } from '../data/shops';
import { NPCS } from '../data/npcs';
import { SKILLS, SKILL_HOWTO, SKILL_LAYOUT, SKILL_NAMES, xpForLevel, type Skill } from '../game/skills';
import { portraitUrl } from '../render/characters';
import { iconUrl } from '../render/icons';
import { playerGear, type Renderer } from '../render/renderer';
import { Controls } from './controls';
import { bindPress, escapeHtml, fmt, h, isDragging, qtyLabel, stripTags } from './dom';
import { joystickEnabled, saveJoystick } from './options';
import type { Sound } from '../audio/sound';

/** Panel tabs. Settings has no tab-bar button: the cog by the minimap opens it. */
export const TABS = ['skills', 'quests', 'compendium', 'inv', 'equip', 'magic', 'devotion', 'settings'] as const;
export type Tab = (typeof TABS)[number];

export interface MenuOption { label: string; run: () => void }

export interface UICallbacks {
  sound: Sound;
  save: () => void;
  exportSave: () => void;
  importSave: (file: File) => void;
  menu: () => void;
}

const TYPE_CPS = 55; // dialogue typewriter speed (characters per second)
const TRACKER_KEY = 'hollowmere.tracker.folded';
const BANK_VIEW_KEY = 'hollowmere.bankview';
/** The bank's Bundle switch: withdraw items that don't stack as one bundle. */
const BANK_BUNDLE_KEY = 'hollowmere.bank.bundle';
const HIDE_DONE_KEY = 'hollowmere.quests.hidedone';
const QUEST_VIEW_KEY = 'hollowmere.quests.view';
const BOOK_VIEW_KEY = 'hollowmere.book.view';
const BOOK_CATEGORY_KEY = 'hollowmere.book.category';
const QUEST_VIEWS = ['list', 'trees', 'lore'] as const;
type QuestView = (typeof QUEST_VIEWS)[number];
const BOOK_VIEWS = ['bestiary', 'catalogue', 'collection'] as const;
type BookView = (typeof BOOK_VIEWS)[number];
const BOOK_CATEGORIES = ['all-gear', 'melee-weapons', 'ranged-weapons', 'magic-weapons', 'armour', 'ammo', 'food', 'materials', 'tools', 'misc'] as const;
type BookCategory = (typeof BOOK_CATEGORIES)[number];
const BOOK_CATEGORY_LABELS: Record<BookCategory, string> = {
  'all-gear': 'All gear',
  'melee-weapons': 'Melee weapons',
  'ranged-weapons': 'Ranged weapons',
  'magic-weapons': 'Magic weapons',
  armour: 'Armour',
  ammo: 'Ammunition',
  food: 'Food',
  materials: 'Materials',
  tools: 'Tools',
  misc: 'Other',
};
const BANK_SORTS = ['custom', 'value', 'qty', 'name', 'type'] as const;
type BankSort = (typeof BANK_SORTS)[number];

function isBookCategory(category: string | null): category is BookCategory {
  return BOOK_CATEGORIES.some((value) => value === category);
}

function bookCategoryForItem(def: ItemDef): BookCategory {
  if (def.bundleOf) {
    const original = ITEMS[def.bundleOf];
    if (!original) throw new Error(`Bundle item ${def.id} refers to missing item ${def.bundleOf}`);
    return bookCategoryForItem(original);
  }
  const category = itemCategory(def);
  if (category !== 'gear') return category;
  const equip = def.equip;
  if (!equip) throw new Error(`Gear item ${def.id} has no equipment definition`);
  if (equip.slot !== 'weapon') return 'armour';
  const family = familyOfIcon(def.icon);
  if (family === 'bow' || family === 'sling' || (equip.bonuses.rng ?? 0) > 0) return 'ranged-weapons';
  if (family === 'staff' || family === 'wand' || (equip.bonuses.mag ?? 0) > 0) return 'magic-weapons';
  return 'melee-weapons';
}

const STARS: Record<string, number> = { Novice: 1, Adept: 2, Veteran: 3, Master: 4, Legend: 5, Grandmaster: 5 };
const stars = (d: string) => '★'.repeat(STARS[d] ?? 1) + '☆'.repeat(5 - (STARS[d] ?? 1));

export class UI {
  tab: Tab = 'inv';
  panelOpen: boolean;
  /** Inventory slot selected with "Use". */
  selectedSlot: number | null = null;
  journalQuest: string | null = null;
  skillInfo: Skill | null = null;
  withdrawQty = 1;
  private withdrawBundle = localStorage.getItem(BANK_BUNDLE_KEY) === '1';
  /** How many a tap buys or sells in the shop screen. */
  shopQty = 1;
  private shopTab: 'buy' | 'sell' = 'buy';
  readonly controls: Controls;

  private hover = h('div');
  private cogBtn: HTMLElement | null = null;
  /** Black overlay for moving between maps: fades out while a trip is pending, back in on arrival. */
  private fade = h('div');
  private wmTitle = h('div', 'title');
  private seenMapSeq = -1;
  private orbHp = h('div', 'orb hp');
  private orbDev = h('div', 'orb dev');
  private orbRun = h('div', 'orb run');
  private minimap = document.createElement('canvas');
  private worldMap = document.createElement('div');
  private chat = h('div');
  private xpdrops = h('div');
  private tabbar = h('div', 'box');
  private panel = h('div', 'box');
  private dialogue = h('div', 'box hidden');
  private journal = h('div', 'box modal hidden');
  private guide = h('div', 'box modal hidden');
  private bank = h('div', 'box modal hidden');
  private shop = h('div', 'box modal hidden');
  private menuEl = h('div', 'box hidden');
  private useHint = h('div', 'box');
  private consoleEl = h('div', 'box hidden');
  private tracker = h('div', 'hidden');
  private xpBar = h('div', 'box');
  private xpBarSkill: Skill | null = null;
  private xpBarLevel = 0;
  private xpBarShownAt = 0;
  private xpBarHide = 0;
  private xpBarUp = -1e9;
  private trackerKey = '';
  private trackerFolded = localStorage.getItem(TRACKER_KEY) === '1';
  private hideDoneQuests = localStorage.getItem(HIDE_DONE_KEY) === '1';
  private questView: QuestView = (QUEST_VIEWS as readonly string[]).includes(localStorage.getItem(QUEST_VIEW_KEY) ?? '') ? localStorage.getItem(QUEST_VIEW_KEY) as QuestView : 'list';
  private bookView: BookView = (BOOK_VIEWS as readonly string[]).includes(localStorage.getItem(BOOK_VIEW_KEY) ?? '') ? localStorage.getItem(BOOK_VIEW_KEY) as BookView : 'bestiary';
  private bookCategory: BookCategory = (() => {
    const saved = localStorage.getItem(BOOK_CATEGORY_KEY);
    return isBookCategory(saved) ? saved : saved === 'gear' ? 'all-gear' : 'melee-weapons';
  })();
  private bookItem: string | null = null;
  private bookItemReturn: BookView = 'catalogue';

  private seenVersion = -1;
  private seenMsgSeq = -1;
  private seenDialogue = '';
  private seenBank = false;
  private seenShop: string | null = null;
  private orbCache = '';
  // Typewriter state
  private typeFull = '';
  private typeShown = 0;
  private typeEl: HTMLElement | null = null;
  private lastFrame = performance.now();
  /** A boss fight is on: its health bar takes the top of the screen, so the XP bar moves below it. */
  private bossOn = false;

  constructor(private root: HTMLElement, private game: Game, private renderer: Renderer, private cb: UICallbacks) {
    this.panelOpen = window.innerHeight > 560;
    this.controls = new Controls(game, root);
    this.build();
    this.setJoystick(joystickEnabled());
  }

  get compact() { return window.innerHeight <= 560; }
  get joystickOn() { return this.root.classList.contains('touch'); }

  setJoystick(on: boolean) {
    this.root.classList.toggle('touch', on);
    saveJoystick(on);
    this.seenMsgSeq = -1; // the chat shows fewer lines in joystick mode: redraw it
  }

  // ───────────────────────────── layout ─────────────────────────────

  private build() {
    const r = this.root;
    this.hover.id = 'hover';
    const hud = h('div'); hud.id = 'hud';
    const orbs = h('div'); orbs.id = 'orbs';
    orbs.append(this.orbHp, this.orbDev, this.orbRun);
    this.minimap.id = 'minimap';
    this.minimap.width = this.minimap.height = 480; // 2× the desktop size, so it stays sharp
    const mmWrap = h('div'); mmWrap.id = 'mmwrap';
    const mapBtn = h('button', '', '⤢') as HTMLButtonElement;
    mapBtn.id = 'mapbtn';
    mapBtn.title = 'World map (M)';
    mapBtn.addEventListener('click', (e) => { e.stopPropagation(); this.toggleWorldMap(true); });
    const cogBtn = h('button', '', `<img src="${iconUrl('tab:settings')}" alt="Settings">`) as HTMLButtonElement;
    cogBtn.id = 'cogbtn';
    cogBtn.title = 'Settings';
    cogBtn.addEventListener('click', (e) => { e.stopPropagation(); this.selectTab('settings'); });
    this.cogBtn = cogBtn;
    mmWrap.append(this.minimap, mapBtn, cogBtn);
    hud.append(orbs, mmWrap);
    // Full-screen world map
    this.worldMap.id = 'worldmap';
    this.worldMap.classList.add('hidden');
    const wmCanvas = h('canvas') as HTMLCanvasElement;
    const wmClose = h('button', 'close', '✕') as HTMLButtonElement;
    wmClose.title = 'Close map';
    wmClose.addEventListener('click', () => this.toggleWorldMap(false));
    const zoomBtns = h('div', 'zoom');
    const zoomBy = (f: number) => {
      const r = wmCanvas.getBoundingClientRect();
      this.renderer.worldMapZoom(wmCanvas, f, r.left + r.width / 2, r.top + r.height / 2);
    };
    for (const [label, f, title] of [['+', 1.5, 'Zoom in'], ['−', 1 / 1.5, 'Zoom out']] as const) {
      const b = h('button', '', label) as HTMLButtonElement;
      b.title = title;
      b.addEventListener('click', () => zoomBy(f));
      zoomBtns.append(b);
    }
    this.worldMap.append(wmCanvas, this.wmTitle, zoomBtns, wmClose);
    this.fade.id = 'fade';
    this.bindWorldMapGestures(wmCanvas);
    this.chat.id = 'chat';
    this.xpdrops.id = 'xpdrops';
    this.tabbar.id = 'tabbar';
    this.panel.id = 'panel';
    this.dialogue.id = 'dialogue';
    this.journal.id = 'journal';
    this.guide.id = 'guide';
    this.bank.id = 'bank';
    this.shop.id = 'shop';
    this.menuEl.id = 'ctxmenu';
    this.useHint.id = 'usehint';
    this.consoleEl.id = 'console';
    this.tracker.id = 'tracker';
    this.xpBar.id = 'xpbar';
    const rotate = h('div', '', '<div>Rotate your device to landscape to play Hollowmere.</div>');
    rotate.id = 'rotate';
    r.append(this.hover, hud, this.tracker, this.chat, this.xpBar, this.xpdrops, this.panel, this.tabbar, this.dialogue, this.journal, this.guide, this.bank, this.shop, this.useHint, this.consoleEl, this.menuEl, this.worldMap, this.fade, rotate);

    const tabs: [Tab, string, string][] = [
      ['skills', 'tab:skills', 'Skills'], ['quests', 'tab:quests', 'Quests'],
      ['compendium', 'tab:compendium', 'Compendium'],
      ['inv', 'tab:bag', 'Inventory'], ['equip', 'sword:steel', 'Combat and equipment'], ['magic', 'skill:magic', 'Magic'],
      ['devotion', 'skill:devotion', 'Devotion'],
    ];
    for (const [id, icon, title] of tabs) {
      const b = h('button') as HTMLButtonElement;
      b.title = title;
      b.dataset.tab = id;
      b.innerHTML = `<img src="${iconUrl(icon)}" alt="${title}">`;
      b.addEventListener('click', () => this.selectTab(id));
      this.tabbar.append(b);
    }

    this.orbRun.addEventListener('click', () => { this.game.player.running = !this.game.player.running; this.orbCache = ''; });
    this.orbHp.addEventListener('click', () => this.game.message(`Hitpoints: ${this.game.player.hp}/${this.game.player.maxHp}`));
    // Devotion orb: tap opens the Devotion tab, long-press switches favourite blessings on or off.
    bindPress(this.orbDev, () => this.selectTab('devotion', true), () => this.game.quickBless());
    this.orbDev.title = 'Devotion (long-press: favourite blessings)';
    bindPress(this.minimap, (e) => {
      const t = this.renderer.minimapToTile(this.minimap, e.clientX, e.clientY);
      this.game.walkTo(t.x, t.y);
    });
    this.chat.addEventListener('click', () => { this.chat.classList.toggle('expanded'); this.seenMsgSeq = -1; });

    bindPress(this.dialogue, () => {
      if (this.typeShown < this.typeFull.length) { this.typeShown = this.typeFull.length; return; } // finish typing first
      if (!this.game.dialogueOptions().length) this.game.advanceDialogue();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!this.menuEl.classList.contains('hidden') && !this.menuEl.contains(e.target as Node)) this.closeMenu();
    }, true);

    // Debug console
    const input = h('input') as HTMLInputElement;
    input.placeholder = 'type "help" and press Enter';
    const out = h('div', 'out');
    this.consoleEl.append(input, out);
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && input.value.trim()) {
        out.textContent = `> ${input.value}\n${runCommand(this.game, input.value)}\n${out.textContent}`;
        input.value = '';
      } else if (e.key === 'Escape' || e.key === '`') {
        this.toggleConsole();
      }
    });

    window.addEventListener('keydown', (e) => this.onKey(e));
    this.updateTabButtons();
  }

  private onKey(e: KeyboardEvent) {
    if (e.key === '`') { e.preventDefault(); this.toggleConsole(); return; }
    const keyTabs: Record<string, Tab> = { F1: 'skills', F2: 'quests', F3: 'inv', F4: 'equip', F5: 'magic', F6: 'devotion' };
    if (keyTabs[e.key]) { e.preventDefault(); this.selectTab(keyTabs[e.key], true); return; }
    if (e.key === 'm' || e.key === 'M') { this.toggleWorldMap(); return; }
    if (e.key === 'Escape' && this.worldMapOpen) { this.toggleWorldMap(false); return; }
    if (this.game.dialogue) {
      const opts = this.game.dialogueOptions();
      if (e.key === ' ') {
        e.preventDefault();
        if (this.typeShown < this.typeFull.length) this.typeShown = this.typeFull.length;
        else if (!opts.length) this.game.advanceDialogue();
      }
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= opts.length) this.game.advanceDialogue(n - 1);
    }
    if (e.key === 'Escape') {
      this.closeMenu(); this.clearSelection(); this.closeJournal(); this.closeGuide();
      this.game.bankOpen = false; this.game.shopOpen = null; this.game.endDialogue();
    }
  }

  get worldMapOpen() { return !this.worldMap.classList.contains('hidden'); }

  toggleWorldMap(open = !this.worldMapOpen) {
    if (open && !this.worldMapOpen) this.renderer.worldMapReset();
    this.worldMap.classList.toggle('hidden', !open);
    if (open) this.closeMenu();
  }

  /**
   * World map gestures: drag to pan, pinch or wheel to zoom, and a tap (a press that didn't move)
   * walks to the spot and closes the map.
   */
  private bindWorldMapGestures(cv: HTMLCanvasElement) {
    const pts = new Map<number, { x: number; y: number }>();
    let moved = false, startX = 0, startY = 0, pinch = 0;
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { moved = false; startX = e.clientX; startY = e.clientY; }
      if (pts.size === 2) { moved = true; pinch = spread(); }
    });
    cv.addEventListener('pointermove', (e) => {
      const last = pts.get(e.pointerId);
      if (!last) return;
      const now = { x: e.clientX, y: e.clientY };
      pts.set(e.pointerId, now);
      if (pts.size === 1) {
        if (!moved && Math.hypot(now.x - startX, now.y - startY) > 8) moved = true;
        if (moved) this.renderer.worldMapPan(now.x - last.x, now.y - last.y);
      } else if (pts.size === 2) {
        const d = spread();
        const [a, b] = [...pts.values()];
        if (pinch > 0 && d > 0) this.renderer.worldMapZoom(cv, d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
        pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size === 1) { const [p] = [...pts.values()]; startX = p.x; startY = p.y; }
      if (pts.size || moved || e.type === 'pointercancel') return;
      const t = this.renderer.worldMapToTile(cv, e.clientX, e.clientY);
      if (t.x >= 0 && t.y >= 0 && t.x < this.game.world.width && t.y < this.game.world.height) this.game.walkTo(t.x, t.y);
      this.toggleWorldMap(false);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.renderer.worldMapZoom(cv, Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    }, { passive: false });
  }

  toggleConsole() {
    this.consoleEl.classList.toggle('hidden');
    if (!this.consoleEl.classList.contains('hidden')) (this.consoleEl.querySelector('input') as HTMLInputElement).focus();
  }

  selectTab(t: Tab, forceOpen = false) {
    if (this.tab === t && this.panelOpen && !forceOpen) this.panelOpen = false;
    else { this.tab = t; this.panelOpen = true; }
    if (t !== 'quests') this.closeJournal();
    if (t !== 'skills') this.closeGuide();
    this.updateTabButtons();
    this.renderPanel();
  }

  private updateTabButtons() {
    for (const b of this.tabbar.querySelectorAll('button')) b.classList.toggle('on', this.panelOpen && b.dataset.tab === this.tab);
    this.cogBtn?.classList.toggle('on', this.panelOpen && this.tab === 'settings');
    this.panel.classList.toggle('closed', !this.panelOpen);
    // The layout class lets the dialogue, bank, journal and chat size themselves around the open panel.
    this.root.classList.toggle('panel-open', this.panelOpen);
  }

  // ───────────────────────────── context menu ─────────────────────────────

  openMenu(x: number, y: number, title: string, options: MenuOption[], info = '') {
    const m = this.menuEl;
    m.innerHTML = '';
    m.append(h('div', 't', title));
    if (info) m.append(h('div', 'info', info));
    for (const o of options) {
      const d = h('div', 'o', o.label);
      d.addEventListener('click', () => { this.closeMenu(); o.run(); });
      m.append(d);
    }
    this.placeMenu(x, y);
  }

  private placeMenu(x: number, y: number) {
    const m = this.menuEl;
    m.classList.remove('hidden');
    const r = m.getBoundingClientRect();
    m.style.left = `${Math.max(4, Math.min(window.innerWidth - r.width - 4, x - r.width / 2))}px`;
    m.style.top = `${Math.max(4, Math.min(window.innerHeight - r.height - 4, y - 10))}px`;
  }

  /** The XP lamp's skill picker: every skill with its level and the XP the lamp would give. */
  private openLampPicker(i: number) {
    const g = this.game;
    const s = g.player.inventory[i];
    if (!s) return;
    const m = this.menuEl;
    m.innerHTML = '';
    m.append(h('div', 't', `${item(s.id).name}: choose a skill`));
    const grid = h('div', 'skpick');
    for (const sk of SKILLS) {
      const b = h('button', '', `<img src="${iconUrl(`skill:${sk}`)}" alt=""><b>${g.player.levels[sk]}</b><small>+${fmt(g.lampXp(s.id, sk))}</small>`);
      b.title = `${SKILL_NAMES[sk]}: +${fmt(g.lampXp(s.id, sk))} XP`;
      b.addEventListener('click', () => { this.closeMenu(); g.rubLamp(i, sk); });
      grid.append(b);
    }
    m.append(grid);
    this.placeMenu(window.innerWidth / 2, window.innerHeight * 0.18);
  }

  closeMenu() { this.menuEl.classList.add('hidden'); }

  setHover(text: string) {
    if (this.hover.innerHTML !== text) this.hover.innerHTML = text;
  }

  clearSelection() {
    if (this.selectedSlot === null) return;
    this.selectedSlot = null;
    this.useHint.style.display = 'none';
    this.renderPanel();
  }

  private selectSlot(i: number) {
    const s = this.game.player.inventory[i];
    if (!s) return;
    this.selectedSlot = i;
    this.useHint.innerHTML = `Use <b>${item(s.id).name}</b> with... <small>(tap an object or a shopkeeper)</small>`;
    this.useHint.style.display = 'block';
    this.renderPanel();
  }

  // ───────────────────────────── per-frame update ─────────────────────────────

  update(now: number, t: number) {
    const g = this.game;
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.renderer.drawMinimap(this.minimap, t);
    if (this.worldMapOpen) this.renderer.drawWorldMap(this.worldMap.querySelector('canvas')!, now);
    // On phones, keep the player centred in the part of the screen the panel doesn't cover.
    this.renderer.insetRight = this.compact
      ? window.innerWidth - (this.panelOpen ? this.panel : this.tabbar).getBoundingClientRect().left
      : 0;
    this.updateOrbs();
    const boss = g.npcs.some((m) => m.boss && !m.dead && !m.summoned);
    if (boss !== this.bossOn) { this.bossOn = boss; this.root.classList.toggle('bossfight', boss); }
    if (this.joystickOn) this.controls.update();
    if (g.uiVersion !== this.seenVersion && !isDragging()) {
      this.seenVersion = g.uiVersion;
      this.renderPanel();
      if (g.bankOpen) this.renderBank();
      if (g.shopOpen) this.renderShop();
      if (this.journalQuest) this.renderJournal();
      if (this.skillInfo) this.renderGuide();
    }
    if (g.choice) this.showChoice();
    this.fade.classList.toggle('on', !!g.travel);
    if (g.mapSeq !== this.seenMapSeq) {
      this.seenMapSeq = g.mapSeq;
      this.wmTitle.textContent = g.map.name;
    }
    if (g.messageSeq !== this.seenMsgSeq) this.renderChat();
    const dKey = g.dialogue ? `${g.dialogue.npc.uid}:${g.dialogue.nodeId}` : '';
    if (dKey !== this.seenDialogue) { this.seenDialogue = dKey; this.renderDialogue(); }
    this.tickTypewriter(dt);
    if (g.bankOpen !== this.seenBank) {
      this.seenBank = g.bankOpen;
      this.bank.classList.toggle('hidden', !g.bankOpen);
      if (g.bankOpen) { this.closeJournal(); this.closeGuide(); this.renderBank(); if (!this.panelOpen || this.tab !== 'inv') this.selectTab('inv', true); }
      this.renderPanel();
    }
    if (g.shopOpen !== this.seenShop) {
      this.seenShop = g.shopOpen;
      this.shop.classList.toggle('hidden', !g.shopOpen);
      if (g.shopOpen) { this.closeJournal(); this.closeGuide(); this.renderShop(); if (!this.panelOpen || this.tab !== 'inv') this.selectTab('inv', true); }
      this.renderPanel();
    }
    this.renderTracker();
    for (const d of g.xpDrops.splice(0)) this.spawnXpDrop(d);
  }

  private updateOrbs() {
    const p = this.game.player;
    const key = `${p.hp}/${p.maxHp}|${p.devPoints}/${p.levels.devotion}|${p.blessings.length}|${Math.floor(p.runEnergy)}|${p.running}`;
    if (key === this.orbCache) return;
    this.orbCache = key;
    const orb = (el: HTMLElement, icon: string, val: string, frac: number) => {
      el.innerHTML = `<div class="fill" style="width:${Math.round(frac * 100)}%"></div><img src="${iconUrl(icon)}" alt=""><span>${val}</span>`;
    };
    orb(this.orbHp, 'skill:vitality', String(p.hp), p.hp / p.maxHp);
    orb(this.orbDev, 'skill:devotion', String(p.devPoints), p.devPoints / Math.max(1, p.levels.devotion));
    this.orbDev.classList.toggle('on', p.blessings.length > 0);
    orb(this.orbRun, 'skill:agility', String(Math.floor(p.runEnergy)), p.runEnergy / 100);
    this.orbRun.classList.toggle('on', p.running);
  }

  /** "What would you like to make?" menu for an anvil, furnace or item-on-item recipe. */
  private showChoice() {
    const g = this.game;
    const c = g.choice!;
    g.choice = null;
    const p = g.player;
    if (c.cook) {
      // which raw food to cook at a range: icon, how many you have, and the level when it's too high
      const obj = c.obj;
      const cooks: MenuOption[] = c.cook.map((raw) => {
        const cd = COOKING.find((x) => x.raw === raw)!;
        const ok = p.levels.cooking >= cd.level;
        const icon = `<img class="mi" src="${iconUrl(item(raw).icon)}" alt="">`;
        const tag = ok ? `<span class="ok">×${count(p.inventory, raw)}</span>` : `<span class="lock">Lv ${cd.level}</span>`;
        return { label: `${icon}<span class="${ok ? '' : 'dim'}">${item(raw).name}</span> ${tag}`, run: () => { if (obj) g.cook(obj, raw); } };
      });
      const r = this.root.getBoundingClientRect();
      this.openMenu(r.width / 2, r.height * 0.3, c.title, cooks);
      return;
    }
    const opts: MenuOption[] = c.recipes.map((r) => {
      const n = g.canMake(r);
      const lvlOk = p.levels[r.skill] >= r.level;
      const need = Object.entries(r.inputs).map(([id, q]) => `${q}× ${item(id).name}`).join(', ');
      const icon = `<img class="mi" src="${iconUrl(item(r.output).icon)}" alt="">`;
      const tag = !lvlOk ? `<span class="lock">Lv ${r.level}</span>` : n ? `<span class="ok">×${n}</span>` : `<span class="lock">${need}</span>`;
      return { label: `${icon}<span class="${lvlOk && n ? '' : 'dim'}">${r.label}</span> ${tag}`, run: () => g.startMake(r.id, c.obj) };
    });
    const r = this.root.getBoundingClientRect();
    this.openMenu(r.width / 2, r.height * 0.3, c.title, opts);
  }

  private spawnXpDrop(d: { skill: Skill; amount: number }) {
    const el = h('div', 'xpdrop', `<img src="${iconUrl(`skill:${d.skill}`)}" alt="">+${fmt(d.amount)}`);
    el.style.left = `${((this.xpdrops.childElementCount % 3) - 1) * 46}px`;
    this.xpdrops.append(el);
    setTimeout(() => el.remove(), 1600);
    this.showXpBar(d.skill);
  }

  /**
   * The XP bar (top centre): the skill you just trained, its level, and how far it is to the next.
   * Combat also gives Vitality xp on the same hit; the bar sticks with the main skill.
   */
  private showXpBar(skill: Skill) {
    const now = performance.now();
    if (skill === 'vitality' && this.xpBarSkill && this.xpBarSkill !== 'vitality' && now - this.xpBarShownAt < 250) return;
    const p = this.game.player;
    const lvl = p.levels[skill];
    const cur = xpForLevel(lvl), nxt = xpForLevel(lvl + 1);
    const frac = lvl >= 99 ? 1 : Math.max(0, Math.min(1, (p.xp[skill] - cur) / (nxt - cur)));
    const levelled = skill === this.xpBarSkill && lvl > this.xpBarLevel;
    const switched = skill !== this.xpBarSkill;
    this.xpBarSkill = skill;
    this.xpBarLevel = lvl;
    this.xpBarShownAt = now;
    if (levelled) this.xpBarUp = now;
    const up = now - this.xpBarUp < 2500;
    const left = up ? 'Level up!' : lvl >= 99 ? 'Max level' : `${fmt(nxt - p.xp[skill])} xp to Lv ${lvl + 1}`;
    const b = this.xpBar;
    if (switched || !b.querySelector('.xf')) {
      b.innerHTML = `<img src="${iconUrl(`skill:${skill}`)}" alt=""><div class="xb"><div class="xt"><b></b><span></span></div><div class="xr"><i class="xf"></i></div></div>`;
      b.querySelector<HTMLElement>('.xf')!.style.transition = 'none';
    }
    b.querySelector('.xt b')!.innerHTML = `${SKILL_NAMES[skill]} <small>Lv ${lvl}${up ? ' ✦' : ''}</small>`;
    b.querySelector('.xt span')!.textContent = left;
    const fill = b.querySelector<HTMLElement>('.xf')!;
    fill.style.width = `${Math.round(frac * 1000) / 10}%`;
    requestAnimationFrame(() => { fill.style.transition = ''; });
    b.classList.toggle('up', up);
    b.classList.add('show');
    clearTimeout(this.xpBarHide);
    this.xpBarHide = window.setTimeout(() => b.classList.remove('show', 'up'), up ? 5000 : 3500);
  }

  private renderChat() {
    const msgs = this.game.messages;
    this.seenMsgSeq = this.game.messageSeq;
    // Collapsed, show only what fits: 2 lines in the joystick strip, 3 on a phone, 7 on desktop.
    const n = this.chat.classList.contains('expanded') ? 60 : this.joystickOn ? 2 : this.compact ? 3 : 7;
    this.chat.innerHTML = msgs.slice(-n).map((m) => `<div class="m ${m.kind}">${m.text}</div>`).join('');
    this.chat.scrollTop = this.chat.scrollHeight;
  }

  // ───────────────────────────── panel ─────────────────────────────

  /** The same header on every tab: icon, title and a small info pill on the right. */
  private panelHead(root: HTMLElement, title: string, icon: string, meta = '') {
    root.append(h('header', 'phead', `<img src="${iconUrl(icon)}" alt=""><span class="pt">${title}</span>${meta ? `<span class="pm">${meta}</span>` : ''}`));
  }

  renderPanel() {
    if (!this.panelOpen) return;
    const p = this.panel;
    p.innerHTML = '';
    switch (this.tab) {
      case 'inv': this.renderInventory(p); break;
      case 'equip': this.renderEquipment(p); break;
      case 'skills': this.renderSkills(p); break;
      case 'quests': this.renderQuests(p); break;
      case 'compendium': this.renderCompendium(p); break;
      case 'magic': this.renderMagic(p); break;
      case 'devotion': this.renderDevotion(p); break;
      case 'settings': this.renderSettings(p); break;
    }
  }

  // ─── comparing gear ───

  /** Short stat names for the comparison chips. */
  private static readonly SHORT: Record<string, string> = { atk: 'Atk', str: 'Str', def: 'Def', rng: 'Rng', rngStr: 'Arw', mag: 'Mag', speed: 'Spd', range: 'Reach', def_point: 'vs Point', def_edge: 'vs Edge', def_blunt: 'vs Blunt', def_ranged: 'vs Rng', def_magic: 'vs Mag' };

  private gearChanges(id: string) {
    const p = this.game.player;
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
  private compareHtml(id: string): string {
    const r = this.gearChanges(id);
    if (!r) return '';
    if (r.worn) return '<div class="vs">You are wearing one</div>';
    const chips = r.c.changes.filter((s) => s.to !== s.from).map((s) =>
      `<span class="${['down', 'same', 'up'][changeSign(s) + 1]}" title="${s.label}: ${s.from} → ${s.to}">${UI.SHORT[s.key]} ${r.delta(s)}</span>`);
    const miss = r.c.missing.map((m) => `<span class="down">Needs ${SKILL_NAMES[m.skill]} ${m.level}</span>`);
    return `<div class="vs">vs ${r.vs}</div><div class="chips">${[...chips, ...miss].join('') || '<span class="same">No change</span>'}</div>`;
  }

  /** "Used in" for the long-press menu: what an item is made into, at most four lines. */
  private usedInHtml(id: string): string {
    const uses = usedIn(this.game, id);
    if (!uses.length) return '';
    const more = uses.length > 4 ? ` and ${uses.length - 4} more` : '';
    return `<div class="vs">Used in: ${uses.slice(0, 4).join(', ')}${more}</div>`;
  }

  /** The same comparison as plain text, for hover tooltips. */
  private compareText(id: string): string {
    const r = this.gearChanges(id);
    if (!r || r.worn) return '';
    const parts = r.c.changes.filter((s) => s.to !== s.from).map((s) => `${UI.SHORT[s.key]} ${r.delta(s)}`);
    const miss = r.c.missing.map((m) => `needs ${SKILL_NAMES[m.skill]} ${m.level}`);
    return ` · vs ${r.vs}: ${[...parts, ...miss].join(', ') || 'no change'}`;
  }

  private itemSlot(id: string | null, qty: number, cls = 'slot') {
    const el = h('div', cls);
    if (id) {
      el.innerHTML = `<img class="px" src="${iconUrl(item(id).icon)}" alt="">${item(id).stackable || qty > 1 ? `<span class="q">${qtyLabel(qty)}</span>` : ''}`;
      el.title = item(id).name + this.compareText(id);
    }
    return el;
  }

  private renderInventory(root: HTMLElement) {
    const g = this.game;
    const used = g.player.inventory.filter(Boolean).length;
    this.panelHead(root, 'Inventory', 'tab:bag', `<b>${used}</b> / ${g.player.inventory.length}`);
    const grid = h('div', 'inv');
    g.player.inventory.forEach((s, i) => {
      const el = this.itemSlot(s?.id ?? null, s?.qty ?? 0);
      el.dataset.slot = String(i);
      if (this.selectedSlot === i) el.classList.add('sel');
      if (s && g.isJunk(s.id)) { el.insertAdjacentHTML('beforeend', '<span class="junk">✗</span>'); el.title += ' (junk)'; }
      if (s) {
        bindPress(el, () => this.inventoryTap(i), (x, y) => this.inventoryMenu(i, x, y), {
          icon: iconUrl(item(s.id).icon),
          drop: (x, y) => {
            const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('.inv [data-slot]');
            if (target) { this.clearSelection(); g.swapInventory(i, +target.dataset.slot!); }
          },
        });
      }
      grid.append(el);
    });
    root.append(grid);
  }

  private inventoryOptions(i: number): MenuOption[] {
    const g = this.game;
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
        .map((q) => ({ label: `Sell-${q === Infinity ? 'All' : q} ${name} <small>(${fmt(g.sellQuote(s.id, Math.min(q, n)))} coins)</small>`, run: () => this.sellItem(s.id, q) }));
      return [
        ...(g.sellQuote(s.id, 1) > 0 || (d.value === 0 && d.tradeable !== false) ? sells : []),
        { label: `${g.isJunk(s.id) ? 'Unmark' : 'Mark'} ${name} as junk`, run: () => g.toggleJunk(s.id) },
        { label: `Examine ${name}`, run: () => g.examineItem(s.id) },
      ];
    }
    const opts: MenuOption[] = [];
    if (d.lore) {
      const lore = d.lore;
      opts.push({ label: `Read ${name}`, run: () => { g.addLore(lore); this.openJournal(`lore:${LORE[lore].set}`); } });
    }
    if (d.lamp) opts.push({ label: `Rub ${name}`, run: () => this.openLampPicker(i) });
    if (d.use) opts.push({ label: `${d.use} ${name}`, run: () => g.useItem(i) });
    if (d.food) opts.push({ label: `${d.food.verb ?? 'Eat'} ${name}`, run: () => g.eat(i) });
    if (d.equip) opts.push({ label: `${d.equip.slot === 'weapon' || d.equip.slot === 'shield' ? 'Wield' : 'Wear'} ${name}`, run: () => g.equip(i) });
    opts.push({ label: `Use ${name}`, run: () => this.selectSlot(i) });
    opts.push({ label: `Drop ${name}`, run: () => { this.clearSelection(); g.drop(i); } });
    if (g.isJunk(s.id)) {
      const junk = g.player.inventory.reduce((n, x) => n + (x && g.isJunk(x.id) ? x.qty : 0), 0);
      opts.push({ label: `Drop all junk <small>(${fmt(junk)})</small>`, run: () => { this.clearSelection(); g.dropJunk(); } });
    }
    opts.push({ label: `${g.isJunk(s.id) ? 'Unmark' : 'Mark'} ${name} as junk`, run: () => g.toggleJunk(s.id) });
    opts.push({ label: `Examine ${name}`, run: () => g.examineItem(s.id) });
    return opts;
  }

  private inventoryTap(i: number) {
    if (this.selectedSlot !== null) {
      const a = this.game.player.inventory[this.selectedSlot];
      const b = this.game.player.inventory[i];
      const sel = this.selectedSlot;
      this.clearSelection();
      if (sel !== i && a && b) this.game.useItemOnItem(sel, i);
      return;
    }
    const s = this.game.player.inventory[i];
    if (this.game.shopOpen && s) { this.sellItem(s.id, this.shopQty); return; }
    this.inventoryOptions(i)[0]?.run();
  }

  /** Dev helper (?qview=trees): choose the Quests tab's view. */
  setQuestView(v: string) {
    if (!(QUEST_VIEWS as readonly string[]).includes(v)) return;
    this.questView = v as QuestView;
    this.renderPanel();
  }

  /** Dev helper (?lamp=1): open the skill picker of the first XP lamp in the bag. */
  openFirstLamp() {
    const i = this.game.player.inventory.findIndex((s) => s && item(s.id).lamp);
    if (i >= 0) this.openLampPicker(i);
  }

  /** Dev helper (?inspect=id): open the long-press menu of the first bag slot holding an item. */
  inspectItem(id: string) {
    const i = this.game.player.inventory.findIndex((s) => s?.id === id);
    if (i >= 0) this.inventoryMenu(i, window.innerWidth * 0.4, window.innerHeight * 0.3);
  }

  private inventoryMenu(i: number, x: number, y: number) {
    if (!this.game.player.inventory[i]) return;
    const s = this.game.player.inventory[i]!;
    this.openMenu(x, y, item(s.id).name, this.inventoryOptions(i), this.compareHtml(s.id) + this.usedInHtml(s.id));
  }

  private renderEquipment(root: HTMLElement) {
    const g = this.game;
    this.panelHead(root, 'Combat', 'sword:steel', `Combat <b>${g.combatLevel}</b>`);
    // four across, like the bag, so the gear fills the panel: worn top to bottom down the second column
    const layout: (EquipSlot | null)[] = ['cape', 'head', 'neck', 'ammo', 'weapon', 'body', 'shield', 'hands', 'ring', 'legs', 'feet', null];
    const grid = h('div', 'equip');
    for (const slot of layout) {
      if (!slot) { grid.append(h('div')); continue; }
      const id = g.player.equipment[slot] ?? null;
      const el = this.itemSlot(id, slot === 'ammo' ? g.player.ammoQty : 1);
      if (!id) { el.append(h('span', 'lbl', `<img src="${iconUrl(`slot:${slot}`)}" alt="${slot}">`)); el.title = slot; }
      else bindPress(el, () => g.unequip(slot), (x, y) => this.openMenu(x, y, item(id).name, [
        { label: `Remove <span class="itm">${item(id).name}</span>`, run: () => g.unequip(slot) },
        { label: `Examine <span class="itm">${item(id).name}</span>`, run: () => g.examineItem(id) },
      ]));
      grid.append(el);
    }
    root.append(grid);
    this.renderCombatStyle(root);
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

  private renderSkills(root: HTMLElement) {
    const p = this.game.player;
    const grid = h('div', 'skills');
    let total = 0;
    for (const s of SKILLS) total += p.levels[s];
    for (const row of SKILL_LAYOUT) {
      for (const { skill: s, feeds } of row) {
        const lvl = p.levels[s];
        const cur = xpForLevel(lvl), nxt = xpForLevel(lvl + 1);
        const frac = lvl >= 99 ? 1 : (p.xp[s] - cur) / (nxt - cur);
        const el = h('div', `skill${this.skillInfo === s ? ' sel' : ''}${feeds ? ' feeds' : ''}`,
          `<div class="top"><img src="${iconUrl(`skill:${s}`)}" alt="${SKILL_NAMES[s]}"><b>${lvl}</b></div><div class="bar"><i style="width:${Math.round(frac * 100)}%"></i></div>`);
        el.title = `${SKILL_NAMES[s]} · ${fmt(p.xp[s])} xp${lvl < 99 ? ` · ${fmt(nxt - p.xp[s])} to level ${lvl + 1}` : ''} (tap for the guide)`;
        el.addEventListener('click', () => this.openGuide(s));
        grid.append(el);
      }
    }
    grid.append(h('div', 'skill total', `<span>Total level</span><b>${total}</b>`));
    this.panelHead(root, 'Skills', 'tab:skills', `Combat <b>${this.game.combatLevel}</b>`);
    root.append(grid);
  }

  // ─── skill guide ───

  openGuide(s: Skill) {
    this.closeJournal();
    this.skillInfo = s;
    this.guide.classList.remove('hidden');
    this.renderGuide();
    this.renderPanel();
  }

  closeGuide() {
    if (!this.skillInfo) return;
    this.skillInfo = null;
    this.guide.classList.add('hidden');
    this.renderPanel();
  }

  private renderGuide() {
    const s = this.skillInfo;
    if (!s) return;
    const p = this.game.player;
    const lvl = p.levels[s];
    const cur = xpForLevel(lvl), nxt = xpForLevel(lvl + 1);
    const frac = lvl >= 99 ? 1 : (p.xp[s] - cur) / (nxt - cur);
    const g = this.guide;
    const scroll = g.querySelector('.jbody')?.scrollTop ?? 0;
    g.innerHTML = '';
    const head = h('header', '',
      `<div class="ghead"><img src="${iconUrl(`skill:${s}`)}" alt=""><div><div class="jt">${SKILL_NAMES[s]}</div>` +
      `<div class="jm">Level ${lvl} · ${fmt(p.xp[s])} xp${lvl < 99 ? ` · ${fmt(nxt - p.xp[s])} to level ${lvl + 1}` : ' · Maxed!'}</div></div></div>`);
    const close = h('button', 'x', '✕');
    close.addEventListener('click', () => this.closeGuide());
    head.append(close);
    g.append(head);
    g.append(h('div', 'qprog gbar', `<i style="width:${Math.round(frac * 100)}%"></i><span>Level ${lvl}${lvl < 99 ? ` → ${lvl + 1}` : ''}</span>`));
    const body = h('div', 'jbody');
    body.append(h('div', 'jsec', `<h4>How to train</h4><p>${SKILL_HOWTO[s]}</p>`));
    // One list: each unlock, with what it takes (ingredients, tools, place) written under it.
    const entries = guideEntries(this.game, s);
    const next = entries.find((e) => e.level > lvl);
    const sec = h('div', 'jsec', `<h4>Unlocks${next ? ` <span class="nexthint">· next at level ${next.level}</span>` : ''}</h4>`);
    const list = h('ul', 'unlocks');
    for (const e of entries) {
      const got = lvl >= e.level && !e.gate;
      const cls = got ? 'got' : e === next ? 'next' : 'locked';
      const icon = e.icon ? `<img src="${iconUrl(e.icon)}" alt="">` : '<i class="noicon"></i>';
      const planned = e.unlock && !e.details.length;
      const where = e.gate ? `<span class="tag">After ${e.gate}</span>`
        : got || !planned ? '' : e.unlock?.here ? '<span class="tag here">Saltmarrow</span>' : '<span class="tag">Mainland</span>';
      const details = e.details.map((d) => `<small>${d.name ? `<b>${d.name}:</b> ` : ''}${d.needs.join(' · ')}</small>`).join('');
      list.append(h('li', cls, `<span class="lv">${got ? '✓' : e.level}</span>${icon}<span class="ut">${e.text}${details}</span>${where}`));
    }
    sec.append(list);
    body.append(sec);
    g.append(body);
    body.scrollTop = scroll;
  }

  /** The fighting style (which skill hits train) and auto retaliate, under the worn gear. */
  private renderCombatStyle(root: HTMLElement) {
    const g = this.game;
    const p = g.player;
    const w = p.equipment.weapon ? item(p.equipment.weapon).name : 'Unarmed';
    const fam = g.weaponFamily;
    const ammo = fam === 'sling' ? 'stones' : fam === 'crossbow' ? 'bolts' : 'arrows';
    const label = g.attackMode === 'magic' && p.spell ? `${SPELL[p.spell].name} <span class="small">· ${TYPE_NAMES[SPELL[p.spell].element]}</span>`
      : g.attackMode === 'ranged' ? `${w} <span class="small">· ${fmt(p.ammoQty)} ${ammo}</span>`
      : FAMILY_NAMES[fam].length > 8 ? TYPE_NAMES[g.hitType] // a long name (quarterstaff) won't fit beside Retaliate; the weapon shows in the grid
      : `${TYPE_NAMES[g.hitType]} <span class="small">· ${FAMILY_NAMES[fam]}</span>`;
    const style = h('div', 'jsec style', `<h4><span>${label}</span></h4>`);
    style.title = `${FAMILY_NOTE[fam]} ${{ melee: 'Your style picks the hit and the skill it trains.', ranged: 'Shooting trains Ranged.', magic: 'Casting trains Magic (change it in the Magic tab).' }[g.attackMode]}`;
    const styles = g.attackMode === 'melee' ? stylesOf(fam) : null;
    if (styles) {
      const trains = { accurate: 'Attack', aggressive: 'Strength', defensive: 'Defence' };
      const row = h('div', 'pills c3');
      for (const s of styles) {
        const b = h('button', p.style === s.style ? 'on' : '', s.name);
        b.title = `${TYPE_NAMES[s.type]} · trains ${trains[s.style]}`;
        b.addEventListener('click', () => { p.style = s.style; g.touch(); });
        row.append(b);
      }
      style.append(row);
    }
    if (g.questStage('wolf_at_the_door') >= 10 && (fam === 'bow' || fam === 'longbow')) {
      const shot = h('button', `toggle${g.straightShot ? ' on' : ''}`, `<span>Straight Shot</span><i>${g.straightShot ? 'Ready' : 'Off'}</i>`);
      shot.title = 'Next shot deals 25% more damage and uses two arrows.';
      shot.addEventListener('click', () => g.toggleStraightShot());
      style.append(shot);
    }
    // a small switch on the heading line, so the bonuses below fit the panel without scrolling
    const ar = h('button', `toggle mini${p.autoRetaliate ? ' on' : ''}`, `<span>Retaliate</span><i>${p.autoRetaliate ? '✓' : '–'}</i>`);
    ar.title = 'Auto retaliate: fight back automatically when attacked';
    ar.addEventListener('click', () => { p.autoRetaliate = !p.autoRetaliate; g.touch(); });
    style.querySelector('h4')!.append(ar);
    root.append(style);
  }

  // ─── magic and devotion ───

  /** A grid tile for a spell or blessing: icon, name and a small line; faded with its level when locked. */
  private abilityTile(icon: string, name: string, line: string, opts: { on: boolean; locked: boolean; level: number; fav?: boolean }) {
    const t = h('button', `ability${opts.on ? ' on' : ''}${opts.locked ? ' locked' : ''}`,
      `<img src="${iconUrl(icon)}" alt=""><b>${name}</b><small>${opts.locked ? `Level ${opts.level}` : line}</small>${opts.fav ? '<i class="fav">★</i>' : ''}`);
    return t;
  }

  private renderMagic(root: HTMLElement) {
    const g = this.game;
    const p = g.player;
    this.panelHead(root, 'Magic', 'skill:magic', `Magic <b>${p.levels.magic}</b>`);
    const grid = h('div', 'abilities');
    for (const sp of SPELLS) {
      const locked = p.levels.magic < sp.level;
      const casts = g.castsLeft(sp.id);
      const cost = Object.entries(sp.glyphs).map(([id, q]) => `<img src="${iconUrl(item(id).icon)}" alt="">${q > 1 ? q : ''}`).join('');
      const tile = this.abilityTile(`spell:${sp.id}`, sp.name, `${cost}<span class="casts${casts ? '' : ' none'}">×${fmt(casts)}</span>`, { on: p.spell === sp.id, locked, level: sp.level });
      tile.title = `${sp.name}: max hit ${sp.maxHit} · ${casts} cast${casts === 1 ? '' : 's'} left · tap to cast it with every attack, again to stop`;
      bindPress(tile, () => g.setSpell(sp.id), (x, y) => this.openMenu(x, y, sp.name, [
        { label: `${p.spell === sp.id ? 'Stop casting' : 'Cast'} <span class="itm">${sp.name}</span>`, run: () => g.setSpell(sp.id) },
        { label: `Examine <span class="itm">${sp.name}</span>`, run: () => g.message(`${sp.name}: level ${sp.level}, max hit ${sp.maxHit}. Uses ${Object.entries(sp.glyphs).map(([id, q]) => `${q} ${item(id).name.toLowerCase()}`).join(' and ')} per cast.`) },
      ]));
      grid.append(tile);
    }
    // Teleports (docs/08 system 7): Lantern's Return, home on a 20-minute cooldown
    const wait = g.homeTpWait;
    const mins = Math.ceil((wait * 0.6) / 60);
    const home = this.abilityTile('spell:home', "Lantern's Return", wait ? `${mins} min` : 'Ready', { on: false, locked: false, level: 1 });
    home.classList.toggle('cooling', wait > 0);
    home.title = `Lantern's Return: home to ${g.respawnMap === 'mainland' ? "Brindlewick's chapel" : 'Saltmarrow'} · free · once every 20 minutes · not during a fight`;
    bindPress(home, () => g.homeTeleport(), (x, y) => this.openMenu(x, y, "Lantern's Return", [
      { label: "Cast <span class=\"itm\">Lantern's Return</span>", run: () => g.homeTeleport() },
    ]));
    grid.append(home);
    root.append(grid);
  }

  private renderDevotion(root: HTMLElement) {
    const g = this.game;
    const p = g.player;
    const max = Math.max(1, p.levels.devotion);
    this.panelHead(root, 'Devotion', 'skill:devotion', `Devotion <b>${p.levels.devotion}</b>`);
    const drain = g.blessingDrain;
    const bar = h('div', 'devbar',
      `<div class="bar"><div class="fill" style="width:${Math.round((p.devPoints / max) * 100)}%"></div><span>${p.devPoints} / ${p.levels.devotion}</span></div>`);
    bar.title = `${drain ? `Losing 1 point every ${fmt(Math.round((0.6 / drain) * 10) / 10)} s. ` : ''}Pray at a shrine to restore points.`;
    root.append(bar);

    const grid = h('div', 'abilities');
    for (const b of BLESSINGS) {
      const locked = p.levels.devotion < b.level || !!(b.quest && g.questStage(b.quest) < QUESTS[b.quest].completeStage);
      const fav = p.favBlessings.includes(b.id);
      const tile = this.abilityTile(`bless:${b.id}`, b.name, '', { on: p.blessings.includes(b.id), locked, level: b.level, fav });
      tile.title = `${b.name}: ${b.desc}${b.quest && g.questStage(b.quest) < QUESTS[b.quest].completeStage ? ' · complete the associated quest' : ''} · 1 point every ${fmt(Math.round((0.6 / b.drain) * 10) / 10)} s · long-press to favourite`;
      bindPress(tile, () => g.toggleBlessing(b.id), (x, y) => this.openMenu(x, y, b.name, [
        { label: `${p.blessings.includes(b.id) ? 'Deactivate' : 'Activate'} <span class="itm">${b.name}</span>`, run: () => g.toggleBlessing(b.id) },
        { label: `${fav ? 'Remove from' : 'Add to'} favourites`, run: () => g.toggleFavourite(b.id) },
      ]));
      grid.append(tile);
    }
    root.append(grid);
    const favOn = p.favBlessings.some((id) => p.blessings.includes(id));
    const quick = h('button', `toggle${favOn ? ' on' : ''}`, `<span>★ Favourites</span><i>${favOn ? 'On' : 'Off'}</i>`);
    quick.title = `${p.favBlessings.length ? p.favBlessings.map((id) => BLESSING[id].name).join(', ') : 'No favourites yet: long-press a blessing'}. Also: long-press the Devotion orb.`;
    quick.addEventListener('click', () => g.quickBless());
    root.append(quick);
  }

  // ─── quests ───

  private questState(id: string): 0 | 1 | 2 {
    const q = QUESTS[id];
    const s = this.game.questStage(id);
    return s === 0 ? 0 : s >= q.completeStage ? 2 : 1;
  }

  /** A small Track / Tracking toggle that pins a quest to the on-screen tracker (`compact`: a round + / ✓ for list cards). */
  private trackButton(id: string, compact = false) {
    const on = this.game.isTracked(id);
    const b = h('button', `track${on ? ' on' : ''}${compact ? ' round' : ''}`, compact ? (on ? '✓' : '+') : on ? '✓ Tracking' : '+ Track');
    b.title = on ? 'Stop showing this quest on screen' : 'Show this quest on screen';
    b.addEventListener('click', (e) => { e.stopPropagation(); this.game.toggleTrack(id); });
    return b;
  }

  /** The step to show for a quest: its latest journal entry, or how to start it. */
  private questStep(id: string): string {
    const q = QUESTS[id];
    const stage = this.game.questStage(id);
    if (stage === 0) return q.start;
    const k = Object.keys(q.journal).map(Number).filter((n) => n > 0 && n <= stage).sort((a, b) => b - a)[0];
    return k === undefined ? q.start : q.journal[k];
  }

  /** The tracker's short objective: the stage's marker labels (with running counts), else the journal's first sentence. */
  private questObjective(id: string): string {
    const g = this.game, q = QUESTS[id], stage = g.questStage(id);
    const pick = <T,>(rec?: Record<number, T>) => {
      const k = rec && Object.keys(rec).map(Number).filter((n) => n <= stage).sort((a, b) => b - a)[0];
      return k === undefined || !rec ? undefined : rec[k];
    };
    const own = pick(q.objective);
    if (own) return own;
    const ms = [pick(q.markers) ?? []].flat().filter((m) => !m.done?.(g)).slice(0, 3);
    if (ms.length) return ms.map((m) => (m.count ? `${m.label} (${Math.min(g.questVar(id, m.count.key), m.count.need)}/${m.count.need})` : m.label)).join('<br>');
    return this.questStep(id).split(/(?<=[.!?])\s/)[0];
  }

  /** One line of progress for a quest's current task ("Grain 3/6", "Places 5/8"), or ''. */
  private taskLine(id: string): string {
    const t = this.game.questTask(id);
    if (!t) return '';
    const parts = this.game.taskProgress(id);
    if (t.kind === 'bring') return parts.map((p) => `${p.have >= p.need ? '✓ ' : ''}${p.label} ${p.have}/${p.need}`).join(' · ');
    const done = parts.filter((p) => p.have >= p.need).length;
    return `${t.kind === 'visit' ? 'Places' : 'Talked to'} ${done}/${parts.length}`;
  }

  /** On-screen tracker (top left): the pinned quests and what to do next in each. */
  private renderTracker() {
    const g = this.game;
    const ids = g.player.trackedQuests.filter((id) => QUESTS[id]);
    const key = `${this.trackerFolded}|${ids.map((id) => `${id}:${g.questStage(id)}:${this.taskLine(id)}:${this.questObjective(id)}`).join(',')}`;
    if (key === this.trackerKey) return;
    this.trackerKey = key;
    const t = this.tracker;
    t.classList.toggle('hidden', ids.length === 0);
    t.classList.toggle('folded', this.trackerFolded);
    t.innerHTML = '';
    const head = h('div', 'th', `<img src="${iconUrl('tab:quests')}" alt=""><span>Quests</span><i>${ids.length}</i><b>${this.trackerFolded ? '▸' : '▾'}</b>`);
    head.title = this.trackerFolded ? 'Show tracked quests' : 'Hide tracked quests';
    head.addEventListener('click', () => {
      this.trackerFolded = !this.trackerFolded;
      localStorage.setItem(TRACKER_KEY, this.trackerFolded ? '1' : '0');
      this.renderTracker();
    });
    t.append(head);
    if (this.trackerFolded) return;
    for (const id of ids) {
      const prog = this.taskLine(id);
      const row = h('div', 'tq', `<div class="tn">${QUESTS[id].name}</div>${prog ? `<div class="tp">${prog}</div>` : ''}<div class="ts">${this.questObjective(id)}</div>`);
      row.title = 'Open the journal';
      row.addEventListener('click', () => this.openJournal(id));
      t.append(row);
    }
  }

  private renderQuests(root: HTMLElement) {
    const g = this.game;
    this.panelHead(root, 'Quests', 'tab:quests', `✦ <b>${g.renown}</b> Renown`);
    const views = h('div', 'pills c3 qviews');
    for (const [v, label, tip] of [['list', 'Quests', 'Every quest'], ['trees', 'Trees', 'The quest trees and the story'], ['lore', 'Lore', 'Old texts you have found']] as const) {
      const b = h('button', this.questView === v ? 'on' : '', label);
      b.title = tip;
      b.addEventListener('click', () => { this.questView = v; localStorage.setItem(QUEST_VIEW_KEY, v); this.renderPanel(); });
      views.append(b);
    }
    root.append(views);
    if (this.questView === 'trees') this.renderTreeList(root);
    else if (this.questView === 'lore') this.renderLoreList(root);
    else this.renderQuestList(root);
  }

  private renderCompendium(root: HTMLElement) {
    this.panelHead(root, 'Compendium', 'tab:compendium');
    const tabs = h('div', 'pills c3 book-tabs');
    for (const [view, label] of [['bestiary', 'Bestiary'], ['catalogue', 'Items'], ['collection', 'Uniques']] as const) {
      const button = h('button', this.bookView === view ? 'on' : '', label);
      button.addEventListener('click', () => {
        this.bookView = view;
        this.bookItem = null;
        localStorage.setItem(BOOK_VIEW_KEY, view);
        this.renderPanel();
      });
      tabs.append(button);
    }
    root.append(tabs);
    if (this.bookItem) this.renderBookItemPage(root, this.bookItem);
    else if (this.bookView === 'bestiary') this.renderBestiary(root);
    else if (this.bookView === 'catalogue') this.renderItemCatalogue(root);
    else this.renderCollectionLog(root);
  }

  private renderBestiary(root: HTMLElement) {
    const entries = Object.entries(this.game.player.bestiary)
      .filter(([id]) => NPCS[id]?.combat)
      .sort(([a], [b]) => NPCS[a].name.localeCompare(NPCS[b].name));
    if (!entries.length) {
      root.append(h('div', 'jsec', '<p class="dim">Creatures are entered here as you meet them. Examine one or land a blow to begin.</p>'));
      return;
    }
    const list = h('div', 'book-list');
    for (const [id, entry] of entries) {
      const npc = NPCS[id];
      const c = npc.combat!;
      const facts = [
        `<p><b>Attack:</b> ${escapeHtml(TYPE_NAMES[c.type ?? 'blunt'])}</p>`,
        `<p><b>Clue:</b> ${escapeHtml(c.hint ?? npc.examine)}</p>`,
        entry.weakness ? `<p><b>Weak to:</b> ${escapeHtml(TYPE_NAMES[entry.weakness as keyof typeof TYPE_NAMES])}</p>` : '',
        entry.resist ? `<p><b>Resists:</b> ${escapeHtml(TYPE_NAMES[entry.resist as keyof typeof TYPE_NAMES])}</p>` : '',
        entry.tried.length ? `<p><b>Tried:</b> ${entry.tried.map((type) => escapeHtml(TYPE_NAMES[type])).join(', ')}</p>` : '',
        entry.drops.length ? `<p><b>Found on defeat:</b> ${entry.drops.map((drop) => escapeHtml(item(drop).name)).join(', ')}</p>` : '',
      ].filter(Boolean).join('');
      const row = h('details', 'book-entry', `<summary><span class="book-mark">✦</span><span><b>${escapeHtml(npc.name)}</b><small>Level ${c.level} · ${entry.kills} defeated</small></span></summary><div class="book-detail"><p>${escapeHtml(npc.examine)}</p>${facts || '<p class="dim">No further observations yet.</p>'}</div>`);
      list.append(row);
    }
    root.append(list);
  }

  private renderItemCatalogue(root: HTMLElement) {
    const filter = h('label', 'book-filter');
    filter.append(h('span', '', 'Category'));
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Item category');
    for (const category of BOOK_CATEGORIES) {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = BOOK_CATEGORY_LABELS[category];
      option.selected = this.bookCategory === category;
      select.append(option);
    }
    select.addEventListener('change', () => {
      if (!isBookCategory(select.value)) return;
      this.bookCategory = select.value;
      this.bookItem = null;
      localStorage.setItem(BOOK_CATEGORY_KEY, this.bookCategory);
      this.renderPanel();
    });
    filter.append(select);
    root.append(filter);
    const defs = Object.values(ITEMS)
      .filter((def) => this.bookCategory === 'all-gear' ? itemCategory(def) === 'gear' : bookCategoryForItem(def) === this.bookCategory)
      .sort((a, b) => a.name.localeCompare(b.name));
    this.renderBookItemGrid(root, defs);
  }

  private renderBookItemGrid(root: HTMLElement, defs: ItemDef[], showCollectionCount = false) {
    const p = this.game.player;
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
          this.bookItem = def.id;
          this.bookItemReturn = this.bookView;
          this.renderPanel();
        });
        grid.append(tile);
      } else {
        grid.append(h('span', 'book-item-tile book-item-unknown', image));
      }
    }
    root.append(grid);
  }

  private renderBookItemPage(root: HTMLElement, id: string) {
    const def = ITEMS[id];
    if (!def) {
      this.bookItem = null;
      return;
    }
    const returnLabel = this.bookItemReturn === 'collection' ? 'Back to uniques' : 'Back to items';
    const back = h('button', 'book-back', `‹ ${returnLabel}`);
    back.addEventListener('click', () => {
      this.bookItem = null;
      this.renderPanel();
    });
    root.append(back);

    const page = h('article', 'book-item-page');
    const seen = this.game.player.seenItems.includes(id);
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
      ...(this.game.player.itemSources[id]?.length ? [`<span><b>Found</b>${this.game.player.itemSources[id].map((source) => escapeHtml(source)).join(', ')}</span>`] : []),
    ];
    const uses = this.renderKnownUses(id);
    if (uses) facts.push(uses);
    page.append(h('div', 'book-facts', facts.join('')));
    const worn = this.renderWornDetails(id);
    if (worn) page.append(h('div', '', worn));
    root.append(page);
  }

  private renderKnownUses(id: string): string {
    const lines = usedIn(this.game, id);
    return lines.length ? `<span><b>Used in</b>${lines.map((line) => escapeHtml(line)).join(', ')}</span>` : '';
  }

  private renderWornDetails(id: string): string {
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

  private renderCollectionLog(root: HTMLElement) {
    const uniques = Object.values(ITEMS)
      .filter((d) => d.unique && !d.bundleOf)
      .sort((a, b) => (a.uniqueSource ?? '').localeCompare(b.uniqueSource ?? '') || a.name.localeCompare(b.name));
    const found = uniques.filter((d) => (this.game.player.collectionLog[d.id] ?? 0) > 0).length;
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
      this.renderBookItemGrid(section, drops, true);
      root.append(section);
    }
  }

  private renderQuestList(root: HTMLElement) {
    const all = Object.values(QUESTS);
    const done = all.filter((q) => this.questState(q.id) === 2).length;
    root.append(h('div', 'qprog', `<i style="width:${Math.round((done / all.length) * 100)}%"></i><span>${done} / ${all.length} complete</span>`));
    const hide = this.hideDoneQuests;
    const toggle = h('button', `toggle${hide ? ' on' : ''}`, `<span>Hide done</span><i>${hide ? 'On' : 'Off'}</i>`);
    toggle.addEventListener('click', () => {
      this.hideDoneQuests = !hide;
      localStorage.setItem(HIDE_DONE_KEY, this.hideDoneQuests ? '1' : '0');
      this.renderPanel();
    });
    root.append(toggle);
    const list = h('div', 'qlist');
    for (const q of all) {
      const st = this.questState(q.id);
      if (hide && st === 2 && this.journalQuest !== q.id) continue;
      const icon = ['○', '◐', '●'][st];
      const label = ['Not started', 'In progress', 'Complete'][st];
      const card = h('div', `qcard q-${st}${this.journalQuest === q.id ? ' sel' : ''}`,
        `<span class="qi">${icon}</span><div class="qt"><div class="qn">${q.name}</div><div class="qm">${stars(q.difficulty)} · ${questPlaceLine(q.id)}</div></div>`);
      card.title = `${label} · ${q.difficulty} (tap for the journal)`;
      card.addEventListener('click', () => this.openJournal(q.id));
      if (st !== 2) card.append(this.trackButton(q.id, true));
      list.append(card);
    }
    root.append(list);
  }

  /** One row per tree (and one for the story): its icon, a pip per tier and how many are done. */
  private renderTreeList(root: HTMLElement) {
    const g = this.game;
    const list = h('div', 'qlist tlist');
    const row = (key: string, icon: string, name: string, states: TierState[], tip: string) => {
      const n = states.filter((s) => s === 'done').length;
      const el = h('div', `qcard trow${this.journalQuest === key ? ' sel' : ''}`,
        `<img src="${iconUrl(icon)}" alt=""><div class="qt"><div class="qn">${name}</div><div class="pips">${states.map((s) => `<i class="${s}"></i>`).join('')}</div></div><b>${n}/${states.length}</b>`);
      el.title = `${tip} (tap for the tiers)`;
      el.addEventListener('click', () => this.openJournal(key));
      list.append(el);
    };
    row('tree:story', 'tab:quests', 'The Story', CHAPTERS.map((c) => this.chapterState(c.n)), 'The main story');
    for (const t of TREES) row(`tree:${t.id}`, `skill:${t.skills[0]}`, t.name, t.tiers.map((tier) => tierState(g, t, tier)), t.skills.map((sk) => SKILL_NAMES[sk]).join(' · '));
    root.append(list);
  }

  private chapterState(n: number): TierState {
    const q = CHAPTERS[n - 1].quest;
    if (q && QUESTS[q]) { const st = this.questState(q); if (st) return st === 2 ? 'done' : 'active'; }
    if (!chapterNeeds(this.game, n).every((x) => x.ok)) return 'locked';
    return q && QUESTS[q] ? 'open' : 'unbuilt';
  }

  private renderLoreList(root: HTMLElement) {
    const found = this.game.player.lore;
    const sets = LORE_SETS.filter((set) => found.some((id) => LORE[id]?.set === set.id));
    if (!sets.length) { root.append(h('div', 'jsec', '<p class="dim">Nothing yet. Old letters, rhymes and pages you find are kept here.</p>')); return; }
    const list = h('div', 'qlist');
    for (const set of sets) {
      const have = found.filter((id) => LORE[id]?.set === set.id).length;
      const card = h('div', `qcard q-${have >= set.size ? 2 : 1}${this.journalQuest === `lore:${set.id}` ? ' sel' : ''}`,
        `<span class="qi">❧</span><div class="qt"><div class="qn">${set.name}</div><div class="qm">${have} of ${set.size} found</div></div>`);
      card.title = 'Tap to read';
      card.addEventListener('click', () => this.openJournal(`lore:${set.id}`));
      list.append(card);
    }
    root.append(list);
  }

  openJournal(id: string) {
    this.closeGuide();
    this.journalQuest = id;
    this.journal.classList.remove('hidden');
    this.renderJournal();
    this.renderPanel();
  }

  closeJournal() {
    if (!this.journalQuest) return;
    this.journalQuest = null;
    this.journal.classList.add('hidden');
    this.renderPanel();
  }

  /** The journal's header: a title, a meta line, an optional Track button and the close button. */
  private journalHead(title: string, meta: string, track?: string) {
    const head = h('header', '', `<div><div class="jt">${title}</div><div class="jm">${meta}</div></div>`);
    const close = h('button', 'x', '✕');
    close.addEventListener('click', () => this.closeJournal());
    if (track) head.append(this.trackButton(track));
    head.append(close);
    return head;
  }

  /** Needs as a checklist: ✓ met, ○ not yet. */
  private needList(needs: { text: string; ok: boolean }[]) {
    return `<ul class="tasks needs">${needs.map((n) => `<li class="${n.ok ? 'ok' : ''}"><i>${n.ok ? '✓' : '○'}</i>${n.text}</li>`).join('')}</ul>`;
  }

  /** A tree's tiers (or the story's chapters): name once built, label, state and needs. */
  private renderTreeJournal(key: string) {
    const g = this.game;
    const j = this.journal;
    j.innerHTML = '';
    const STATE: Record<TierState, [string, string]> = {
      done: ['✓', 'Done'], active: ['▶', 'In progress'], open: ['○', 'Ready to start'], locked: ['·', 'Locked'], unbuilt: ['…', 'Not in the world yet'],
    };
    const rows: { name: string; sub: string; state: TierState; needs: { text: string; ok: boolean }[]; quest?: string }[] = [];
    let title: string, meta: string;
    if (key === 'story') {
      title = 'The Story';
      meta = `${CHAPTERS.length} chapters`;
      for (const c of CHAPTERS) {
        const built = !!(c.quest && QUESTS[c.quest]);
        rows.push({ name: built ? QUESTS[c.quest!].name : '???', sub: `Chapter ${c.n} · ${stars(c.label)} ${c.label}`, state: this.chapterState(c.n), needs: chapterNeeds(g, c.n), quest: built ? c.quest : undefined });
      }
    } else {
      if (!Object.hasOwn(TREE, key)) { this.closeJournal(); return; }
      const t = TREE[key];
      title = t.name;
      meta = t.skills.map((sk) => SKILL_NAMES[sk]).join(' · ');
      for (const tier of t.tiers) {
        const built = !!(tier.quest && QUESTS[tier.quest]);
        const label = LADDER[tier.tier - 1];
        rows.push({ name: built ? QUESTS[tier.quest!].name : '???', sub: `${tierName(tier.tier)} · ${stars(label)} ${label}`, state: tierState(g, t, tier), needs: tierNeeds(g, t, tier), quest: built ? tier.quest : undefined });
      }
    }
    j.append(this.journalHead(title, `${meta} · ${rows.filter((r) => r.state === 'done').length}/${rows.length} done`));
    const body = h('div', 'jbody');
    const ol = h('ol', 'steps tiers');
    for (const r of rows) {
      const [mk, word] = STATE[r.state];
      const li = h('li', `t-${r.state}${r.quest ? ' link' : ''}`,
        `<span class="mk">${mk}</span><span><b>${r.name}</b> <small>${r.sub} · ${word}</small>${r.state === 'locked' ? this.needList(r.needs) : ''}</span>`);
      if (r.quest) { const qid = r.quest; li.title = 'Open the quest journal'; li.addEventListener('click', () => this.openJournal(qid)); }
      ol.append(li);
    }
    const sec = h('div', 'jsec');
    sec.append(ol);
    body.append(sec);
    j.append(body);
  }

  /** A lore set: the pieces found, in order, with gaps for the missing ones. */
  private renderLoreJournal(setId: string) {
    if (!Object.hasOwn(LORE_SET, setId)) { this.closeJournal(); return; }
    const set = LORE_SET[setId];
    const found = this.game.player.lore.map((id) => LORE[id]).filter((pc) => pc?.set === setId);
    const j = this.journal;
    j.innerHTML = '';
    j.append(this.journalHead(set.name, `${found.length} of ${set.size} found`));
    const body = h('div', 'jbody');
    for (let n = 1; n <= set.size; n++) {
      const pc = found.find((x) => x.n === n);
      body.append(pc ? h('div', 'jsec lore', `<h4>${n}. ${pc.title}</h4>${pc.text}`) : h('div', 'jsec lore miss', `<h4>${n}. Missing</h4>`));
    }
    j.append(body);
  }

  private renderJournal() {
    const id = this.journalQuest;
    if (!id) return;
    if (id.startsWith('tree:')) { this.renderTreeJournal(id.slice(5)); return; }
    if (id.startsWith('lore:')) { this.renderLoreJournal(id.slice(5)); return; }
    if (!Object.hasOwn(QUESTS, id)) { this.closeJournal(); return; }
    const q = QUESTS[id];
    const g = this.game;
    const stage = g.questStage(id);
    const st = this.questState(id);
    const j = this.journal;
    j.innerHTML = '';
    j.append(this.journalHead(q.name, `${stars(q.difficulty)} ${q.difficulty} · ${questPlaceLine(id)} · ${q.renown} Renown`, st !== 2 ? id : undefined));
    const body = h('div', 'jbody');
    if (st === 0) {
      body.append(h('div', 'jsec', `<h4>How to start</h4><p>${q.start}</p>`));
      // The tree and story needs (met or not), then any other requirements the quest lists.
      const needs = questNeeds(g, id).filter((n) => n.text);
      const extra = q.requirements.filter((r) => !needs.some((n) => n.text === r));
      if (needs.length || extra.length) body.append(h('div', 'jsec', `<h4>Requirements</h4>${needs.length ? this.needList(needs) : ''}${extra.length ? `<ul>${extra.map((r) => `<li>${r}</li>`).join('')}</ul>` : ''}`));
      else body.append(h('div', 'jsec', '<h4>Requirements</h4><p class="dim">None</p>'));
    } else {
      const steps = Object.keys(q.journal).map(Number).filter((k) => k > 0 && k <= stage).sort((a, b) => a - b);
      const log = h('div', 'jsec', '<h4>Journal</h4>');
      const ol = h('ol', 'steps');
      const parts = g.taskProgress(id);
      steps.forEach((k, i) => {
        const current = i === steps.length - 1 && st !== 2;
        const li = h('li', current ? 'cur' : 'done', `<span class="mk">${current ? '▶' : '✓'}</span><span>${q.journal[k]}</span>`);
        if (current && parts.length) {
          // The task's checklist under the current step.
          const ul = h('ul', 'tasks', parts.map((p) => `<li class="${p.have >= p.need ? 'ok' : ''}"><i>${p.have >= p.need ? '✓' : '○'}</i>${p.label}${p.need > 1 ? ` <b>${p.have}/${p.need}</b>` : ''}</li>`).join(''));
          li.lastElementChild!.append(ul);
        }
        ol.append(li);
      });
      log.append(ol);
      body.append(log);
      if (st === 2) body.append(h('div', 'jdone', '★ QUEST COMPLETE ★'));
    }
    body.append(h('div', 'jsec', `<h4>${st === 2 ? 'Rewards received' : 'Rewards'}</h4><ul class="rw">${q.rewards.map((r) => `<li>${r}</li>`).join('')}</ul>`));
    j.append(body);
  }

  private renderSettings(root: HTMLElement) {
    this.panelHead(root, 'Settings', 'tab:settings');
    const button = (label: string, fn: () => void, cls = '') => { const b = h('button', cls, label); b.addEventListener('click', fn); return b; };

    const game = h('div', 'jsec', '<h4>Game</h4>');
    const file = h('input') as HTMLInputElement;
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.style.display = 'none';
    file.addEventListener('change', () => { if (file.files?.[0]) this.cb.importSave(file.files[0]); });
    const saves = h('div', 'pills c3');
    saves.append(button('Save', () => this.cb.save()), button('Export', () => this.cb.exportSave()), button('Import', () => file.click()));
    const [saveB, exportB, importB] = [...saves.children] as HTMLElement[];
    saveB.title = 'The game also saves by itself every minute';
    exportB.title = 'Download a backup file';
    importB.title = 'Load a backup file';
    game.append(saves, file);
    root.append(game);

    const ctl = h('div', 'jsec', '<h4>Controls</h4>');
    ctl.append(button(`<span>Joystick &amp; action button</span><i>${this.joystickOn ? 'On' : 'Off'}</i>`, () => { this.setJoystick(!this.joystickOn); this.renderPanel(); }, `toggle${this.joystickOn ? ' on' : ''}`));
    const zoom = h('div', 'pills');
    zoom.append(button('Zoom out', () => this.renderer.setZoom(-1)), button('Zoom in', () => this.renderer.setZoom(1)));
    ctl.append(zoom);
    ctl.title = 'Joystick / WASD / arrows: move · Action button / E: use what you face · Tap: walk or do the default action · Long-press / right-click: all options · F1–F6: tabs · `: console';
    root.append(ctl);

    const sound = h('div', 'jsec', '<h4>Sound</h4>');
    const audio = this.cb.sound;
    sound.append(button(`<span>Mute</span><i>${audio.settings.muted ? 'On' : 'Off'}</i>`, () => {
      audio.save({ ...audio.settings, muted: !audio.settings.muted });
      this.renderPanel();
    }, `toggle${audio.settings.muted ? ' on' : ''}`));
    for (const [key, name] of [['effects', 'Effects'], ['music', 'Music'], ['ambience', 'Ambience']] as const) {
      const label = h('label', 'sound-volume');
      label.textContent = `${name} `;
      if (key !== 'effects') label.title = 'Reserved for future music and ambience.';
      const input = h('input') as HTMLInputElement;
      input.type = 'range'; input.min = '0'; input.max = '100'; input.value = String(Math.round(audio.settings[key] * 100));
      input.setAttribute('aria-label', `${name} volume`);
      input.title = key === 'effects' ? 'Sound effects volume' : `${name} volume (coming later)`;
      input.addEventListener('input', () => audio.save({ ...audio.settings, [key]: Number(input.value) / 100 }));
      label.append(input);
      sound.append(label);
    }
    root.append(sound);

    const more = h('div', 'jsec', '<h4>More</h4>');
    more.title = 'iPhone: Safari → Share → Add to Home Screen to play full-screen and offline';
    const row = h('div', 'pills');
    row.append(button('Dev console', () => this.toggleConsole()), button('Main menu', () => this.cb.menu()));
    more.append(row);
    root.append(more);
  }

  // ───────────────────────────── dialogue ─────────────────────────────

  private renderDialogue() {
    const g = this.game;
    const d = g.dialogue;
    this.dialogue.classList.toggle('hidden', !d);
    this.root.classList.toggle('talking', !!d);
    if (!d) { this.typeEl = null; return; }
    const node = g.dialogueNode!;
    const isNpc = node.speaker === 'npc';
    const who = isNpc ? d.npc.def.name : escapeHtml(g.player.name);
    const look = isNpc ? d.npc.def.look : g.player.appearance;
    const face = look ? `<div class="face"><img src="${portraitUrl(look, isNpc ? {} : playerGear(g))}" alt=""></div>` : '';
    this.dialogue.className = `box ${isNpc ? 'npc' : 'player'}`;
    this.dialogue.innerHTML = `${face}<div class="speech"><div class="who">${who}</div><div class="txt"></div></div>`;
    this.typeEl = this.dialogue.querySelector('.txt');
    this.typeFull = stripTags(g.dialogueText());
    this.typeShown = 0;
    const speech = this.dialogue.querySelector('.speech')!;
    const opts = g.dialogueOptions();
    if (opts.length) {
      const box = h('div', 'opts');
      opts.forEach((o, i) => {
        const b = h('button', '', `${i + 1}. ${o.text}`);
        b.addEventListener('pointerup', (e) => { e.stopPropagation(); g.advanceDialogue(i); });
        box.append(b);
      });
      speech.append(box);
    } else {
      speech.append(h('div', 'cont', '▼'));
    }
  }

  private tickTypewriter(dt: number) {
    if (!this.typeEl) return;
    if (this.typeShown < this.typeFull.length) this.typeShown = Math.min(this.typeFull.length, this.typeShown + dt * TYPE_CPS);
    const n = Math.floor(this.typeShown);
    if (this.typeEl.dataset.n !== String(n)) {
      this.typeEl.dataset.n = String(n);
      // The untyped rest is laid out but invisible, so lines wrap the same from the first letter
      // to the last and nothing jumps around while typing.
      const shown = document.createElement('span');
      shown.textContent = this.typeFull.slice(0, n);
      const rest = document.createElement('span');
      rest.className = 'ghost';
      rest.textContent = this.typeFull.slice(n);
      this.typeEl.replaceChildren(shown, rest);
      this.dialogue.classList.toggle('typing', n < this.typeFull.length);
    }
  }

  // ───────────────────────────── bank ─────────────────────────────

  /** The header (with the search box) is built once and kept, so typing a search isn't interrupted. */
  private bankHead: { el: HTMLElement; title: HTMLElement; search: HTMLInputElement } | null = null;

  private renderBank() {
    const g = this.game;
    const b = this.bank;
    const bank = g.player.bank;
    if (!this.bankHead) {
      const el = h('header', 'bhead');
      const title = h('div', 'btitle');
      const search = h('input', 'bsearch') as HTMLInputElement;
      search.type = 'search';
      search.placeholder = 'Search';
      search.addEventListener('input', () => this.renderBank());
      search.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') search.blur(); });
      const close = h('button', 'x', '✕');
      close.addEventListener('click', () => { g.bankOpen = false; });
      el.append(title, search, close);
      this.bankHead = { el, title, search };
    }
    const { el: head, title, search } = this.bankHead;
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
      const btn = h('button', `${this.bankView.tab === t ? 'on' : ''}${n ? '' : ' empty'}`,
        `<img src="${iconUrl(tabIcon[t])}" alt=""><span>${tabName[t]}</span><i>${n}</i>`);
      btn.title = tabName[t];
      btn.addEventListener('click', () => { this.bankView.tab = t; this.saveBankView(); this.renderBank(); });
      tabs.append(btn);
    }
    b.append(tabs);

    // Sort
    const sorts: [BankSort, string][] =[['custom', 'My order'], ['value', 'Value'], ['qty', 'Quantity'], ['name', 'Name'], ['type', 'Type']];
    const sortRow = h('div', 'bsort', '<span class="small">Sort</span>');
    for (const [id, label] of sorts) {
      const btn = h('button', this.bankView.sort === id ? 'on' : '', label);
      btn.addEventListener('click', () => { this.bankView.sort = id; this.saveBankView(); this.renderBank(); });
      sortRow.append(btn);
    }
    b.append(sortRow);

    // Items: filter, then sort a list of bank indices (withdrawing always uses the real index)
    let shown = bank.map((s, i) => ({ s, i, d: item(s.id) }));
    if (this.bankView.tab !== 'all') shown = shown.filter((x) => itemCategory(x.d) === this.bankView.tab);
    if (query) shown = shown.filter((x) => x.d.name.toLowerCase().includes(query));
    const catOrder = (x: (typeof shown)[number]) => ITEM_CATEGORIES.indexOf(itemCategory(x.d));
    const sorters: Record<string, (a: (typeof shown)[number], b: (typeof shown)[number]) => number> = {
      custom: (a, c) => a.i - c.i,
      value: (a, c) => c.d.value * c.s.qty - a.d.value * a.s.qty || c.d.value - a.d.value,
      qty: (a, c) => c.s.qty - a.s.qty,
      name: (a, c) => a.d.name.localeCompare(c.d.name),
      type: (a, c) => catOrder(a) - catOrder(c) || a.d.name.localeCompare(c.d.name),
    };
    shown.sort(sorters[this.bankView.sort]);
    const canDrag = this.bankView.sort === 'custom' && !query;

    const grid = h('div', 'grid');
    for (const { s, i, d } of shown) {
      const el = this.itemSlot(s.id, s.qty);
      el.dataset.bank = String(i);
      el.querySelector('.q')?.remove();
      el.insertAdjacentHTML('beforeend', `<span class="q">${qtyLabel(s.qty)}</span>`);
      if (this.bankView.sort === 'value') el.insertAdjacentHTML('beforeend', `<span class="v">${qtyLabel(d.value * s.qty)}</span>`);
      el.title = `${d.name} ×${fmt(s.qty)} · ${fmt(d.value * s.qty)} coins${this.compareText(s.id)}`;
      const name = `<span class="itm">${d.name}</span>`;
      const bun = this.withdrawBundle && !!ITEMS[bundleId(s.id)];
      const as = bun ? ' <small>(bundle)</small>' : '';
      bindPress(el, () => g.withdraw(i, this.withdrawQty, bun), (x, y) => this.openMenu(x, y, `${d.name} ×${fmt(s.qty)}`, [
        { label: `Withdraw-1 ${name}${as}`, run: () => g.withdraw(i, 1, bun) },
        { label: `Withdraw-5 ${name}${as}`, run: () => g.withdraw(i, 5, bun) },
        { label: `Withdraw-10 ${name}${as}`, run: () => g.withdraw(i, 10, bun) },
        { label: `Withdraw-All ${name}${as}`, run: () => g.withdraw(i, Infinity, bun) },
        { label: `Examine ${name}`, run: () => g.examineItem(s.id) },
      ], this.compareHtml(s.id)), canDrag ? {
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
      const btn = h('button', this.withdrawQty === q ? 'on' : '', q === Infinity ? 'All' : `${q}`);
      btn.addEventListener('click', () => { this.withdrawQty = q; this.renderBank(); });
      qtys.append(btn);
    }
    const bundle = h('button', this.withdrawBundle ? 'on' : '', 'Bundle');
    bundle.title = 'Take items that don\'t stack as one bundle: one slot, sells as the item, unties in the bank';
    bundle.addEventListener('click', () => {
      this.withdrawBundle = !this.withdrawBundle;
      localStorage.setItem(BANK_BUNDLE_KEY, this.withdrawBundle ? '1' : '0');
      this.renderBank();
    });
    qtys.append(bundle);
    foot.append(qtys);
    const deps = h('div', 'bdep');
    const dep = h('button', '', `<img src="${iconUrl('tab:bag')}" alt="">${this.compact ? 'Bag' : 'Deposit bag'}`);
    dep.title = 'Deposit everything in your inventory';
    dep.addEventListener('click', () => g.depositAll());
    const depEq = h('button', '', `<img src="${iconUrl('helm:steel')}" alt="">${this.compact ? 'Worn' : 'Deposit worn'}`);
    depEq.title = 'Deposit everything you are wearing';
    depEq.addEventListener('click', () => g.depositEquipment());
    deps.append(dep, depEq);
    foot.append(deps);
    b.append(foot);
    if (canDrag && bank.length > 1) b.append(h('div', 'small bhint', 'Tip: drag items to rearrange them in "My order".'));
  }

  // ───────────────────────────── shop ─────────────────────────────

  /** Ask before a sale worth a lot of coins; otherwise sell straight away. */
  private confirmSale(coins: number, what: string, sell: () => void) {
    if (coins < SELL_CONFIRM_COINS) { sell(); return; }
    this.openMenu(window.innerWidth / 2, window.innerHeight / 2, `Sell ${what} for ${fmt(coins)} coins?`, [
      { label: 'Yes, sell', run: sell },
      { label: 'No', run: () => {} },
    ]);
  }

  private sellItem(id: string, qty: number) {
    const g = this.game;
    const n = Math.min(qty, count(g.player.inventory, id));
    if (n <= 0) return;
    this.confirmSale(g.sellQuote(id, n), `${n > 1 ? `${fmt(n)} × ` : ''}${item(id).name.toLowerCase()}`, () => g.sell(id, n));
  }

  private renderShop() {
    const g = this.game;
    const shop = g.shopOpen ? SHOPS[g.shopOpen] : undefined;
    const b = this.shop;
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
    if (!buysAny) this.shopTab = 'buy';
    const sellN = bag.filter((id) => shopBuys(shop, item(id))).length;
    for (const [t, icon, label, n] of [['buy', 'coins', 'Buy', shelf.filter((x) => x.qty > 0).length], ['sell', 'tab:bag', 'Sell', sellN]] as const) {
      if (t === 'sell' && !buysAny) continue;
      const btn = h('button', this.shopTab === t ? 'on' : '', `<img src="${iconUrl(icon)}" alt=""><span>${label}</span><i>${n}</i>`);
      btn.addEventListener('click', () => { this.shopTab = t; this.renderShop(); });
      tabs.append(btn);
    }
    b.append(tabs);

    const grid = h('div', 'grid');
    if (this.shopTab === 'buy') {
      for (const x of shelf) {
        const d = item(x.id);
        const el = this.itemSlot(x.id, x.qty);
        el.querySelector('.q')?.remove();
        el.insertAdjacentHTML('beforeend', `<span class="q">${qtyLabel(x.qty)}</span><span class="v">${qtyLabel(x.price)}</span>`);
        if (x.qty <= 0) el.classList.add('out');
        el.title = `${d.name} · ${fmt(x.price)} coins each${x.qty <= 0 ? ' · sold out' : ''}${this.compareText(x.id)}`;
        const name = `<span class="itm">${d.name}</span>`;
        bindPress(el, () => g.buy(x.id, this.shopQty), (px, py) => this.openMenu(px, py, `${d.name} · ${fmt(x.price)} coins`, [
          { label: `Buy-1 ${name}`, run: () => g.buy(x.id, 1) },
          { label: `Buy-5 ${name}`, run: () => g.buy(x.id, 5) },
          { label: `Buy-10 ${name}`, run: () => g.buy(x.id, 10) },
          { label: `Examine ${name}`, run: () => g.examineItem(x.id) },
        ], this.compareHtml(x.id)));
        grid.append(el);
      }
    } else {
      for (const id of bag) {
        const d = item(id);
        const n = count(g.player.inventory, id);
        const each = g.sellQuote(id, 1);
        const el = this.itemSlot(id, n);
        const takes = each > 0 || (d.value === 0 && d.tradeable !== false);
        if (takes) el.insertAdjacentHTML('beforeend', `<span class="v">${qtyLabel(each)}</span>`);
        else el.classList.add('no');
        if (g.isJunk(id)) el.insertAdjacentHTML('beforeend', '<span class="junk">✗</span>');
        el.title = takes ? `${d.name} · shop pays ${fmt(each)} coins` : `${d.name} · ${d.tradeable === false ? "can't be sold" : "this shop doesn't buy it"}`;
        bindPress(el, () => this.sellItem(id, this.shopQty), (px, py) => {
          const i = g.player.inventory.findIndex((s) => s?.id === id);
          if (i >= 0) this.openMenu(px, py, d.name, this.inventoryOptions(i), this.compareHtml(id));
        });
        grid.append(el);
      }
      if (!bag.length) grid.append(h('div', 'small empty', 'Your pack is empty.'));
    }
    b.append(grid);
    grid.scrollTop = scroll;

    // Footer: amount per tap + sell junk
    const foot = h('div', 'bfoot');
    const qtys = h('div', 'bqty', `<span class="small">${this.shopTab === 'buy' ? 'Buy' : 'Sell'}</span>`);
    for (const q of [1, 5, 10, Infinity]) {
      const btn = h('button', this.shopQty === q ? 'on' : '', q === Infinity ? 'All' : `${q}`);
      btn.addEventListener('click', () => { this.shopQty = q; this.renderShop(); });
      qtys.append(btn);
    }
    foot.append(qtys);
    const junk = g.junkQuote();
    const jb = h('button', 'bjunk', junk.items ? `Sell junk · <b>${fmt(junk.coins)}</b>` : 'Sell junk');
    jb.title = junk.items ? `Sell ${junk.items} junk item${junk.items === 1 ? '' : 's'} for ${fmt(junk.coins)} coins` : 'Long-press an item in your pack to mark it as junk';
    (jb as HTMLButtonElement).disabled = !junk.items;
    jb.addEventListener('click', () => this.confirmSale(junk.coins, 'all your junk', () => g.sellJunk()));
    if (buysAny) foot.append(jb);
    b.append(foot);
  }

  private bankView: { tab: 'all' | ItemCategory; sort: BankSort } = (() => {
    const view: { tab: 'all' | ItemCategory; sort: BankSort } = { tab: 'all', sort: 'custom' };
    try {
      const saved = JSON.parse(localStorage.getItem(BANK_VIEW_KEY) ?? '{}');
      if (saved.tab === 'all' || ITEM_CATEGORIES.includes(saved.tab)) view.tab = saved.tab;
      if (BANK_SORTS.includes(saved.sort)) view.sort = saved.sort;
    } catch { /* corrupt or missing: use the defaults */ }
    return view;
  })();

  private saveBankView() { localStorage.setItem(BANK_VIEW_KEY, JSON.stringify(this.bankView)); }
}
