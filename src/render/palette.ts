/**
 * Storybook / hand-painted palette: lush layered greens running from cool blue-green shadow to sunny
 * yellow-green, clear turquoise shallows over deep blue sea, warm cream sand and plaster, honey wood,
 * and soft warm-brown line colour instead of hard black ink.
 */
export const C = {
  ink: '#3a3026', // fallback line colour (most sprites use soft "self-coloured" outlines)
  outline: '#3a3026',
  shadow: 'rgba(34, 52, 60, 0.26)', // soft cast-shadow colour

  // Ground: [base, shade, light, accent/deep]
  grass: ['#6aa84a', '#558f3e', '#86c058', '#3f7434'],
  grassHi: '#b2d872',
  flower: ['#fff4c8', '#f6b8c8', '#ffffff', '#f2d25a', '#b8c8f0'],
  sand: ['#eedcae', '#dcc794', '#f8ecc8', '#c8b07c'],
  wetSand: '#d2bb86',
  water: ['#4e9ccc', '#3f86bc', '#8fd2d6'], // [mid, deep-ish, shallow]
  waterShallow: '#7ccad0',
  waterDeep: '#3a76b0',
  foam: '#f4fbf6',
  sparkle: '#ffffff',
  path: ['#c9a777', '#b38f62', '#dcbd8c', '#9a7a52'],
  stone: ['#a8a69a', '#8e8c82', '#c4c2b4', '#76746a'],
  wall: '#e2d4b4', // plaster
  wallTop: '#c8664a', // terracotta roof-tile ridge along wall tops
  wallDark: '#b8a888',
  timber: '#7a5638',
  plank: ['#c89660', '#a8784a', '#dcae74'],
  fence: '#9a7048',
  glass: '#a8d8e8',

  leaf: ['#2c5440', '#3c7444', '#5c9a48', '#94c45a', '#cce482'],
  oakLeaf: ['#34502c', '#4a6e34', '#6a9040', '#a2bc56', '#d4dc84'],
  bushLeaf: ['#2e5a42', '#407a4a', '#62a054', '#9cc866', '#d0e890'],
  trunk: '#8a6444',
  trunkDark: '#5e4230',
  rock: ['#7a7a74', '#9a9a90', '#c2c0b2', '#5e5e58'],

  /** Base colour per material (icons, held weapons, worn armour). */
  metal: {
    bronze: '#c88a50',
    iron: '#9a9ca4',
    steel: '#c8d0d8',
    cobalt: '#4a74c4',
    verdite: '#3e9a70',
    orichalcum: '#e0a03a',
    duskiron: '#4e4466',
    emberforged: '#b8402c',
    wood: '#a8784a',
    leather: '#8a5e3c',
    kragmaw: '#6a5a4c',
    crucible: '#c43c2c',
    warbone: '#d8ccb0',
    skarg: '#8e9096',
    nikk: '#9aa89a',
    rootwoven: '#7a5a38',
    thorn_draw: '#8a3a2e',
    thorn_seal: '#7a8478',
    thorn_mend: '#5e8a48',
  } as Record<string, string>,
  /** Trim colour per material: higher tiers get brighter edging, plumes and emblems. */
  trim: {
    steel: '#7a8490',
    cobalt: '#e8eef8',
    verdite: '#e8c860',
    orichalcum: '#fff2b8',
    duskiron: '#b48ae0',
    emberforged: '#ffc440',
    kragmaw: '#d8c8a0',
    warbone: '#8a6a44',
    skarg: '#c8402e',
    nikk: '#5a7a3a',
    rootwoven: '#6a9a48',
    thorn_draw: '#d89a58',
    thorn_seal: '#c8d0c0',
    thorn_mend: '#d8d078',
    crucible: '#ffc440',
  } as Record<string, string>,
  /** Materials that shimmer with little sparkles when worn. */
  glow: {
    duskiron: '#c8a0ff',
    emberforged: '#ffa040',
    kragmaw: '#f0e0a8',
    crucible: '#ffb040',
  } as Record<string, string>,
  ore: { copper: '#e8884a', tin: '#e4e8ec', iron: '#b8643e', coal: '#2e2e30', silver: '#c4c8d0', cobalt: '#4a74c4', clay: '#ad8162' } as Record<string, string>,
};
