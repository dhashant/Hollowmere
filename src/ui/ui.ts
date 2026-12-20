import { ITEM_CATEGORIES, item, type ItemCategory, type ItemDef } from '../data/items';
import { runCommand } from '../game/debug';
import type { Game } from '../game/game';
import type { TierState } from '../game/trees';
import type { Skill } from '../game/skills';
import { iconUrl } from '../render/icons';
import type { Renderer } from '../render/renderer';
import { Controls } from './controls';
import { bindPress, h, isDragging, qtyLabel } from './dom';
import { joystickEnabled, saveJoystick } from './options';
import { type Tab, type MenuOption, type UICallbacks, TRACKER_KEY, BANK_VIEW_KEY, BANK_BUNDLE_KEY, HIDE_DONE_KEY, QUEST_VIEW_KEY, BOOK_VIEW_KEY, BOOK_CATEGORY_KEY, QUEST_VIEWS, type QuestView, BOOK_VIEWS, type BookView, type BookCategory, BANK_SORTS, type BankSort, isBookCategory } from './panels/shared';
import * as hud from './panels/hud';
import * as tracker from './panels/tracker';
import * as inventory from './panels/inventory';
import * as skills from './panels/skills';
import * as abilities from './panels/abilities';
import * as quests from './panels/quests';
import * as journal from './panels/journal';
import * as book from './panels/book';
import * as settings from './panels/settings';
import * as dialogue from './panels/dialogue';
import * as bank from './panels/bank';
import * as shop from './panels/shop';
import type { CodexState } from './panels/codexModel';
export * from './panels/shared';

export class UI {
  tab: Tab = 'inv';
  panelOpen: boolean;
  /** Inventory slot selected with "Use". */
  selectedSlot: number | null = null;
  journalQuest: string | null = null;
  skillInfo: Skill | null = null;
  withdrawQty = 1;
  withdrawBundle = localStorage.getItem(BANK_BUNDLE_KEY) === '1';
  /** How many a tap buys or sells in the shop screen. */
  shopQty = 1;
  shopTab: 'buy' | 'sell' = 'buy';
  readonly controls: Controls;

  hover = h('div');
  cogBtn: HTMLElement | null = null;
  /** Black overlay for moving between maps: fades out while a trip is pending, back in on arrival. */
  fade = h('div');
  wmTitle = h('div', 'title');
  seenMapSeq = -1;
  orbHp = h('div', 'orb hp');
  orbDev = h('div', 'orb dev');
  orbRun = h('div', 'orb run');
  minimap = document.createElement('canvas');
  worldMap = document.createElement('div');
  chat = h('div');
  xpdrops = h('div');
  tabbar = h('div', 'box');
  panel = h('div', 'box');
  dialogue = h('div', 'box hidden');
  journal = h('div', 'box modal hidden');
  guide = h('div', 'box modal hidden');
  bank = h('div', 'box modal hidden');
  shop = h('div', 'box modal hidden');
  menuEl = h('div', 'box hidden');
  useHint = h('div', 'box');
  consoleEl = h('div', 'box hidden');
  tracker = h('div', 'hidden');
  xpBar = h('div', 'box');
  xpBarSkill: Skill | null = null;
  xpBarLevel = 0;
  xpBarShownAt = 0;
  xpBarHide = 0;
  xpBarUp = -1e9;
  trackerKey = '';
  trackerFolded = localStorage.getItem(TRACKER_KEY) === '1';
  hideDoneQuests = localStorage.getItem(HIDE_DONE_KEY) === '1';
  questView: QuestView = (QUEST_VIEWS as readonly string[]).includes(localStorage.getItem(QUEST_VIEW_KEY) ?? '') ? localStorage.getItem(QUEST_VIEW_KEY) as QuestView : 'list';
  bookView: BookView = (BOOK_VIEWS as readonly string[]).includes(localStorage.getItem(BOOK_VIEW_KEY) ?? '') ? localStorage.getItem(BOOK_VIEW_KEY) as BookView : 'bestiary';
  bookCategory: BookCategory = (() => {
    const saved = localStorage.getItem(BOOK_CATEGORY_KEY);
    return isBookCategory(saved) ? saved : saved === 'gear' ? 'all-gear' : 'melee-weapons';
  })();
  bookItem: string | null = null;
  /** The entry open in a Compendium codex grid (kept here, not in the DOM, so panel refreshes keep it). */
  codexOpen: { key: string; id: string } | null = null;
  /** The choices made in each codex grid (region, filters, sort, folded regions). */
  codexStates: Record<string, CodexState> = {};
  bookItemReturn: BookView = 'catalogue';

  seenVersion = -1;
  seenMsgSeq = -1;
  seenDialogue = '';
  seenBank = false;
  seenShop: string | null = null;
  orbCache = '';
  // Typewriter state
  typeFull = '';
  typeShown = 0;
  typeEl: HTMLElement | null = null;
  lastFrame = performance.now();
  /** A boss fight is on: its health bar takes the top of the screen, so the XP bar moves below it. */
  bossOn = false;

  constructor(readonly root: HTMLElement, readonly game: Game, readonly renderer: Renderer, readonly cb: UICallbacks) {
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

  build() {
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

  onKey(e: KeyboardEvent) {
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
  bindWorldMapGestures(cv: HTMLCanvasElement) {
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

  updateTabButtons() {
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

  placeMenu(x: number, y: number) {
    const m = this.menuEl;
    m.classList.remove('hidden');
    const r = m.getBoundingClientRect();
    m.style.left = `${Math.max(4, Math.min(window.innerWidth - r.width - 4, x - r.width / 2))}px`;
    m.style.top = `${Math.max(4, Math.min(window.innerHeight - r.height - 4, y - 10))}px`;
  }

  /** The XP lamp's skill picker: every skill with its level and the XP the lamp would give. */
  openLampPicker(i: number) { return inventory.openLampPicker(this, i); }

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

  selectSlot(i: number) {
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

  updateOrbs() {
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
  showChoice() { return hud.showChoice(this); }

  spawnXpDrop(d: { skill: Skill; amount: number }) { return hud.spawnXpDrop(this, d); }

  /**
   * The XP bar (top centre): the skill you just trained, its level, and how far it is to the next.
   * Combat also gives Vitality xp on the same hit; the bar sticks with the main skill.
   */
  showXpBar(skill: Skill) { return hud.showXpBar(this, skill); }

  renderChat() { return hud.renderChat(this); }

  // ───────────────────────────── panel ─────────────────────────────

  /** The same header on every tab: icon, title and a small info pill on the right. */
  panelHead(root: HTMLElement, title: string, icon: string, meta = '') {
    root.append(h('header', 'phead', `<img src="${iconUrl(icon)}" alt=""><span class="pt">${title}</span>${meta ? `<span class="pm">${meta}</span>` : ''}`));
  }

  /** Which page of the panel is showing: the tab, and the view or entry open inside it. */
  private panelPage(): string {
    return [this.tab, this.questView, this.bookView, this.bookItem, this.bookCategory, this.codexOpen?.key, this.codexOpen?.id].join('|');
  }

  private lastPage = '';

  renderPanel() {
    if (!this.panelOpen) return;
    const p = this.panel;
    // A refresh (every hit taken in a fight bumps uiVersion) must not move the page: keep the scroll
    // position while the tab, view and open entry are the same.
    const page = this.panelPage();
    const keep = page === this.lastPage ? p.scrollTop : 0;
    this.lastPage = page;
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
    if (keep) p.scrollTop = keep;
  }

  // ─── comparing gear ───


  gearChanges(id: string) { return inventory.gearChanges(this, id); }

  /** Comparison block for an item's long-press menu: stat changes against what's worn now. '' if it can't be worn. */
  compareHtml(id: string): string { return inventory.compareHtml(this, id); }

  /** "Used in" for the long-press menu: what an item is made into, at most four lines. */
  usedInHtml(id: string): string { return inventory.usedInHtml(this, id); }

  /** The same comparison as plain text, for hover tooltips. */
  compareText(id: string): string { return inventory.compareText(this, id); }

  itemSlot(id: string | null, qty: number, cls = 'slot') {
    const el = h('div', cls);
    if (id) {
      el.innerHTML = `<img class="px" src="${iconUrl(item(id).icon)}" alt="">${item(id).stackable || qty > 1 ? `<span class="q">${qtyLabel(qty)}</span>` : ''}`;
      el.title = item(id).name + this.compareText(id);
    }
    return el;
  }

  renderInventory(root: HTMLElement) { return inventory.renderInventory(this, root); }

  inventoryOptions(i: number): MenuOption[] { return inventory.inventoryOptions(this, i); }

  inventoryTap(i: number) { return inventory.inventoryTap(this, i); }

  /** Dev helper (?qview=trees): choose the Quests tab's view. */
  setQuestView(v: string) {
    if (!(QUEST_VIEWS as readonly string[]).includes(v)) return;
    this.questView = v as QuestView;
    this.renderPanel();
  }

  /** Dev helper (?codex=bestiary or ?codex=bestiary/wolf): open a Compendium codex, and one of its entries. */
  openCodex(spec: string) {
    const [view, id] = spec.split('/');
    if (!(BOOK_VIEWS as readonly string[]).includes(view)) return;
    this.bookView = view as BookView;
    this.bookItem = null;
    this.codexOpen = id ? { key: view, id } : null;
    this.selectTab('compendium', true);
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

  inventoryMenu(i: number, x: number, y: number) { return inventory.inventoryMenu(this, i, x, y); }

  renderEquipment(root: HTMLElement) { return inventory.renderEquipment(this, root); }

  renderSkills(root: HTMLElement) { return skills.renderSkills(this, root); }

  // ─── skill guide ───

  openGuide(s: Skill) { return skills.openGuide(this, s); }

  closeGuide() { return skills.closeGuide(this); }

  renderGuide() { return skills.renderGuide(this); }

  /** The fighting style (which skill hits train) and auto retaliate, under the worn gear. */
  renderCombatStyle(root: HTMLElement) { return abilities.renderCombatStyle(this, root); }

  // ─── magic and devotion ───

  /** A grid tile for a spell or blessing: icon, name and a small line; faded with its level when locked. */
  abilityTile(icon: string, name: string, line: string, opts: { on: boolean; locked: boolean; level: number; fav?: boolean }) { return abilities.abilityTile(this, icon, name, line, opts); }

  renderMagic(root: HTMLElement) { return abilities.renderMagic(this, root); }

  renderDevotion(root: HTMLElement) { return abilities.renderDevotion(this, root); }

  // ─── quests ───

  questState(id: string): 0 | 1 | 2 { return tracker.questState(this, id); }

  /** A small Track / Tracking toggle that pins a quest to the on-screen tracker (`compact`: a round + / ✓ for list cards). */
  trackButton(id: string, compact = false) { return tracker.trackButton(this, id, compact); }

  /** The step to show for a quest: its latest journal entry, or how to start it. */
  questStep(id: string): string { return tracker.questStep(this, id); }

  /** The tracker's short objective: the stage's marker labels (with running counts), else the journal's first sentence. */
  questObjective(id: string): string { return tracker.questObjective(this, id); }

  /** One line of progress for a quest's current task ("Grain 3/6", "Places 5/8"), or ''. */
  taskLine(id: string): string { return tracker.taskLine(this, id); }

  /** On-screen tracker (top left): the pinned quests and what to do next in each. */
  renderTracker() { return tracker.renderTracker(this); }

  renderQuests(root: HTMLElement) { return quests.renderQuests(this, root); }

  renderCompendium(root: HTMLElement) { return book.renderCompendium(this, root); }

  renderBestiary(root: HTMLElement) { return book.renderBestiary(this, root); }

  renderItemCatalogue(root: HTMLElement) { return book.renderItemCatalogue(this, root); }

  renderBookItemGrid(root: HTMLElement, defs: ItemDef[], showCollectionCount = false) { return book.renderBookItemGrid(this, root, defs, showCollectionCount); }

  renderBookItemPage(root: HTMLElement, id: string) { return book.renderBookItemPage(this, root, id); }

  renderKnownUses(id: string): string { return book.renderKnownUses(this, id); }

  renderWornDetails(id: string): string { return book.renderWornDetails(this, id); }

  renderCollectionLog(root: HTMLElement) { return book.renderCollectionLog(this, root); }

  renderQuestList(root: HTMLElement) { return quests.renderQuestList(this, root); }

  /** One row per tree (and one for the story): its icon, a pip per tier and how many are done. */
  renderTreeList(root: HTMLElement) { return quests.renderTreeList(this, root); }

  chapterState(n: number): TierState { return quests.chapterState(this, n); }

  renderLoreList(root: HTMLElement) { return quests.renderLoreList(this, root); }

  openJournal(id: string) { return journal.openJournal(this, id); }

  closeJournal() { return journal.closeJournal(this); }

  /** The journal's header: a title, a meta line, an optional Track button and the close button. */
  journalHead(title: string, meta: string, track?: string) { return journal.journalHead(this, title, meta, track); }

  /** Needs as a checklist: ✓ met, ○ not yet. */
  needList(needs: { text: string; ok: boolean }[]) { return journal.needList(this, needs); }

  /** A tree's tiers (or the story's chapters): name once built, label, state and needs. */
  renderTreeJournal(key: string) { return journal.renderTreeJournal(this, key); }

  /** A lore set: the pieces found, in order, with gaps for the missing ones. */
  renderLoreJournal(setId: string) { return journal.renderLoreJournal(this, setId); }

  renderJournal() { return journal.renderJournal(this); }

  renderSettings(root: HTMLElement) { return settings.renderSettings(this, root); }

  // ───────────────────────────── dialogue ─────────────────────────────

  renderDialogue() { return dialogue.renderDialogue(this); }

  tickTypewriter(dt: number) { return dialogue.tickTypewriter(this, dt); }

  // ───────────────────────────── bank ─────────────────────────────

  /** The header (with the search box) is built once and kept, so typing a search isn't interrupted. */
  bankHead: { el: HTMLElement; title: HTMLElement; search: HTMLInputElement } | null = null;

  renderBank() { return bank.renderBank(this); }

  // ───────────────────────────── shop ─────────────────────────────

  /** Ask before a sale worth a lot of coins; otherwise sell straight away. */
  confirmSale(coins: number, what: string, sell: () => void) { return bank.confirmSale(this, coins, what, sell); }

  sellItem(id: string, qty: number) { return bank.sellItem(this, id, qty); }

  renderShop() { return shop.renderShop(this); }

  bankView: { tab: 'all' | ItemCategory; sort: BankSort } = (() => {
    const view: { tab: 'all' | ItemCategory; sort: BankSort } = { tab: 'all', sort: 'custom' };
    try {
      const saved = JSON.parse(localStorage.getItem(BANK_VIEW_KEY) ?? '{}');
      if (saved.tab === 'all' || ITEM_CATEGORIES.includes(saved.tab)) view.tab = saved.tab;
      if (BANK_SORTS.includes(saved.sort)) view.sort = saved.sort;
    } catch { /* corrupt or missing: use the defaults */ }
    return view;
  })();

  saveBankView() { localStorage.setItem(BANK_VIEW_KEY, JSON.stringify(this.bankView)); }
}
