import { C } from '../palette';
import { Px } from '../px';
import { rockSprite } from './scenery';
import { K, registerScenery } from './shared';

// ───────────────────────────── the Old Quarry Depths ─────────────────────────────

/** The way into the quarry's depths, now open: a dark mouth under a timber lintel. */
export function caveMouthSprite(): HTMLCanvasElement {
  const p = new Px(32, 24, K);
  p.ellipse(16, 15, 15, 9, '#777c6b');
  p.ellipse(16, 16, 9, 7, '#14130f');
  p.rect(6, 8, 20, 2, '#7a5a3a'); p.rect(6, 8, 20, 0.7, '#a07a4c'); // lintel
  for (const x of [6, 24]) { p.rect(x, 8, 2, 12, '#6a4a2e'); p.rect(x, 8, 0.6, 12, '#94703f'); }
  for (const x of [3, 27]) p.ellipse(x, 20, 3, 1.5, '#789b50');
  p.softOutline(0.55);
  return p.done();
}

/** A crack in the floor: the stone sounds hollow under it. Flat and walkable. */
export function crackedFloorSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 8, 7, 5.5, '#2c2824');
  p.line(2, 7, 7, 9, '#0e0c0a', 1); p.line(7, 9, 10, 5, '#0e0c0a', 1); p.line(10, 5, 14, 6, '#0e0c0a', 0.9);
  p.line(7, 9, 9, 13, '#0e0c0a', 0.9);
  p.line(3, 6, 7, 8, '#6a6258', 0.4);
  return p.done();
}

/** A pit prop: a timber post holding up the roof, with a cap beam. */
export function timberPropSprite(down: boolean): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  if (down) {
    p.rect(1, 17, 14, 3, '#6a4a2e'); p.rect(1, 17, 14, 0.8, '#94703f');
    p.rect(9, 14, 5, 3, '#5a3e26');
    p.ellipse(5, 21, 3, 1.2, '#4a4036');
  } else {
    p.rect(2, 1, 12, 3, '#7a5a3a'); p.rect(2, 1, 12, 0.9, '#a07a4c');
    p.rect(6, 4, 4, 17, '#6a4a2e'); p.rect(6, 4, 1.2, 17, '#94703f');
    p.rect(3, 21, 10, 2, '#4a4036');
    p.line(6, 8, 10, 10, '#3e2a18', 0.5);
  }
  p.softOutline(0.4);
  return p.done();
}

/** A tumble of fallen stone across a passage. */
export function rubbleWallSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (const [x, y, r] of [[4, 11, 4], [11, 11, 4.5], [8, 7, 4.5], [3, 5, 3], [13, 5, 3]]) {
    p.ellipse(x, y, r, r * 0.8, (_x, _y, nx, ny) => (nx * -0.5 - ny * 0.8 > 0.2 ? C.rock[2] : C.rock[1]));
  }
  p.softOutline(0.4);
  return p.done();
}

/** What is left once the rubble has been shaken down: a low scatter of stone. Flat and walkable. */
export function rubbleClearSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (const [x, y, r] of [[4, 11, 2], [11, 12, 1.6], [8, 9, 1.4]]) p.ellipse(x, y, r, r * 0.7, C.rock[1]);
  return p.done();
}

/** The Deepforge gate: two great iron doors set in the rock, barred and sealed. */
export function deepforgeGateSprite(): HTMLCanvasElement {
  const p = new Px(32, 24, K);
  p.ellipse(16, 14, 15, 10, '#4a463e');
  p.rect(5, 5, 22, 17, '#3a3836');
  for (const x of [6, 16.4]) { p.rect(x, 6, 9.6, 15, '#55504a'); p.rect(x, 6, 9.6, 1, '#7a746a'); }
  p.rect(15.4, 6, 1.2, 15, '#1c1a18');
  for (const y of [9, 14, 19]) p.rect(5, y, 22, 1.4, '#2c2a28'); // bars
  p.ellipse(16, 13.5, 2.6, 2.6, '#b8923a'); p.ellipse(16, 13.5, 1.2, 1.2, '#2c2a28'); // the seal
  p.softOutline(0.5);
  return p.done();
}

/** A waist-high standing stone carved with a clan's marks and a little hearth-glyph. */
export function clanStoneSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.ellipse(8, 21, 6.5, 2, '#2c2824');
  p.rect(4, 4, 8, 17, '#7a766a'); p.rect(4, 4, 3, 17, '#9a9486');
  p.ellipse(8, 4, 4, 2, '#a8a294');
  for (const [x, y, w] of [[5.6, 8, 4.8], [5.6, 11, 3], [5.6, 14, 4.8]] as const) p.rect(x, y, w, 0.7, '#4a463e');
  p.ellipse(8, 17.4, 1.2, 1, '#c8803a'); // the hearth-glyph
  p.softOutline(0.4);
  return p.done();
}

/** A Company survey stake: a pale post, a chalked cord and a tag. */
export function surveyPostSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.ellipse(8, 21, 5, 1.6, '#2c2824');
  p.rect(7, 4, 2.4, 17, '#d8c898'); p.rect(7, 4, 0.8, 17, '#f0e4bc');
  p.line(8, 9, 2, 16, '#e8e4d8', 0.5); p.line(9, 9, 14, 17, '#e8e4d8', 0.5);
  p.rect(9, 6, 4, 3, '#c8503a'); p.rect(9.6, 6.8, 2.8, 0.5, '#f0d8a8');
  p.softOutline(0.4);
  return p.done();
}

/** A goblin alarm gong: a bronze disc hung on a frame of lashed bones. */
export function alarmGongSprite(muffled: boolean): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.ellipse(8, 22, 6, 1.8, '#2c2824');
  for (const x of [2.5, 12.5]) { p.rect(x, 4, 1.2, 18, '#d8cfb4'); p.rect(x, 4, 0.4, 18, '#f0e8d0'); }
  p.rect(2, 3.4, 12, 1.4, '#c8bea0');
  p.line(8, 4.6, 8, 7, '#7a6a52', 0.5);
  const r = muffled ? 4 : 5;
  if (muffled) p.ellipse(8, 11.5, 5.6, 5.6, '#b8a888'); // rag packed round the rim
  p.ellipse(8, 11.5, r, r, (_x, _y, nx, ny) => (nx * -0.5 - ny * 0.6 > 0.3 ? '#e8c060' : ny > 0.4 ? '#8a6a28' : '#c89a3c'));
  p.ellipse(8, 11.5, 1.6, 1.6, '#8a6a28');
    p.softOutline(0.4);
  return p.done();
}

registerScenery({
  alarm_gong: () => alarmGongSprite(false),
  alarm_gong_muffled: () => alarmGongSprite(true),
  survey_post: surveyPostSprite,
  clan_stone: clanStoneSprite,
  cave_mouth: caveMouthSprite,
  cracked_floor: crackedFloorSprite,
  timber_prop: () => timberPropSprite(false),
  timber_prop_down: () => timberPropSprite(true),
  rubble_wall: rubbleWallSprite,
  rubble_clear: rubbleClearSprite,
  deepforge_gate: deepforgeGateSprite,
  cobalt_rock: () => rockSprite(C.ore.cobalt, 12),
  deep_gem_rock: () => rockSprite('#4ab87a', 13),
});
