/** File size limits (docs/16 §2). A file over the hard limit must be on the allowlist, which can only shrink. */
export const SOFT_LINES = 600;
export const HARD_LINES = 800;

/** Big files and their line caps. Lower the number when a file shrinks; delete the entry once it is under the hard limit. */
export const ALLOWLIST: Record<string, number> = {
  'src/data/dialogues.ts': 1200,
  'src/data/regions/mainland/map/mainland.ts': 1150,
};
