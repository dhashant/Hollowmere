/*
 * The lore journal: old texts found in the world, collected in sets (docs/lore/02-lore.md §6).
 * A set shows in the journal once its first piece is found; missing pieces show as gaps.
 * Pieces are added as the quests that give them are built.
 */

export interface LorePiece {
  id: string;
  set: string;
  /** Its place in the set, from 1. */
  n: number;
  title: string;
  /** HTML (trusted: written here, never from the player). */
  text: string;
}

/** What a set is about, for the Compendium's Lore filter. */
export type LoreTheme = 'letters' | 'verse' | 'war' | 'delving' | 'wells';

export interface LoreSet {
  id: string; name: string; size: number;
  /** The Compendium area it belongs to (an id from a region manifest's `areas`). */
  region: string;
  theme: LoreTheme;
}

export const LORE_SETS: LoreSet[] = [
  { id: 'hesper', name: "Hesper's Letters", size: 6, region: 'brindlewick', theme: 'letters' },
  { id: 'rhymes', name: "Children's Rhymes", size: 9, region: 'brindlewick', theme: 'verse' },
  { id: 'lament', name: 'The Lament of the Hum', size: 12, region: 'mossgrove', theme: 'verse' },
  { id: 'dispatches', name: 'Glass War Dispatches', size: 10, region: 'mossgrove', theme: 'war' },
  { id: 'charter', name: 'The Delving Charter', size: 5, region: 'copperhill', theme: 'delving' },
  { id: 'ledgers', name: "The Wellwright's Ledgers", size: 8, region: 'brindlewick', theme: 'wells' },
  { id: 'maelis', name: 'A Wellwright\'s Journal', size: 7, region: 'brindlewick', theme: 'wells' },
];

export const LORE_SET: Record<string, LoreSet> = Object.fromEntries(LORE_SETS.map((s) => [s.id, s]));

const pieces: LorePiece[] = [
  {
    id: 'charter_1', set: 'charter', n: 1, title: 'The charter’s fourth clause',
    text: '<p><i>All that lies beneath the Old Quarry, to the depth of one hundred fathoms, is the Company’s to dig, so long as it is dug in daylight and the dead are not disturbed.</i></p><p>Someone has added in pencil, under the seal: <i>whose daylight?</i></p>',
  },
  {
    id: 'lament_1', set: 'lament', n: 1, title: 'The first fragment',
    text: '<p><i>What is taken finds its ending;<br>what is given finds the spring.<br>Leave a seed beneath the shadow,<br>leave a breath for roots to sing.</i></p><p>Thessaly remembers this much of an older song.</p>',
  },
  {
    id: 'rhymes_3', set: 'rhymes', n: 3, title: 'The stone’s answer',
    text: '<p><i>Scratch a curl and catch a breeze,<br>set it where the stone can hear.<br>Wait until the note comes home:<br>once is yours, and once is here.</i></p><p>Tobiah learned the rhyme from an old traveller.</p>',
  },
  {
    id: 'hesper_1', set: 'hesper', n: 1, title: 'To my sister, in Brindlewick',
    text: '<p>Ada, the dark is very long this year, and the boats come home by guesswork. I have set a candle in every window of the harbour row: red where the rocks are, white where the quay is clear, green where a boat is still out. The men have learned to read them. Old Tobin calls it my signal code.</p><p>I call it keeping a light for them. Some of the women want to help. We are going to need a great deal more wax.</p><p class="sig">Hesper</p>',
  },
  {
    id: 'hesper_2', set: 'hesper', n: 2, title: 'To Ada, before the long night',
    text: '<p>Ada, the women and I have made a new candle for the big light on the point, to burn the whole of the long night. I make it the way Mother taught us to make the Give candle: three of white, one of red, green at the heart, and lit from a given flame, never a struck one.</p><p>Old Tobin laughed and asked what difference it makes. I told him I didn\'t know, and that I wasn\'t going to be the one who found out. Kiss the little ones for me. H.</p>',
  },
  {
    id: 'rhymes_1', set: 'rhymes', n: 1, title: 'The Give rhyme (Brindlewick)',
    text: '<p><i>Find the sheaf that bows to town,<br>tie it red and leave it down.<br>Say: "Sleep, sheaf, and keep the seed;<br>what we leave is what we need."<br>Then the field will know your name<br>and come next Give, give back the same.</i></p><p>Miller Bess says her granny sang it, and her granny\'s granny, and nobody ever asked why.</p>',
  },
  {
    id: 'rhymes_2', set: 'rhymes', n: 2, title: 'A skipping rhyme (Gullwind)',
    text: '<p><i>Glass in the gutter, glass in the drain,<br>hum it a little and it hums again.<br>One for the rat and two for the crow,<br>three for the thing that is down below.<br>Skip, skip, don\'t look down!</i></p><p>The slivers hum it, note for note. Poppy has sung it on the quay since she was four. She says everyone knows it. Nobody knows who made it up.</p>',
  },
  {
    id: 'dispatches_1', set: 'dispatches', n: 1, title: 'A sergeant to his recruits',
    text: '<p><i>Three forms, and you will forget two when the shouting starts, so say them as you sleep. <b>Downright</b> for the man who comes straight at you: give him one blow and mean it. <b>Guardant</b> for the blow from above: stand, and let the blade ride your guard. <b>Wheel</b> for the many: never stand still among them, turn with every one.</i></p><p>The ink is old and the hand is steady. At the foot, in another hand: <i>He taught us well. It did not help.</i></p>',
  },
  {
    id: 'dispatches_2', set: 'dispatches', n: 2, title: 'From the Hill Fort, to his wife',
    text: '<p><i>The ditch is dry again; the rains were thin this year. If they come across it we will lose the yard, so I have told the men to keep a hand on the sluice, and to open it the moment the horns blow. A wet ditch makes one road of three. The winch is stiff and wants a strong back. I have a strong back, and no one to give it to but the king.</i></p>',
  },
  {
    id: 'dispatches_3', set: 'dispatches', n: 3, title: 'The last page of a fort ledger',
    text: '<p><i>Bolts: six, for the ballista on the mound. Mind the portcullis: it is bars, not boards, and an archer shoots through bars as well as through air. A bolt from the mound reaches the walk behind it. Powder: none. Bread: three days. Relief: none sent.</i></p><p>Under the last line someone has drawn a small banner, and written nothing.</p>',
  },
];

export const LORE: Record<string, LorePiece> = Object.fromEntries(pieces.map((p) => [p.id, p]));
