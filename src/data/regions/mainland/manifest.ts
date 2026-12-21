import type { RegionManifest } from '../types';

export const MANIFEST: RegionManifest = {
  id: 'mainland',
  name: 'The Mainland',
  levels: [1, 40],
  tier: 3,
  maps: ['mainland', 'sewers', 'quarry', 'quarry_depths', 'warren', 'hill_fort', 'hollow'],
  hub: 'brindlewick',
  links: [],
  areas: [
    { id: 'saltmarrow', name: 'Saltmarrow Isle', maps: ['saltmarrow', 'saltmarrow_cellar'] },
    { id: 'brindlewick', name: 'Brindlewick', maps: ['mainland', 'sewers'] }, // the hub and the land round it (Gullwind's coast, the farms); the mainland's fallback area
    { id: 'mossgrove', name: 'Mossgrove Woods', maps: ['mainland', 'warren', 'hill_fort', 'hollow'], rects: [[125, 0, 90, 100]] },
    { id: 'copperhill', name: 'Copperhill', maps: ['mainland', 'quarry', 'quarry_depths'], rects: [[215, 0, 130, 150]] },
  ],
};
