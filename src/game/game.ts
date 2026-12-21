import { AUTOSAVE_TICKS } from '../core/constants';
import { mulberry32, type Rng } from '../core/rng';
import { EQUIP_SLOTS, item, type EquipSlot } from '../data/items';
import type { MapData, MapLink, RouteStop } from '../data/maps/builder';
import { NPCS, type BossSetup, type BossType, type DropTable } from '../data/npcs';
import { BLESSING } from '../data/magic';
import type { ResourceDef } from '../data/objects';
import { QUESTS } from '../data/quests';
import type { Recipe } from '../data/recipes';
import { ZERO_BONUSES, addBonuses, type Affinity, type AttackMode, type Bonuses, type Combatant, type DamageType } from './combat';
import { BILL_REACH, REACHES, ROD_SPEED, familyOfIcon, hitType, type WeaponFamily } from '../data/weapons';
import type { SoundCue } from './sound';
import type { ActiveDialogue, DialogueNode, DialogueOption, QuestDef, QuestEvent, QuestPlace, QuestTask } from './dialogue';
import { Npc, Player, type BestiaryEntry, type GroundItem, type Mob, type PlayerAction, type Projectile, type WorldObject } from './entities';
import { emptyInventory, remove, type Stack } from './inventory';
import type { Pt } from './pathfinding';
import { SKILLS, SKILL_NAMES, combatLevel, levelForXp, xpForLevel, type Skill } from './skills';
import { RESTOCK_TICKS, restock } from './shop';
import { World } from './world';
import { makeCritters, tickCritters, type Critter } from './critters';
import { type MessageKind, type GameMessage, type XpDrop, MAX_MESSAGES, MAX_XP_DROPS, type HitQuality, type PendingHit, type Area } from './systems/shared';
import * as maps from './systems/maps';
import * as discovery from './systems/discovery';
import * as quests from './systems/quests';
import * as equipment from './systems/equipment';
import * as inventory from './systems/inventory';
import * as bank from './systems/bank';
import * as shops from './systems/shops';
import * as delving from './systems/delving';
import * as warren from './systems/warren';
import * as talk from './systems/talk';
import * as movement from './systems/movement';
import * as objects from './systems/objects';
import * as crafting from './systems/crafting';
import * as fighting from './systems/fighting';
import * as fort from './systems/fort';
import * as shards from './systems/shards';
import { SPECIAL_REGEN } from './systems/fighting';
import * as npcai from './systems/npcai';
import * as bosses from './systems/bosses';
import * as death from './systems/death';
export * from './systems/shared';

export class Game {
  readonly player = new Player(0, 0);
  /** Every map visited this session, by id. */
  areas = new Map<string, Area>();
  area: Area;
  /** The map the game was created with (Saltmarrow): where the player respawns. */
  readonly homeMap: string;
  /** A trip to another map, which happens on the tick `at` (the UI fades out meanwhile). */
  travel: { to: string; x: number; y: number; at: number } | null = null;
  /** Counts map changes; the UI fades back in when it changes. */
  mapSeq = 0;
  tickCount = 0;
  messages: GameMessage[] = [];
  /** Count of every message ever sent; the UI compares it to spot new ones, even once old ones scroll off. */
  messageSeq = 0;
  xpDrops: XpDrop[] = [];
  soundEvents: SoundCue[] = [];
  straightShot = false;
  /** The next melee hit is a Downright Blow (S16d, learned in *The Old Forms*). */
  specialArmed = false;
  dialogue: ActiveDialogue | null = null;
  bankOpen = false;
  /** Id of the open shop, or null. */
  shopOpen: string | null = null;
  /** Market stalls that caught the player stealing, by shop id: the tick their ban ends (not saved). */
  stallBans: Record<string, number> = {};
  /** What each shop holds now, by item id (created from its normal stock on first visit). */
  shopStock: Record<string, Record<string, number>> = {};
  /** Arrows and spells in flight (drawn by the renderer). */
  projectiles: Projectile[] = [];
  pendingHits: PendingHit[] = [];
  /** A "what would you like to make?" choice for the UI to show; it clears it once shown. */
  choice: { title: string; recipes: Recipe[]; obj?: WorldObject; cook?: string[] } | null = null;
  /** The raw food last chosen at a range: Cook goes straight to it while you have some (not saved). */
  lastCook: string | null = null;
  /** Bumped whenever something the side panel shows changes. */
  uiVersion = 0;
  onSave: (() => void) | null = null;
  rng: Rng;
  /** Critters and townsfolk's chatter draw from their own numbers, so the game's stay as seeded. */
  ambientRng: Rng;
  groundUid = 1;

  constructor(map: MapData, seed = Date.now()) {
    this.rng = mulberry32(seed);
    this.ambientRng = mulberry32(seed ^ 0x5eed);
    this.homeMap = map.id;
    this.area = this.makeArea(map);
    this.areas.set(map.id, this.area);
    const p = this.player;
    for (const s of SKILLS) p.xp[s] = 0;
    p.xp.vitality = xpForLevel(10);
    this.recalcLevels();
    p.curHp = p.maxHp;
    p.devPoints = p.levels.devotion;
    p.inventory = emptyInventory();
    this.teleport(map.playerStart.x, map.playerStart.y);
  }

  // ───────────────────────────── maps ─────────────────────────────

  get map(): MapData { return this.area.map; }
  get world(): World { return this.area.world; }
  get npcs(): Npc[] { return this.area.npcs; }
  /** The map's critters (docs/10 §4.1): scenery that moves, never saved. */
  get critters(): Critter[] { return this.area.critters; }
  get groundItems(): GroundItem[] { return this.area.groundItems; }
  set groundItems(v: GroundItem[]) { this.area.groundItems = v; }

  makeArea(map: MapData): Area {
    const world = new World(map);
    const npcs: Npc[] = [];
    for (const s of map.spawns) {
      const def = NPCS[s.npc];
      if (!def) throw new Error(`Unknown npc ${s.npc}`);
      const n = new Npc(def, world.walkable(s.x, s.y) ? s : world.nearestFree(s.x, s.y));
      if (s.route) n.route = s.route;
      n.packId = s.packId ?? null;
      n.wanderArea = s.wanderArea ?? null;
      npcs.push(n);
    }
    return { map, world, npcs, groundItems: [], critters: makeCritters(map) };
  }

  /** A map's state, built on first visit. Null for an unknown id. */
  areaFor(id: string): Area | null { return maps.areaFor(this, id); }

  /** Move to another map now (no fade). The player lands on (x, y), or the nearest free tile. */
  enterMap(id: string, x: number, y: number): boolean { return maps.enterMap(this, id, x, y); }

  /** Start a trip to another map: it happens next tick, so the screen has time to fade out. */
  startTravel(to: string, x: number, y: number, text?: string) { return maps.startTravel(this, to, x, y, text); }

  /** The link of a kind on a tile of the current map, if any. */
  linkAt(x: number, y: number, kind: MapLink['kind']): MapLink | undefined { return maps.linkAt(this, x, y, kind); }

  // ───────────────────────────── helpers ─────────────────────────────

  message(text: string, kind: MessageKind = 'game') {
    this.messages.push({ text, kind, tick: this.tickCount });
    this.messageSeq++;
    if (this.messages.length > MAX_MESSAGES) this.messages.shift();
    if (kind === 'warn') this.sound('error');
  }

  sound(cue: SoundCue) {
    this.soundEvents.push(cue);
    if (this.soundEvents.length > 64) this.soundEvents.shift();
  }

  rngPick<T>(arr: T[]): T { return arr[Math.floor(this.rng() * arr.length)]; }
  touch() {
    this.discoverOwnedItems();
    this.uiVersion++;
  }

  discoverOwnedItems() { return discovery.discoverOwnedItems(this); }

  markItemSeen(id: string) { return discovery.markItemSeen(this, id); }

  markItemUsed(id: string) { return discovery.markItemUsed(this, id); }

  /** Record a source the player has encountered, or been told about, for the Commonplace Book. */
  recordItemSource(id: string, source: string, told = false) { return discovery.recordItemSource(this, id, source, told); }

  recordCreatureSeen(n: Npc): BestiaryEntry | null { return discovery.recordCreatureSeen(this, n); }

  recordCombatAttempt(n: Npc, types: Affinity[], quality?: HitQuality, discoveredType?: Affinity) { return discovery.recordCombatAttempt(this, n, types, quality, discoveredType); }

  playerHitTypes(): Affinity[] { return discovery.playerHitTypes(this); }

  discoveredAffinityType(n: Npc, quality: HitQuality): Affinity { return discovery.discoveredAffinityType(this, n, quality); }

  playerHitQuality(n: Npc): HitQuality | undefined { return discovery.playerHitQuality(this, n); }

  noteNpcDrops(n: Npc, drops: Stack[]) { return discovery.noteNpcDrops(this, n, drops); }

  recalcLevels() {
    for (const s of SKILLS) this.player.levels[s] = levelForXp(this.player.xp[s]);
  }

  get combatLevel() { return combatLevel(this.player.levels); }

  addXp(skill: Skill, amount: number) {
    if (amount <= 0) return;
    const p = this.player;
    const before = p.levels[skill];
    p.xp[skill] = Math.min(200_000_000, p.xp[skill] + amount);
    p.levels[skill] = levelForXp(p.xp[skill]);
    this.xpDrops.push({ skill, amount });
    this.sound('xp');
    if (this.xpDrops.length > MAX_XP_DROPS) this.xpDrops.shift();
    if (p.levels[skill] > before) {
      this.sound('level');
      if (skill === 'vitality') p.curHp += p.levels[skill] - before;
      if (skill === 'devotion') p.devPoints += p.levels[skill] - before;
      this.message(`Congratulations, your ${SKILL_NAMES[skill]} level is now ${p.levels[skill]}!`, 'level');
    }
    this.touch();
  }

  teleport(x: number, y: number) { return maps.teleport(this, x, y); }

  giveItem(id: string, qty = 1) { return inventory.giveItem(this, id, qty); }
  standing(id: string) { return delving.standing(this, id); }
  addStanding(id: string, n: number) { return delving.addStanding(this, id, n); }
  stowOre(id: string) { return delving.stowOre(this, id); }

  takeItem(id: string, qty = 1) { remove(this.player.inventory, id, qty); this.touch(); }

  /** The camp sawyer turns one log into one plank, using the slot freed by the log. */
  sawPlank() { return inventory.sawPlank(this); }

  /** How many the player owns anywhere: bag, bank and worn (including the ammo stack). */
  owned(id: string): number { return inventory.owned(this, id); }

  /** True if the player still owns both starter gathering tools somewhere (teachers only replace lost ones). */
  hasAnyTool() { return inventory.hasAnyTool(this); }

  dropGround(x: number, y: number, id: string, qty: number) { return inventory.dropGround(this, x, y, id, qty); }

  // ───────────────────────────── quests ─────────────────────────────

  questStage(id: string) { return this.player.quests[id] ?? 0; }
  setQuestStage(id: string, stage: number) { return quests.setQuestStage(this, id, stage); }

  isTracked(id: string) { return this.player.trackedQuests.includes(id); }

  /** Pin a quest to the on-screen tracker, or unpin it. */
  toggleTrack(id: string) { return quests.toggleTrack(this, id); }
  questVar(id: string, key: string) { return this.player.questVars[id]?.[key] ?? 0; }
  incQuestVar(id: string, key: string) { return quests.incQuestVar(this, id, key); }
  completeQuest(id: string, rewards: () => void) { return quests.completeQuest(this, id, rewards); }
  /** Tell every quest about something the player did. */
  emit(ev: QuestEvent) { return quests.emit(this, ev); }
  setQuestVar(id: string, key: string, v: number) { return quests.setQuestVar(this, id, key, v); }

  /** Ask every quest's hook in turn; true as soon as one handles it. */
  questHook(fn: (q: QuestDef) => boolean | undefined): boolean { return quests.questHook(this, fn); }

  /** An item's own action from the bag menu (`ItemDef.use`: Hum, Read...). */
  useItem(slot: number) { return inventory.useItem(this, slot); }

  /**
   * Bring the current map in line with the quests: add the quest NPCs that should be here, take
   * away the ones that shouldn't, and let each quest mark the world (lit posts, a tied sheaf).
   */
  syncQuestWorld() { return quests.syncQuestWorld(this); }

  /** The object of a kind on a tile of the current map, if any. */
  objAt(x: number, y: number): WorldObject | undefined { return this.world.objectAt(x, y) ?? undefined; }

  // ─── quest helpers: visit, talk and bring tasks (docs/08 system 8) ───

  /** The task at a quest's current stage, if it has one. */
  questTask(id: string): QuestTask | undefined { return QUESTS[id]?.tasks?.[this.questStage(id)]; }

  /** The parts of a quest's current task: what each is, how many you have and how many it needs. */
  taskProgress(id: string): { label: string; have: number; need: number }[] { return quests.taskProgress(this, id); }

  /** Places a quest's visit task still wants you to go to. */
  placesLeft(id: string): QuestPlace[] { return quests.placesLeft(this, id); }

  /** NPCs a quest's talk task still wants you to talk to. */
  talksLeft(id: string): string[] { return quests.talksLeft(this, id); }

  /** Quests started and not finished. */
  activeQuests() { return quests.activeQuests(this); }

  /** Visit tasks: tick off any place the player has come near. */
  checkVisits() { return quests.checkVisits(this); }

  /** Quests whose talk task moved on during the current conversation (reported when it ends). */
  talkedFor = new Set<string>();

  /** Talk tasks: note who the player is talking to. The stage moves on when the conversation ends. */
  noteTalk(npcId: string) { return quests.noteTalk(this, npcId); }

  finishTalks() { return quests.finishTalks(this); }

  /** Whether the items for a quest's bring task are all in the bag. */
  canHandIn(id: string) { return quests.canHandIn(this, id); }

  /**
   * Hand over a bring task's items and move the quest on. Returns false if something is missing.
   * A final hand-in (`next` is the quest's last stage) leaves the stage alone: the dialogue then
   * calls `completeQuest`, which gives the rewards.
   */
  handIn(id: string): boolean { return quests.handIn(this, id); }

  /**
   * Map markers: where to go next in each tracked quest, and where each quest you could start now
   * begins (`start`, drawn as a lighter badge). Untracked quests and finished parts show nothing.
   */
  questMarkers(): { quest: string; x: number; y: number; label: string; start?: boolean }[] { return quests.questMarkers(this); }

  // ─── exploration (the world map's fog) ───

  /** Mark the fog cells around the player as seen, on maps with fog. */
  explore() { return maps.explore(this); }

  /** Whether the whole of a map is charted (no fog): maps without fog, or charted by Fen. */
  charted(mapId = this.map.id) { return maps.charted(this, mapId); }

  /** Whether the player has seen this tile of the current map (for the world map's fog). */
  seen(x: number, y: number) { return maps.seen(this, x, y); }

  get renown() {
    return Object.values(QUESTS).reduce((n, q) => n + (this.questStage(q.id) >= q.completeStage ? q.renown : 0), 0);
  }

  // ───────────────────────────── equipment ─────────────────────────────

  get bonuses(): Bonuses {
    let b = ZERO_BONUSES;
    for (const slot of EQUIP_SLOTS) {
      const id = this.player.equipment[slot];
      if (id) b = addBonuses(b, item(id).equip?.bonuses ?? {});
    }
    return b;
  }

  /** The worn weapon's family (docs/03 §1.3): how it fights. No weapon is a fist. */
  get weaponFamily(): WeaponFamily {
    const w = this.player.equipment.weapon;
    return familyOfIcon(w ? item(w).icon : undefined);
  }

  get attackSpeed(): number {
    if (this.player.spell) return this.weaponFamily === 'wand' ? ROD_SPEED : 5;
    const w = this.player.equipment.weapon;
    return (w && item(w).equip?.speed) || 4;
  }

  /** Tiles away the player can attack from: bows and spells reach, a bill two tiles in a line, other melee one. */
  get attackRange(): number {
    if (this.player.spell) return 8;
    if (REACHES(this.weaponFamily)) return BILL_REACH;
    const w = this.player.equipment.weapon;
    return (w && item(w).equip?.range) || 1;
  }

  get attackMode(): AttackMode {
    if (this.player.spell) return 'magic';
    const f = this.weaponFamily;
    return f === 'bow' || f === 'longbow' || f === 'crossbow' || f === 'sling' ? 'ranged' : 'melee';
  }

  /** The type of hit the player deals now: the weapon's style for melee, ranged or magic otherwise. */
  get hitType(): DamageType {
    const mode = this.attackMode;
    return mode === 'melee' ? hitType(this.weaponFamily, this.player.style) : mode;
  }

  equip(slotIndex: number) { return equipment.equip(this, slotIndex); }

  unequip(slot: EquipSlot) { return equipment.unequip(this, slot); }

  setSpell(id: string | null) { return equipment.setSpell(this, id); }

  toggleBlessing(id: string) { return equipment.toggleBlessing(this, id); }

  /** Ticks until Lantern's Return can be cast again (0 = ready). */
  get homeTpWait(): number { return Math.max(0, this.player.homeTpAt - this.tickCount); }

  /**
   * Lantern's Return (docs/08 system 7): home to where you respawn (Brindlewick's chapel once you've
   * been there), free, once every 20 minutes. Not in the middle of a fight.
   */
  homeTeleport() { return equipment.homeTeleport(this); }

  /** How many times the player's glyphs (in the bag) let them cast a spell. */
  castsLeft(id: string): number { return equipment.castsLeft(this, id); }

  /** Devotion points drained per tick by the active blessings. */
  get blessingDrain(): number {
    return this.player.blessings.reduce((s, id) => s + BLESSING[id].drain, 0);
  }

  /** Add or remove a blessing from the favourites that `quickBless` toggles together. */
  toggleFavourite(id: string) { return equipment.toggleFavourite(this, id); }

  /** Favourites on or off in one go: off if any are active, otherwise on (those your level allows). */
  quickBless() { return equipment.quickBless(this); }

  /** A level with active blessings applied: +5% means at least +1, so they help from level 1. */
  blessed(level: number, stat: 'atk' | 'str' | 'def'): number { return equipment.blessed(this, level, stat); }

  // ───────────────────────────── inventory actions ─────────────────────────────

  eat(slotIndex: number) { return equipment.eat(this, slotIndex); }

  /** The XP a lamp would give in a skill: `perLevel` × the skill's level, at least `min`. */
  lampXp(itemId: string, skill: Skill): number { return equipment.lampXp(this, itemId, skill); }

  /** Rub an XP lamp: it's used up and its XP goes to the chosen skill. */
  rubLamp(slotIndex: number, skill: Skill) { return equipment.rubLamp(this, slotIndex, skill); }

  /** Add an old-text piece to the lore journal (once). */
  addLore(id: string) { return discovery.addLore(this, id); }

  drop(slotIndex: number) { return inventory.drop(this, slotIndex); }

  /** Drop every item marked as junk from the bag. Returns how many were dropped. */
  dropJunk(): number { return inventory.dropJunk(this); }

  examineItem(id: string) { return inventory.examineItem(this, id); }

  /** Drag-and-drop in the inventory: swap two slots (either may be empty). */
  swapInventory(a: number, b: number) { return inventory.swapInventory(this, a, b); }

  /** Drag-and-drop in the bank: move an item to a new position, shifting the others along. */
  moveBankItem(from: number, to: number) { return bank.moveBankItem(this, from, to); }

  // ───────────────────────────── bank ─────────────────────────────

  deposit(slotIndex: number, all = true) { return bank.deposit(this, slotIndex, all); }

  depositAll() { return bank.depositAll(this); }

  /** Bank everything you're wearing. */
  depositEquipment() { return bank.depositEquipment(this); }

  /** Take up to `qty` of a bank slot. With `bundle`, items that don't stack come out as one bundle. */
  withdraw(bankIndex: number, qty: number, bundle = false) { return bank.withdraw(this, bankIndex, qty, bundle); }

  // ───────────────────────────── shops ─────────────────────────────

  /** A shop's normal stock as a lookup. */
  shopBase(id: string): Record<string, number> { return shops.shopBase(this, id); }

  /** What a shop holds now (filled from its normal stock the first time it's asked for). */
  shopHeld(id: string): Record<string, number> { return shops.shopHeld(this, id); }

  /** The shop's shelf, normal stock first and then anything the player sold it. */
  shopShelf(id: string): { id: string; qty: number; price: number }[] { return shops.shopShelf(this, id); }

  openShop(id: string) { return shops.openShop(this, id); }

  openBank() { return bank.openBank(this); }

  closeShop() { this.shopOpen = null; this.touch(); }

  /** What the open shop would pay for `qty` of an item from the bag right now (0 if it won't buy it). */
  sellQuote(itemId: string, qty: number): number { return shops.sellQuote(this, itemId, qty); }

  /** Buy up to `qty` from the open shop, one at a time while coins, stock and bag space last. */
  buy(itemId: string, qty: number): number { return shops.buy(this, itemId, qty); }

  /** Sell up to `qty` of an item from the bag to the open shop. Returns coins earned. */
  sell(itemId: string, qty: number): number { return shops.sell(this, itemId, qty); }

  /** Junk in the bag that the open shop will take, and what it would pay for all of it. */
  junkQuote(): { items: number; coins: number } { return shops.junkQuote(this); }

  /** Sell every item marked as junk that the open shop buys. */
  sellJunk(): number { return shops.sellJunk(this); }

  isJunk(id: string) { return this.player.junk.includes(id); }
  toggleJunk(id: string) { return shops.toggleJunk(this, id); }

  /** Using an item on a shopkeeper sells all of it in the bag, unless it's worth a lot (then the shop opens to confirm). */
  useItemOnNpc(itemId: string, n: Npc) { return inventory.useItemOnNpc(this, itemId, n); }

  // ───────────────────────────── input → intents ─────────────────────────────

  /** Walk to a tile (clears any current action). */
  walkTo(x: number, y: number) { return movement.walkTo(this, x, y); }

  interact(action: PlayerAction) { return movement.interact(this, action); }

  /**
   * What the action button would do right now: the nearest interactable thing, preferring the
   * tile the player is facing. Ground items under the player come first.
   */
  contextAction(): { label: string; action: PlayerAction } | null { return movement.contextAction(this); }

  cancelActions() { return movement.cancelActions(this); }

  examineObject(o: WorldObject) { this.message(o.def.examine); }
  examineCritter(c: Critter) { return talk.examineCritter(this, c); }
  examineNpc(n: Npc) { return talk.examineNpc(this, n); }

  bossGuidance(type: BossType, secondary?: BossType, setup?: BossSetup): string { return talk.bossGuidance(this, type, secondary, setup); }

  // ───────────────────────────── dialogue ─────────────────────────────

  startDialogue(npc: Npc) { return talk.startDialogue(this, npc); }

  showNode(d: ActiveDialogue) { return talk.showNode(this, d); }

  get dialogueNode(): DialogueNode | null {
    return this.dialogue ? this.dialogue.def.nodes[this.dialogue.nodeId] : null;
  }

  dialogueText(): string { return talk.dialogueText(this); }

  /** The options the player can pick now, with their text worked out. */
  dialogueOptions(): (DialogueOption & { text: string })[] { return talk.dialogueOptions(this); }

  /** Continue (no options) or choose an option index. */
  advanceDialogue(optionIndex?: number) { return talk.advanceDialogue(this, optionIndex); }

  endDialogue() { return talk.endDialogue(this); }

  // ───────────────────────────── tick ─────────────────────────────

  tick() {
    this.tickCount++;
    if (this.travel && this.tickCount >= this.travel.at) { const tr = this.travel; this.enterMap(tr.to, tr.x, tr.y); }
    const p = this.player;
    p.px = p.x; p.py = p.y;
    for (const n of this.npcs) { n.px = n.x; n.py = n.y; }

    this.landProjectiles();
    if (!this.travel) {
      this.processPlayer();
      this.checkBossRoomWarning();
      this.checkHomeArea();
      this.explore();
      this.checkVisits();
      const step = this.linkAt(p.x, p.y, 'step');
      if (step) this.startTravel(step.to, step.tx, step.ty, step.text);
    }

    for (const n of this.npcs) this.processNpc(n);
    warren.tickGongs(this);
    tickCritters(this.critters, this.world, p, this.tickCount, this.ambientRng);
    this.chatter();
    this.processTimers();
    for (const q of this.activeQuests()) q.onTick?.(this);
    this.projectiles = this.projectiles.filter((pr) => pr.tick >= this.tickCount - 1);

    if (this.tickCount % AUTOSAVE_TICKS === 0) this.onSave?.();
  }

  checkBossRoomWarning() { return bosses.checkBossRoomWarning(this); }

  processTimers() {
    const t = this.tickCount;
    const p = this.player;
    // Refresh the Magic tab's teleport countdown each minute, and when it is ready.
    if (p.homeTpAt >= t && (p.homeTpAt - t) % 100 === 0) this.touch();
    // Regen: 1 HP per 100 ticks (60 s), or twice as fast with Rapid Recovery.
    const regen = p.blessings.some((id) => BLESSING[id].regen) ? 50 : 100;
    if (t % regen === 0 && p.curHp < p.maxHp) { p.curHp++; this.touch(); }
    // Active blessings drain Devotion points.
    if (p.blessings.length) {
      p.devDrain += this.blessingDrain;
      while (p.devDrain >= 1 && p.devPoints > 0) { p.devDrain -= 1; p.devPoints--; this.touch(); }
      if (p.devPoints <= 0) {
        p.devPoints = 0;
        p.blessings = [];
        p.devDrain = 0;
        this.message('You have run out of Devotion points. Pray at a shrine to restore them.', 'warn');
        this.touch();
      }
    }
    if (p.attackCooldown > 0) p.attackCooldown--;
    shards.tickShards(this);
    if (p.special < 100) p.special = Math.min(100, p.special + SPECIAL_REGEN);
    if (t % RESTOCK_TICKS === 0) for (const [id, held] of Object.entries(this.shopStock)) restock(held, this.shopBase(id));
    // Depleted objects respawn; gravestones expire (on every map, so a gravestone left behind still crumbles on time).
    for (const a of this.areas.values()) {
      for (const o of a.world.objects.values()) {
        if (o.restoreAt && t >= o.restoreAt) { o.def = o.base; o.restoreAt = 0; }
        if (o.expiresAt && t >= o.expiresAt) {
          a.world.objects.delete(a.world.key(o.x, o.y));
          this.message('Your gravestone has crumbled. Its contents are lost.', 'warn');
        }
      }
    }
    this.groundItems = this.groundItems.filter((g) => g.expiresAt > t);
    for (const n of this.npcs) {
      // Respawn when due, but not on top of the player or another NPC (it waits a tick instead).
      if (n.dead && t >= n.respawnAt && !this.occupied(n.spawn.x, n.spawn.y, n)) {
        n.dead = false;
        n.curHp = n.maxHp;
        n.x = n.px = n.spawn.x;
        n.y = n.py = n.spawn.y;
        n.target = null;
      }
      if (n.attackCooldown > 0) n.attackCooldown--;
    }
    // Ambient chance a fishing spot moves? (Phase 1)
  }

  // ───────────────────────────── player ─────────────────────────────

  /**
   * Where the player will stand after the next tick, if they are moving: the same steps
   * `processPlayer` would take (a held or tapped direction, or the path; two at a run), without
   * taking them. Null when standing still or stunned. Shown as the "moving to" tile in boss fights.
   */
  nextTile(): Pt | null { return movement.nextTile(this); }

  moveAlongPath() { return movement.moveAlongPath(this); }

  /**
   * Joystick / keyboard: start, change or release a held direction. A quick flick (pressed and let
   * go before the next tick) still takes its one step, unless `flick` is false (the stick was
   * dropped, not let go: the app went to the background, or the stick hid).
   */
  setHeldDirection(dir: { dx: number; dy: number; slideY?: boolean } | null, flick = true) { return movement.setHeldDirection(this, dir, flick); }

  /** Step toward the held direction, sliding along walls when a diagonal is blocked. */
  moveHeld(d: { dx: number; dy: number; slideY?: boolean }) { return movement.moveHeld(this, d); }

  processPlayer() { return movement.processPlayer(this); }

  actionTarget(a: PlayerAction): Pt { return movement.actionTarget(this, a); }

  reached(a: PlayerAction): boolean { return movement.reached(this, a); }

  pathToward(a: PlayerAction) { return movement.pathToward(this, a); }

  performAction(a: PlayerAction) { return movement.performAction(this, a); }

  /** Thieving from a market stall; getting caught bans you from trading there for a while. */
  stealFromStall(o: WorldObject) { return objects.stealFromStall(this, o); }

  pickpocket(n: Npc) { return objects.pickpocket(this, n); }

  crossAgility(o: WorldObject) { return objects.crossAgility(this, o); }

  objectOption(o: WorldObject, option: string) { return objects.objectOption(this, o, option); }

  useItemOnObject(itemId: string, o: WorldObject) { return crafting.useItemOnObject(this, itemId, o); }

  /** Pray at a shrine or altar. After *The Lantern's Call*, the chapel altar also heals you fully. */
  pray(at = 'shrine') { return objects.pray(this, at); }

  // ─── making things ───

  /** How many of a recipe the player could make right now (0 if they can't). */
  canMake(r: Recipe): number { return crafting.canMake(this, r); }

  /** Can the player make this now: the level, the tool and the materials all in hand? */
  craftable(r: Recipe): boolean { return this.player.levels[r.skill] >= r.level && this.canMake(r) > 0; }

  /**
   * The recipes the player knows: a quest's recipes once it's done, and recipes that need a quest
   * tool (Hesper's mould) only while they have it.
   */
  known(rs: Recipe[]): Recipe[] { return crafting.known(this, rs); }

  openStation(o: WorldObject) { return crafting.openStation(this, o); }

  /** Use one inventory item on another (knife on logs, feathers on shafts, needle on leather). */
  useItemOnItem(a: number, b: number) { return crafting.useItemOnItem(this, a, b); }

  /** Start straight away if there is only one thing to make, otherwise ask. */
  offerRecipes(title: string, rs: Recipe[], obj?: WorldObject) { return crafting.offerRecipes(this, title, rs, obj); }

  startMake(id: string, obj?: WorldObject, amount?: number) { return crafting.startMake(this, id, obj, amount); }
  /** Whether anvils ask how many to make (*Hammer Time*). */
  get canChooseAmount() { return crafting.canChooseAmount(this); }

  // ─── skilling ───

  bestTool(kind: ResourceDef['tool']): number { return crafting.bestTool(this, kind); }

  startGather(o: WorldObject, r: ResourceDef) { return crafting.startGather(this, o, r); }

  startCook(o: WorldObject, raw: string) { return crafting.startCook(this, o, raw); }

  /** Cook one kind of raw food on a range, and remember it as the range's next choice. */
  cook(o: WorldObject, raw: string) { return crafting.cook(this, o, raw); }

  /**
   * What the player is busy doing, for the progress bar over their head: the skill, a short label,
   * and where they are in the current attempt (`period` ticks long, `timer` ticks to go).
   */
  activityStatus(): { skill: Skill; label: string; period: number; timer: number } | null { return crafting.activityStatus(this); }

  processActivity() { return crafting.processActivity(this); }

  // ─── combat ───

  playerCombatant(): Combatant { return fighting.playerCombatant(this); }

  /** A creature's side of a fight: its type of hit, and what it's weak to or resists. */
  /** Whether worn gear makes this creature take the player for its own (Grisk's crown and rats). */
  kin(n: Npc) { return fighting.kin(this, n); }

  npcCombatant(n: Npc): Combatant { return fighting.npcCombatant(this, n); }

  startCombat(n: Npc) { return fighting.startCombat(this, n); }

  /** Clear flight path for arrows and spells: walls stop them, water and open ground don't. */
  lineOfSight(a: Pt, b: Pt): boolean { return fighting.lineOfSight(this, a, b); }

  inAttackRange(n: Npc): boolean { return fighting.inAttackRange(this, n); }

  processPlayerCombat() { return fighting.processPlayerCombat(this); }

  /** Fire one arrow. It lands next tick; about half the arrows can be picked up again. */
  applyFort() { return fort.applyFort(this); }
  toggleSpecial() { return fighting.toggleSpecial(this); }
  toggleStraightShot() { return fighting.toggleStraightShot(this); }

  shootAt(n: Npc, quality?: HitQuality): boolean { return fighting.shootAt(this, n, quality); }

  /** Cast the selected spell, using up its glyphs. */
  castAt(n: Npc, quality?: HitQuality): boolean { return fighting.castAt(this, n, quality); }

  launch(n: Npc, dmg: number, mode: AttackMode, kind: Projectile['kind'], color: string, quality?: HitQuality) { return fighting.launch(this, n, dmg, mode, kind, color, quality); }

  launchAtPlayer(n: Npc, dmg: number, mode: AttackMode, kind: Projectile['kind'], color: string) { return fighting.launchAtPlayer(this, n, dmg, mode, kind, color); }

  landProjectiles() { return fighting.landProjectiles(this); }

  hit(m: Mob, dmg: number, quality?: HitQuality, reserved = false) { return fighting.hit(this, m, dmg, quality, reserved); }

  killNpc(n: Npc, mode: AttackMode) { return fighting.killNpc(this, n, mode); }

  rollDrops(t: DropTable): Stack[] { return fighting.rollDrops(this, t); }

  // ─── NPC AI ───

  occupied(x: number, y: number, self: Npc) { return npcai.occupied(this, x, y, self); }

  npcStep(n: Npc, toward: Pt) { return npcai.npcStep(this, n, toward); }

  withinWanderArea(n: Npc, x: number, y: number) { return npcai.withinWanderArea(this, n, x, y); }

  alertPack(n: Npc) { return npcai.alertPack(this, n); }

  /**
   * A townsperson's routine (docs/10 §4.3): walk to the next stop, stay a while milling about it,
   * then set off for the one after. The way is worked out once a leg, and again if they're pushed
   * off it. Uses the ambient random numbers, so the game's own are untouched.
   */
  followRoute(n: Npc, route: RouteStop[]) { return npcai.followRoute(this, n, route); }

  /**
   * Now and then a townsperson near the player says one of their lines in a bubble (docs/10 §4.3).
   * One bubble at a time, so the street never becomes a wall of text.
   */
  chatter() { return npcai.chatter(this); }

  processNpc(n: Npc) { return npcai.processNpc(this, n); }

  // ─── bosses (docs/08 system 6) ───

  /**
   * A boss's turn: phase changes, then its telegraphed specials. Returns true while it is busy
   * (winding up, striking or stunned), which skips its ordinary attack and movement.
   */
  bossTick(n: Npc): boolean { return bosses.bossTick(this, n); }

  /** A damaging hit during an interruptible wind-up cancels it and stuns the boss. */
  hitBoss(n: Npc, dmg: number) { return bosses.hitBoss(this, n, dmg); }

  /** A boss shout: over its head for a few ticks, and in chat. */
  bossSay(n: Npc, text: string) { return bosses.bossSay(this, n, text); }

  /** Call in adds next to the boss. They attack at once and don't respawn. */
  summon(boss: Npc, id: string, count: number, from?: 'edge') { return bosses.summon(this, boss, id, count, from); }

  /** The fight is over without a winner: heal the boss, send its adds away. */
  resetBoss(n: Npc) { return bosses.resetBoss(this, n); }

  // ─── death ───

  playerDeath() { return death.playerDeath(this); }

  /** The map the player respawns on: one whose home area they have reached (Brindlewick), else the home map. */
  get respawnMap(): string {
    return this.player.flags.home_mainland ? 'mainland' : this.homeMap;
  }

  /** Reaching a map's home area makes it where you respawn. */
  checkHomeArea() { return maps.checkHomeArea(this); }

  /** Coins Gravedigger Moss charges to fetch your gravestone: 5% of what's in it, at least 10. */
  gravestoneFee(): number { return death.gravestoneFee(this); }

  /**
   * Have your gravestone's contents brought to your bank, for gravestoneFee() coins from your bag,
   * then your bank. Returns false (with a message) if there's nothing to fetch or you can't pay.
   */
  fetchGravestone(): boolean { return death.fetchGravestone(this); }

  /** The player's gravestone and the map it's on, wherever it is. */
  get gravestoneAt(): { area: Area; obj: WorldObject } | undefined {
    for (const area of this.areas.values()) for (const obj of area.world.objects.values()) if (obj.def.id === 'gravestone') return { area, obj };
    return undefined;
  }

  /** The gravestone on the current map, if there is one (for the map markers). */
  get gravestone(): WorldObject | undefined {
    const gs = this.gravestoneAt;
    return gs?.area === this.area ? gs.obj : undefined;
  }
}
