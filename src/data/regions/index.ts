import type { RegionManifest } from './types';

/** Every region pack's manifest, found by folder (`regions/<id>/manifest.ts`). */
const found = import.meta.glob<{ MANIFEST: RegionManifest }>('./*/manifest.ts', { eager: true });

export const REGIONS: RegionManifest[] = Object.values(found).map((m) => m.MANIFEST);
