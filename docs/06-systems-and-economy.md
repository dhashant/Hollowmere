# Systems & Economy

## 1. Death

- On death you respawn at the last **respawn point** (Brindlewick, later Highmoor, Qal'Sera, Rimeholt).
- You keep your **3 most valuable items** (+1 with the Protect Item blessing).
- Everything else goes into a **gravestone** at your death site, which lasts **20 minutes of play time**.
  Return to collect it free, or pay a scaling fee at the respawn point to retrieve it remotely.
- **Boss rooms:** items go to a reclaim NPC outside the lair (a fee scales with value). Bosses
  shouldn't feel like a gear-loss trap.
- **Hazard zones (the Greying):** gravestone lasts 5 minutes and has no remote retrieval. This is
  where the real risk lives.
- **Hardcore mode** (optional, set at character creation): one life. If you die you become a normal character.

## 2. Banking & inventory

- **28-slot inventory**, stackables (coins, arrows, glyphs, noted items).
- **Bank:** 400 slots to start (+ upgrades through quests), tabs, search, placeholders, a "deposit all"
  button and saved **loadouts** (one-click gear and inventory presets for bossing).
- Banks are in every major town; bank chests at some bosses after unlock.

## 3. Economy (offline)

There are no players, so the economy must be simulated.

- **Shops:** fixed-stock NPC shops. Prices rise as you buy and stock restores over play time.
  The Phase 1 selling rules (general 40% / specialist 60%, saturation pricing, junk selling) are in
  [08-mainland-phase1.md §7](08-mainland-phase1.md#7-economy).
- **Trading Post (Highmoor):** a simulated market. Each item has a base value and a price that
  drifts slowly (±15%). You can buy and sell most non-quest items in bulk. This helps players
  who don't want to gather everything themselves.
- **Buying instead of making (asked for 2026-12-17):** at higher tiers a player who doesn't want
  to grind Smithing, Crafting or Fletching for creatable gear can **buy it** (from shops and the
  Trading Post), at a price that costs more than the materials are worth, so making stays the
  efficient path but buying is a real choice. Drop-only gear and uniques stay out of the shops.
  Shop stock, prices and the coin-per-hour targets are tuned together in the balance passes.
- **Coin sinks:** death fees, Mercenary wages, Construction, charter ships, untradeable gear
  repair (raid armour degrades slowly), Waystone attunement, cosmetic shops.
- **Coin sources:** monster drops, selling goods, Thieving, quest rewards, alchemy Transmute.
- **Untradeable items:** boss and raid uniques can be sold back for 10% only, so the chase stays
  personal.

## 4. Collection log & goals

- **Collection log:** every unique from bosses, raids, Slaying monsters and Thieving chests.
- **The Commonplace Book** (asked for 2026-12-15; built with the bestiary in S12b): one book with
  two parts, the **bestiary** (03 §1.2) and an **item catalogue**. Entries fill in as you learn them,
  never before (no spoilers):
  - **Seen:** an item you've held or examined gets its page: icon, examine text, value.
  - **Used in:** each skill that takes or makes it (from recipes, objects and quests' data), each
    filled in once you've done it or someone has told you ("Smiths use this for…").
  - **Arms and armour:** family, hit type, styles, speed, reach, bonuses, per-type defence,
    requirements and any quirk (bane, kinship, set effect), shown in full once you've worn it.
  - **Where from:** drops, shops, gathering and makers, filled in as you see them happen, or as an
    NPC, lore book or examine hint tells you. Told-not-seen entries show in italics.
  - Unseen items show as a shadowed silhouette within their section, so a player can tell what's left.
  - The collection log is a view of the catalogue: its uniques, with a count of each.
  - All of it derives from the data files; discovery flags, first-use notes, known sources and
    collection counts are optional save fields and default empty for older saves.
- **Region diaries (endgame phase):** Easy/Medium/Hard/Elite task lists per region, rewarding region perks
  (e.g. Gullwind Hard: noted lobsters at the docks).
- **Skill capes at 99** with a perk; max cape for all 99s.
- **Pets:** rare drops from bosses and skilling (1/1000–1/5000) that follow you around.

## 5. UI layout

```
┌──────────────────────────────────────────────┬──────────────┐
│                                              │   Minimap    │
│                                              │  (HP / Dev / │
│                 Game view                    │   Run orbs)  │
│              (tile world)                    ├──────────────┤
│                                              │ Tabs:        │
│                                              │ Combat Skills│
│                                              │ Quests Inv   │
│                                              │ Equip Bless  │
├──────────────────────────────────────┐       │ Magic Opts   │
│ Chat / game log (filters)            │       │ [tab panel]  │
└──────────────────────────────────────┴───────┴──────────────┘
```

- Hover tooltips on everything; XP drops float up from the skills orb.
- Hotkeys: F1–F8 for tabs, Space to continue dialogue, 1–5 for dialogue options.
- Hit splats, HP bars over monsters and a boss HP bar at the top of the screen.

## 6. Save system

- Autosave every 60 seconds and on region change, plus manual save. 3 save slots.
- **Versioned JSON schema** with migrations, so content updates don't break old saves.
- The save stores: player stats and XP, inventory, equipment, bank, quest stages, flags, attuned
  waystones, farming patch state, collection log, settings and play time.
- The world state is mostly *derived* from quest flags, so we don't store the whole map.

## 7. Content data model (sketch)

```ts
interface ItemDef {
  id: string; name: string; examine: string; icon: string;
  stackable?: boolean; value: number; tradeable: boolean;
  equip?: { slot: Slot; reqs: Partial<Record<Skill, number>>; bonuses: Bonuses; speed?: number; art?: string };
  food?: { heals: number; bites?: number };
}

interface NpcDef {
  id: string; name: string; examine: string; sprite: string;
  combat?: { level: number; hp: number; stats: CombatStats; style: Style; speed: number;
             aggressive?: boolean; weakness?: DamageType; slayingReq?: number };
  dropTable?: string; dialogue?: string; shop?: string;
}

interface DropTable {
  always: Drop[];
  main: { weight: number; drop: Drop }[];
  rare?: { chance: number; drop: Drop }[];     // 1/N
  tertiary?: { chance: number; drop: Drop }[]; // pets, clue items
}

interface QuestDef {
  id: string; name: string; difficulty: Difficulty; renown: number;
  reqs: { quests?: string[]; skills?: Partial<Record<Skill, number>> };
  stages: { id: number; journal: string }[];
  rewards: Reward[];
}
```

## 8. Decisions log

| Topic | Decision |
|---|---|
| Platforms | Desktop browser + **iPhone** (PWA, offline, touch controls) |
| Art | Generic pixel art generated in code; no external assets |
| Grind | ~30 h per 99 (curve in [02-skills.md](02-skills.md)) |
| Story | Heavily branching; choices determine gear variants, factions and endings ([07](07-story-branching.md)) |
| Combat | Tick-based, 0.6 s |

**Still open:** how deep character customisation goes (default plan: body, hair, colours).
