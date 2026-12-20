import type { RegionManifest } from '../types';

export const MANIFEST: RegionManifest = {
  id: 'rehearsal',
  name: 'Testing Meadow',
  levels: [1, 5],
  tier: 1,
  maps: ['rehearsal_meadow'],
  hub: 'rehearsal_meadow',
  links: ['mainland'],
  areas: [{ id: 'meadow', name: 'Testing Meadow', maps: ['rehearsal_meadow'] }],
};
