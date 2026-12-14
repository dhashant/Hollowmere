import type { ArmourLook } from '../data/items';
import type { Look } from '../data/npcs';
import { Px, mirror, mix, shade } from './px';

/*
 * Storybook chibi characters, drawn procedurally so every NPC can have its own look.
 * Map sprites are small 16x21 chibis (big round head, tiny body) with soft self-coloured outlines.
 * Dialogue portraits are 48x48 busts in the same gentle style.
 */

/** Worn gear drawn on the character. Each slot has its own shape; trim and style mark higher tiers. */
export interface Gear {
  helm?: ArmourLook; body?: ArmourLook; legs?: ArmourLook; boots?: ArmourLook; hands?: ArmourLook; cape?: ArmourLook;
  /** Holding a weapon: side views reach the arm forward. */
  armed?: boolean;
}
export type Facing = 'down' | 'up' | 'left' | 'right';

const BLUSH = '#f2a294';

const cache = new Map<string, HTMLCanvasElement>();
function cached(key: string, make: () => HTMLCanvasElement) {
  let c = cache.get(key);
  if (!c) { c = make(); cache.set(key, c); }
  return c;
}

/** Hair with soft light from the upper left: a sheen near the top, shade on the right/back. */
function hairTone(hair: string, x: number, y: number, sheenY: number, sheenX0: number, sheenX1: number, shadeX: number) {
  if (y === sheenY && x >= sheenX0 && x <= sheenX1 && (x + y) % 2 === 0) return shade(hair, 0.2);
  if (x >= shadeX) return shade(hair, -0.22);
  return hair;
}

// ───────────────────────────── map sprite (16x21) ─────────────────────────────
//
// Cozy chibi proportions: a big round head (rows 2-13) on a tiny body (rows 14-16) and stubby
// legs (17-19). Deliberately simple and flat; the dialogue portrait carries the detail.
// Hands sit at row 16 (front: x=4 and x=11; side, armed: x=11), which the weapon offsets rely on.

function drawSprite(look: Look, dir: 'down' | 'up' | 'side', frame: 0 | 1 | 2, gear: Gear): HTMLCanvasElement {
  const p = new Px(16, 21, 2);
  const skin = look.skin, skinShade = shade(skin, -0.12);
  const hair = look.hair;
  const hairDark = shade(hair, -0.22);
  const B = gear.body, Hm = gear.helm, cape = gear.cape;
  const plate = !!B && B.style !== 'leather' && B.style !== 'robe';
  const shirt = B?.color ?? look.shirt, shirtShade = shade(shirt, -0.22), shirtLight = shade(shirt, 0.32);
  const legs = gear.legs?.color ?? look.legs;
  const boots = gear.boots?.color ?? look.boots ?? '#4a3424';
  const hand = gear.hands?.color ?? skin, handShade = gear.hands ? shade(gear.hands.color, -0.2) : skinShade;
  const style = Hm ? 'helm' : look.hairStyle;
  const ink = shade(look.eyes, -0.6);
  const side = dir === 'side';
  // flat hair with one shade on the far side and a single soft sheen
  const hs = (x: number, y: number) => {
    if (!side && x >= 12) return hairDark;
    if (y === 4 && x >= 5 && x <= 7) return shade(hair, 0.16);
    return hair;
  };
  const hp = (x: number, y: number) => p.set(x, y, hs(x, y));

  // ── cape, hanging behind (seen whole from the back, further down)
  if (cape && dir !== 'up') {
    const cc = shade(cape.color, -0.18);
    if (side) {
      const sw = frame > 0 ? 1 : 0; // flutters back a little while walking
      p.rect(3 - sw, 13, 4, 5, cc); p.rect(2 - sw, 16, 2, 3, cc);
      if (cape.trim) p.rect(2 - sw, 18, 5, 1, cape.trim);
    } else {
      p.rect(3, 13, 10, 6, cc);
      if (cape.trim) { p.rect(3, 18, 10, 1, cape.trim); }
    }
  }

  // ── back hair
  if (style === 'long') side ? p.rect(3, 9, 5, 6, hairDark) : p.rect(2, 9, 12, dir === 'up' ? 7 : 5, hairDark);
  if (style === 'ponytail' && side) p.ellipse(2.6, 10.5, 1.9, 3.2, hairDark);

  // ── stubby legs, always joined to the body by a hip row (row 17) so they never float
  if (side) {
    if (frame === 0) { p.rect(6, 17, 4, 2, legs); p.rect(6, 19, 5, 1, boots); }
    else {
      // Mid-stride: the legs fan out from the hips like an upside-down V, one back and one forward,
      // both feet pointing the way we walk (toes to the right; the left view is mirrored). The near
      // leg is the lighter one and swaps between frames 1 and 2, so the stride alternates.
      const near = (c: string, back: boolean) => (back === (frame === 1) ? shade(c, -0.2) : c);
      const legLine = (back: boolean) => {
        const hx = back ? 7 : 8.4, fx = back ? 5.2 : 10.2;
        p.line(hx, 17, fx, 18.4, near(legs, back), 1.6);
        p.rect(fx - 0.4, 19, 2.6, 1, near(boots, back)); // foot, toes forward
      };
      const order = frame === 1 ? [true, false] : [false, true]; // far leg first
      p.rect(6.5, 17, 3.5, 1, legs); // hips
      legLine(order[0]); legLine(order[1]);
    }
  } else if (frame === 0) {
    p.rect(5, 17, 6, 1, legs); // hips
    p.rect(5, 18, 2, 1, legs); p.rect(9, 18, 2, 1, shade(legs, -0.15));
    p.rect(9, 17, 2, 1, shade(legs, -0.15));
    p.rect(5, 19, 2, 1, boots); p.rect(9, 19, 2, 1, boots);
  } else {
    // Walking toward or away from the camera: one leg planted, the other stepping (its foot lifted
    // a row, straight under its own hip), alternating between frames 1 and 2.
    const upX = frame === 1 ? 9 : 5, downX = frame === 1 ? 5 : 9;
    const tone = (x: number) => (x === 9 ? shade(legs, -0.15) : legs);
    p.rect(5, 17, 6, 1, legs); p.rect(9, 17, 2, 1, tone(9)); // hips
    p.rect(downX, 18, 2, 1, tone(downX)); p.rect(downX, 19, 2, 1, boots);
    p.rect(upX, 18, 2, 1, shade(boots, -0.1)); // lifted foot tucked up under the hip
  }
  if (gear.legs && !side) p.set(5, 17, shade(legs, 0.35));
  if (gear.legs && side) p.set(9, 17, shade(legs, 0.35));

  // ── tiny round body
  if (side) {
    p.rect(6, 13, 5, 4, shirt);
    p.rect(6, 13, 1, 4, shirtShade);
    if (plate) {
      p.rect(7, 13, 3, 2, shirtLight); // shoulder plate
      p.set(10, 13, shirt);
      if (B?.trim) { p.rect(7, 15, 3, 1, B.trim); p.rect(6, 16, 5, 1, B.trim); }
    }
    if (gear.armed) { p.set(9, 14, shirtShade); p.set(10, 15, shirtShade); p.set(11, 16, hand); } // arm held forward
    else { const ax = frame === 0 ? 8 : 9; p.rect(ax, 14, 1, 2, shirtShade); p.set(ax, 16, hand); }
  } else {
    p.rect(5, 13, 6, 4, shirt);
    p.rect(10, 13, 1, 4, shirtShade);
    // arms swing opposite to the legs while walking: the arm on the lifted leg's side goes back (up)
    const lA = frame === 2 ? 1 : 0, rA = frame === 1 ? 1 : 0;
    p.rect(4, 14, 1, 2 - lA, shirt); p.rect(11, 14, 1, 2 - rA, shirtShade); // arms
    p.set(4, 16 - lA, hand); p.set(11, 16 - rA, handShade); // hands
    if (B?.style === 'robe') { p.rect(5, 17, 6, 2, shirt); p.rect(10, 17, 1, 2, shirtShade); p.rect(4, 18, 1, 1, shirt); p.rect(11, 18, 1, 1, shirtShade); }
    if (plate) {
      // rounded pauldrons standing out past the arms, a chest plate and a trimmed belt
      p.rect(3, 13, 2, 2, shirtLight); p.set(3, 14, shirt);
      p.rect(11, 13, 2, 2, shirt); p.set(12, 14, shirtShade);
      if (dir === 'down') { p.set(6, 14, shirtLight); p.rect(7, 13, 2, 1, shade(shirt, -0.3)); }
      if (B?.trim) {
        p.rect(3, 15, 2, 1, B.trim); p.rect(11, 15, 2, 1, B.trim);
        p.rect(5, 16, 6, 1, B.trim);
        if (dir === 'down') { p.set(7, 15, B.trim); p.set(8, 15, B.trim); } // emblem
      }
    } else if (B?.style === 'leather') {
      p.rect(5, 16, 6, 1, shade(shirt, -0.35)); p.set(7, 14, shade(shirt, 0.3)); // belt + stitching
    }
  }
  // ── workwear and robes over the shirt (townsfolk; armour hides them)
  const o = B ? undefined : look.outfit;
  if (o) {
    if (o.robe) {
      if (side) { p.rect(6, 17, 5, 2, shirt); p.rect(6, 17, 1, 2, shirtShade); p.set(5, 18, shirt); }
      else { p.rect(5, 17, 6, 2, shirt); p.rect(10, 17, 1, 2, shirtShade); p.set(4, 18, shirt); p.set(11, 18, shirtShade); }
    }
    if (o.vest) {
      if (side) p.rect(6, 13, 3, 4, o.vest);
      else if (dir === 'up') p.rect(5, 13, 6, 4, o.vest);
      else { p.rect(5, 13, 2, 4, o.vest); p.rect(9, 13, 2, 4, shade(o.vest, -0.2)); }
    }
    if (o.apron) {
      const a = o.apron, aS = shade(a, -0.18);
      if (side) p.rect(9, 14, 2, o.robe ? 5 : 4, a);
      else if (dir === 'up') { p.set(7, 15, a); p.set(8, 15, aS); }
      else { p.rect(6, 14, 4, o.robe ? 5 : 4, a); p.rect(9, 14, 1, o.robe ? 5 : 4, aS); p.set(6, 13, aS); p.set(9, 13, aS); }
    }
    if (o.stole && dir !== 'up') {
      if (side) p.rect(9, 13, 1, 5, o.stole);
      else { p.rect(6, 13, 1, 5, o.stole); p.rect(9, 13, 1, 5, shade(o.stole, -0.15)); }
    }
    if (o.belt) side ? p.rect(6, 16, 5, 1, o.belt) : p.rect(5, 16, 6, 1, o.belt);
    if (o.collar && dir !== 'up') side ? p.rect(9, 13, 2, 1, o.collar) : p.rect(6, 13, 4, 1, o.collar);
  }

  // the back of a cape covers the body when walking away
  if (cape && dir === 'up') {
    p.rect(4, 13, 8, 6, cape.color); p.rect(10, 13, 2, 6, shade(cape.color, -0.2)); p.rect(4, 13, 1, 6, shade(cape.color, 0.2));
    p.set(7, 16, shade(cape.color, -0.15)); p.set(8, 17, shade(cape.color, -0.15)); // fold
    if (cape.trim) { p.rect(4, 18, 8, 1, cape.trim); p.rect(7, 14, 2, 2, cape.trim); }
  }

  // ── big round head
  p.ellipse(8, 8, 6.5, 5.8, (_x, _y, nx) => (!side && nx > 0.7 ? skinShade : skin));
  if (look.monster && dir !== 'up') {
    if (side) p.tri(5, 8, 8, 8, 3, 4, skin);
    else { p.tri(2, 8, 2, 11, -1, 5, skin); p.tri(14, 8, 14, 11, 17, 5, skinShade); }
  }

  // ── helmet (replaces the hair)
  if (Hm) {
    const m = Hm.color, mDark = shade(m, -0.28), mLight = shade(m, 0.38);
    const rim = Hm.trim ?? shade(m, -0.32);
    const ms = (x: number, y: number) => ((!side && x >= 11) || (side && x <= 4) ? mDark : y <= 4 && x >= 4 && x <= 8 ? mLight : m);
    if (dir === 'up') {
      p.ellipse(8, 8, 6.9, 6.1, (x, y) => (y <= 13 ? ms(x, y) : null));
      p.rect(3, 13, 10, 1, rim);
    } else if (side) {
      p.ellipse(8, 8, 6.9, 6.1, (x, y, nx) => (y <= 7 || nx < 0.05 ? ms(x, y) : null)); // whole rows down to the rim
      p.rect(2, 8, 13, 1, rim);
      p.rect(2, 9, 4, 4, mDark); // neck guard
    } else {
      p.ellipse(8, 7.6, 6.9, 5.6, (x, y) => (y <= 8 ? ms(x, y) : null));
      p.rect(1, 8, 14, 1, rim);
      p.rect(2, 9, 2, 3, m); p.rect(12, 9, 2, 3, mDark); // cheek guards
      p.rect(7, 9, 2, 2, shade(m, -0.12)); // nose guard
    }
    const accent = Hm.trim ?? '#c8402c';
    if (Hm.style === 'plumed') {
      if (side) { p.ellipse(5, 1.6, 3.4, 1.6, accent); p.rect(2, 2, 2, 2, shade(accent, -0.2)); }
      else { p.ellipse(8, 1.8, 1.7, 2.2, accent); if (dir === 'up') p.rect(7, 3, 2, 5, shade(accent, -0.15)); }
    } else if (Hm.style === 'crowned') {
      for (const x of side ? [5, 8, 11] : [4, 8, 12]) p.tri(x - 1.5, 4, x + 1.5, 4, x, 0, accent);
    } else if (Hm.style === 'horned') {
      const horn = Hm.trim ?? '#efe6d0';
      if (side) p.tri(5, 5, 8, 4, 2, -1, horn);
      else { p.tri(1, 6, 4, 4, -1, -1, horn); p.tri(12, 4, 15, 6, 17, -1, shade(horn, -0.15)); }
    } else if (Hm.style === 'chicken') { // a floppy red comb along the crown
      for (const [x, y] of (side ? [[6, 1.9], [8.4, 1.3], [10.6, 2]] : [[5.6, 2], [8, 1.3], [10.4, 2]]) as [number, number][]) {
        p.ellipse(x, y, 1.35, 1.6, (_x, _y, nx) => (nx < 0 ? accent : shade(accent, -0.18)));
      }
    }
  }

  // ── hair
  if (style !== 'none' && !Hm) {
    if (dir === 'up') {
      p.ellipse(8, 8, 6.5, 5.8, (x, y) => hs(x, y));
      if (style !== 'long' && style !== 'helm') for (let x = 4; x <= 11; x++) if (x % 3 !== 1) hp(x, 14); // nape
    } else if (side) {
      // crown and back of the head; the face is the front lower quarter
      p.ellipse(8, 8, 6.5, 5.8, (x, y, nx, ny) => (y <= 6 || nx < 0 || (nx < 0.3 && ny < 0) ? hs(x, y) : null)); // whole logical rows, so no sliver of forehead shows
      p.ellipse(8, 8, 6.5, 5.8, (x, y) => (y === 7 && x >= 8 ? hs(x, y) : null)); // fringe to the brow
      hp(9, 8); hp(10, 8);
    } else {
      p.ellipse(8, 7.4, 6.9, 5.4, (x, y) => (y <= 7 ? hs(x, y) : null));
      const fringe = [2, 1, 1, 2, 1, 1, 2, 1, 1, 2]; // soft clumps, x=3..12
      for (let i = 0; i < 10; i++) for (let k = 0; k < fringe[i]; k++) hp(3 + i, 8 + k);
      for (let y = 8; y <= 11; y++) { hp(2, y); hp(13, y); } // side locks
    }
    if (style === 'spiky') {
      const tufts = side
        ? [[6, 3.5, 2, 2.5], [9, 3, 5.5, 1], [4, 7, 0.5, 6.5]] // swept back, so they don't read as ears
        : dir === 'up'
          ? [[5, 4, 4, 1], [8, 3, 8, 0], [11, 4, 12, 1]]
          : [[5, 4, 4, 1], [8, 3, 8, 0], [11, 4, 12, 1], [3, 8, 1, 7], [12, 8, 14, 7]];
      for (const [x0, y0, x1, y1] of tufts) p.tri(x0 - 1.5, y0, x0 + 1.5, y0, x1, y1, (x, y) => hs(x, y));
    } else if (style === 'long' && dir === 'down') {
      p.rect(1, 9, 2, 6, hair); p.rect(13, 9, 2, 6, hairDark);
    } else if (style === 'bun') {
      p.ellipse(side ? 5 : 8, 2.2, 2.3, 1.9, (x) => hs(x, 2));
    } else if (style === 'ponytail' && !side) {
      if (dir === 'up') p.rect(7, 11, 2, 5, hairDark);
      else p.rect(14, 7, 1, 5, hairDark);
    } else if (style === 'helm') {
      p.rect(2, 8, 12, 1, shade(hair, -0.3)); // rim
    }
  }

  // ── a hat over the hair
  const hat = Hm ? undefined : look.outfit?.hat;
  if (hat) {
    const c = hat.color, cS = shade(c, -0.22), cL = shade(c, 0.25);
    const tone = (x: number) => ((!side && x >= 11) || (side && x <= 4) ? cS : c);
    switch (hat.style) {
      case 'cap':
        p.ellipse(8, 4.6, 6.6, 3, (x, y) => (y <= 5 ? tone(x) : null));
        if (side) p.rect(8, 5, 7, 1, cS); else if (dir === 'down') p.rect(3, 5, 10, 1, cS);
        break;
      case 'wide':
        p.rect(side ? 1 : 0, 5, side ? 15 : 16, 1, cS);
        p.ellipse(8, 3.4, 4.6, 2.6, (x) => tone(x));
        if (hat.band) p.rect(4, 4, 8, 1, hat.band);
        break;
      case 'hood':
        if (dir === 'up') p.ellipse(8, 8, 6.9, 6.3, (x) => tone(x));
        else if (side) p.ellipse(8, 8, 6.9, 6.3, (x, y, nx, ny) => (y <= 6 || nx < 0.15 || (nx < 0.4 && ny < -0.2) ? tone(x) : null));
        else { p.ellipse(8, 7.8, 7, 6.2, (x, y) => (y <= 6 || x <= 2 || x >= 13 ? tone(x) : null)); p.rect(4, 6, 8, 1, cL); }
        break;
      case 'scarf':
        p.ellipse(8, 5, 6.9, 3.7, (x, y) => (y <= 6 ? tone(x) : null));
        if (dir === 'down') p.rect(12, 6, 2, 2, cS); else if (side) p.rect(2, 6, 2, 2, cS);
        break;
      case 'baker':
        p.rect(3, 4, 10, 2, c); p.ellipse(8, 2.4, 5, 2.6, (x) => (x >= 11 ? cS : c)); p.dot(6, 1.5, '#ffffff');
        break;
      case 'skullcap':
        p.ellipse(8, 3.8, 4.4, 2.2, (x, y) => (y <= 4 ? tone(x) : null));
        break;
      case 'pointed':
        p.tri(3, 5, 13, 5, side ? 4 : 9, 0, (x) => tone(x));
        p.rect(1, 5, 14, 1, cS);
        if (hat.band) p.rect(4, 4, 8, 1, hat.band);
        break;
    }
  }

  // ── face: two dark eyes, rosy cheeks, a hint of a mouth
  if (dir === 'down') {
    for (const ex of [5, 10]) {
      p.set(ex, 9, look.monster ? look.eyes : ink); p.set(ex, 10, ink);
      if (!look.monster) { p.dot(ex, 9, '#ffffff'); p.dot(ex + 0.5, 10.5, shade(look.eyes, -0.1)); } // catchlight, iris glint
      p.dot(ex - 0.5, 8.5, shade(look.hair, -0.35)); // lash flick
    }
    if (!look.monster) {
      p.ellipse(4.25, 11.5, 0.9, 0.55, BLUSH); p.ellipse(11.75, 11.5, 0.9, 0.55, BLUSH);
      p.dot(4, 11.5, shade(BLUSH, 0.35)); p.dot(11.5, 11.5, shade(BLUSH, 0.35));
    }
    if (look.beard) { p.rect(5, 11, 6, 2, hair); for (const x of [6, 8, 10]) p.dot(x, 12.5, shade(hair, -0.25)); }
    else { p.dot(7.5, 12, shade(skin, -0.4)); p.dot(8, 12, shade(skin, -0.4)); p.dot(7, 11.5, shade(skin, -0.2)); p.dot(8.5, 11.5, shade(skin, -0.2)); }
  } else if (side) {
    p.set(11, 9, look.monster ? look.eyes : ink); p.set(11, 10, ink);
    if (!look.monster) p.dot(11.5, 9, '#ffffff');
    if (!look.monster) p.ellipse(12.5, 11.5, 0.8, 0.5, BLUSH);
    if (look.beard) p.rect(9, 11, 5, 2, hair);
    else p.dot(12.5, 12, shade(skin, -0.35));
  }

  // The chicken mask's beak and wattle go over the face.
  if (Hm?.style === 'chicken') {
    const beak = '#f0b430', wattle = Hm.trim ?? '#d84a32';
    if (dir === 'down') { p.tri(6.4, 10.6, 9.6, 10.6, 8, 12.9, beak); p.dot(7.4, 10.9, shade(beak, 0.35)); p.ellipse(8, 13.4, 0.7, 0.8, wattle); }
    else if (side) { p.tri(12.6, 9.6, 12.6, 11.6, 15.6, 10.8, beak); p.ellipse(12.8, 12.6, 0.6, 0.8, wattle); }
  }

  // fine finishing: hair strands and sheen, cloth folds, a cheek highlight
  if (style !== 'none' && style !== 'helm' && !Hm) {
    const strand = mix(hair, hairDark, 0.55), sheen = shade(hair, 0.28);
    if (dir === 'down') {
      for (const [x, y] of [[6, 4.5], [9.5, 4.5], [10.5, 6]] as const) p.dot(x, y, strand);
      for (let x = 4.5; x <= 7.5; x += 0.5) p.dot(x, 3.5 + Math.abs(x - 6) * 0.5, sheen);
    } else if (dir === 'up') {
      for (const [x, y] of [[6, 6], [8.5, 8], [10, 10.5]] as const) { p.dot(x, y, strand); p.dot(x, y + 0.5, strand); }
      for (let x = 5; x <= 8; x += 0.5) p.dot(x, 3.5 + Math.abs(x - 6.5) * 0.4, sheen);
    } else {
      for (const [x, y] of [[5.5, 4.5], [4, 7.5]] as const) p.dot(x, y, strand);
      for (let x = 5; x <= 8; x += 0.5) p.dot(x, 3.5 + Math.abs(x - 6.5) * 0.4, sheen);
    }
  }
  if (dir === 'down' && !look.monster) p.dot(3.5, 9.5, shade(skin, 0.3));
  if (!side && !plate && !o?.apron && !o?.vest) { p.dot(7, 14.5, shirtShade); p.dot(8.5, 15.5, shirtShade); p.dot(5.5, 13.5, shirtLight); }
  if (side && !plate && !o?.apron && !o?.vest) { p.dot(8, 14.5, shirtShade); p.dot(9.5, 13.5, shirtLight); }
  if (!side && frame === 0) { p.dot(5, 19, shade(boots, 0.35)); p.dot(9, 19, shade(boots, 0.35)); } // toe glints, only with both feet down

  p.softOutline(0.6);
  return p.done();
}

/** Map sprite for a character. Left-facing is the mirrored side view. */
export function charSprite(look: Look, facing: Facing, frame: 0 | 1 | 2, gear: Gear = {}): HTMLCanvasElement {
  const dir = facing === 'left' || facing === 'right' ? 'side' : facing;
  const key = `ch|${JSON.stringify(look)}|${JSON.stringify(gear)}|${dir}|${frame}|${facing === 'left'}`;
  return cached(key, () => {
    const s = drawSprite(look, dir, frame, gear);
    return facing === 'left' ? mirror(s) : s;
  });
}

// ───────────────────────────── portrait (48x48) ─────────────────────────────

function drawPortrait(look: Look, gear: Gear): HTMLCanvasElement {
  const p = new Px(48, 48, 2);
  const skin = look.skin, skinShade = shade(skin, -0.11), skinDeep = shade(skin, -0.22);
  const hair = gear.helm?.color ?? look.hair;
  const shirt = gear.body?.color ?? look.shirt;
  const style = gear.helm ? 'helm' : look.hairStyle;
  const hs = (x: number, y: number) =>
    gear.helm ? (x > 30 ? shade(hair, -0.28) : y < 10 ? shade(hair, 0.35) : hair) : hairTone(hair, x, y, 8, 15, 23, 32);
  if (gear.cape) p.ellipse(24, 50, 24, 16, (x) => (x > 34 ? shade(gear.cape!.color, -0.3) : shade(gear.cape!.color, -0.1)));

  // Back hair
  if (style === 'long') p.ellipse(24, 30, 18, 18, (x, y) => (y > 14 ? (x > 30 ? shade(hair, -0.3) : shade(hair, -0.12)) : null));
  if (style === 'ponytail') p.ellipse(41, 27, 4.5, 12, (x) => (x > 41 ? shade(hair, -0.3) : shade(hair, -0.12)));

  // Shoulders, tunic and neck
  p.ellipse(24, 53, 22, 14, (x) => (x > 32 ? shade(shirt, -0.24) : x < 13 ? shade(shirt, 0.16) : shirt));
  p.rect(20, 33, 8, 7, skin);
  p.rect(20, 33, 8, 3, skinShade);
  p.ellipse(24, 40.5, 5, 2.5, (_x, y) => (y < 41 ? skin : null)); // open collar
  p.line(17, 41, 21, 44, shade(shirt, -0.3)); p.line(31, 41, 27, 44, shade(shirt, -0.3));
  if (gear.body && gear.body.style !== 'leather' && gear.body.style !== 'robe') {
    // pauldrons and a gorget, with trim on finer metals
    p.ellipse(7, 43, 7, 5, (x, y) => (y < 41 && x < 8 ? shade(shirt, 0.4) : shade(shirt, 0.15)));
    p.ellipse(41, 43, 7, 5, (_x, y) => (y < 41 ? shade(shirt, 0.05) : shade(shirt, -0.2)));
    p.line(13, 44, 19, 42, shade(shirt, 0.45)); p.line(29, 42, 35, 44, shade(shirt, 0.35));
    const t = gear.body.trim;
    if (t) { p.line(1, 47, 13, 47, t); p.line(35, 47, 47, 47, t); p.line(17, 41, 21, 44, t); p.line(31, 41, 27, 44, t); p.ellipse(24, 46, 2, 1.6, t); }
  }

  // Workwear and robes over the tunic
  const o = gear.body ? undefined : look.outfit;
  if (o?.vest) p.ellipse(24, 53, 22, 14, (x) => (x < 18 ? shade(o.vest!, 0.1) : x > 30 ? shade(o.vest!, -0.22) : null));
  if (o?.apron) {
    p.rect(17, 42, 14, 7, o.apron); p.rect(28, 42, 3, 7, shade(o.apron, -0.18));
    p.line(18, 42, 21, 39, shade(o.apron, -0.2)); p.line(30, 42, 27, 39, shade(o.apron, -0.2));
  }
  if (o?.stole) { p.rect(17, 40, 3, 9, o.stole); p.rect(28, 40, 3, 9, shade(o.stole, -0.15)); for (const x of [18, 29]) p.dot(x + 0.5, 45, shade(o.stole, 0.4)); }
  if (o?.collar) p.ellipse(24, 41.5, 7.5, 2.6, (_x, y) => (y >= 40 ? o.collar! : null));

  // Ears
  if (look.monster) {
    p.tri(11, 22, 11, 30, 1, 17, skin);
    p.tri(37, 22, 37, 30, 47, 17, skinShade);
  } else {
    p.ellipse(10.5, 26, 2.2, 3, skin);
    p.ellipse(37.5, 26, 2.2, 3, skinShade);
  }

  // Face: round and soft, with a gentle chin
  for (let y = 8; y <= 38; y++) for (let x = 9; x <= 39; x++) {
    const nx = (x + 0.5 - 24) / 14, ny = (y + 0.5 - 22) / 15;
    let inside = nx * nx + ny * ny <= 1;
    if (y >= 30) { const half = 14 * Math.sqrt(Math.max(0, 1 - ((y - 29) / 9.5) ** 2)); inside = Math.abs(x + 0.5 - 24) <= half && y <= 37; }
    if (inside) p.set(x, y, x > 33 ? skinShade : skin);
  }

  // Hair
  if (style !== 'none') {
    p.ellipse(24, 16, 16.5, 11.5, (x, y) => (y <= 16 ? hs(x, y) : null));
    if (style !== 'helm') {
      // Fringe of rounded clumps with a slight parting, hanging to the brow.
      const clumps = [[12, 17, 4, 5], [18, 18, 4, 5.5], [25, 17, 3.6, 4.5], [31, 18, 4.2, 5.5], [36, 17, 3.5, 5]];
      for (const [cx, cy, rx, ry] of clumps) p.ellipse(cx, cy, rx, ry, (x, y) => hs(x, y));
      // Side locks framing the face
      p.tri(8, 14, 14, 14, 10, 34, (x, y) => hs(x, y));
      p.tri(34, 14, 40, 14, 38, 34, (x, y) => hs(x, y));
    }
    if (style === 'spiky') {
      // Wind-tousled tufts
      for (const [bx, by, tx, ty] of [[12, 10, 5, 4], [18, 6, 15, 0], [25, 5, 27, -1], [32, 7, 37, 1], [37, 12, 44, 8], [10, 19, 4, 20]]) {
        p.tri(bx - 4, by + 2, bx + 4, by + 2, tx, ty, (x, y) => hs(x, y));
      }
    } else if (style === 'bun') {
      p.ellipse(24, 4.5, 6.5, 5, (x, y) => hs(x, y));
      p.line(19, 7, 29, 7, shade(hair, -0.2));
    } else if (style === 'long') {
      p.rect(7, 18, 5, 22, hair); p.rect(36, 18, 5, 22, shade(hair, -0.28));
    } else if (style === 'short') {
      p.ellipse(12, 20, 3, 5, (x, y) => hs(x, y)); p.ellipse(36, 20, 3, 5, (x, y) => hs(x, y));
    } else if (style === 'helm') {
      const H = gear.helm!;
      p.rect(8, 16, 32, 2, H.trim ?? shade(hair, -0.3));
      p.rect(22, 16, 4, 9, shade(hair, -0.15)); // nose guard
      p.rect(8, 18, 4, 12, hair); p.rect(36, 18, 4, 12, shade(hair, -0.28));
      const accent = H.trim ?? '#c8402c';
      if (H.style === 'plumed') p.ellipse(24, 3, 4, 4.5, (x) => (x > 25 ? shade(accent, -0.2) : accent));
      else if (H.style === 'crowned') for (const x of [14, 24, 34]) p.tri(x - 4, 8, x + 4, 8, x, -1, accent);
      else if (H.style === 'chicken') for (const [x, y] of [[17, 5], [24, 3], [31, 5]] as const) p.ellipse(x, y, 4, 4.6, (px) => (px > x + 1 ? shade(accent, -0.2) : accent));
      else if (H.style === 'horned') {
        const horn = H.trim ?? '#efe6d0';
        p.tri(6, 14, 13, 8, -2, -2, horn); p.tri(35, 8, 42, 14, 50, -2, shade(horn, -0.15));
      }
    }
  }

  // A hat over the hair
  const hat = gear.helm ? undefined : look.outfit?.hat;
  if (hat) {
    const c = hat.color, cS = shade(c, -0.24);
    const tone = (x: number) => (x > 32 ? cS : x < 14 ? shade(c, 0.12) : c);
    switch (hat.style) {
      case 'cap':
        p.ellipse(24, 11, 17, 8, (x, y) => (y <= 14 ? tone(x) : null));
        p.ellipse(24, 15, 18, 2.2, cS);
        break;
      case 'wide':
        p.ellipse(24, 15, 24, 3.6, (x) => (x > 34 ? shade(c, -0.32) : cS));
        p.ellipse(24, 8, 12, 8, (x, y) => (y <= 14 ? tone(x) : null));
        if (hat.band) p.rect(12, 11, 24, 2, hat.band);
        break;
      case 'hood':
        p.ellipse(24, 18, 19, 16, (x, y) => (y <= 14 || x < 12 || x > 36 ? tone(x) : null));
        p.ellipse(24, 15, 15, 2, shade(c, 0.2));
        break;
      case 'scarf':
        p.ellipse(24, 13, 17.5, 9, (x, y) => (y <= 16 ? tone(x) : null));
        p.ellipse(40, 21, 3, 3, cS); p.tri(39, 22, 44, 22, 43, 30, cS);
        break;
      case 'baker':
        p.rect(11, 9, 26, 5, c); p.rect(31, 9, 6, 5, cS);
        p.ellipse(24, 4, 13, 7, (x) => (x > 30 ? cS : c));
        break;
      case 'skullcap':
        p.ellipse(24, 9, 11.5, 6, (x, y) => (y <= 12 ? tone(x) : null));
        break;
      case 'pointed':
        p.tri(9, 14, 39, 14, 31, -6, (x) => tone(x));
        p.ellipse(24, 14.5, 21, 2.6, cS);
        if (hat.band) p.rect(11, 11, 26, 2, hat.band);
        break;
    }
  }

  // Brows: thin and soft
  if (style !== 'helm') {
    const brow = style === 'none' ? shade(skin, -0.45) : shade(look.hair, -0.25);
    if (look.monster) { p.line(13, 19, 20, 22, brow); p.line(28, 22, 35, 19, brow); }
    else { p.line(14, 22, 19, 21, brow); p.line(29, 21, 34, 22, brow); }
  }

  // Eyes: calm dark ovals with one bright catchlight
  for (const cx of [16.5, 31.5]) {
    if (look.monster) {
      p.ellipse(cx, 27, 2.8, 2.4, look.eyes);
      p.rect(Math.floor(cx), 25, 1, 4, '#2a2018');
      continue;
    }
    const iris = shade(look.eyes, -0.35), pupil = shade(look.eyes, -0.7);
    p.ellipse(cx, 27, 2.6, 3.4, (_x, y) => (y < 26 ? pupil : iris));
    p.rect(Math.floor(cx) - 1, 26, 2, 3, pupil);
    p.ellipse(cx - 0.6, 25.6, 1.1, 0.9, '#ffffff'); p.dot(cx + 1.2, 28.6, '#ffffff');
    p.set(Math.floor(cx) + 1, 29, shade(look.eyes, 0.2));
    p.line(Math.floor(cx) - 3, 23, Math.floor(cx) + 2, 23, shade(look.hair, -0.4)); // upper lid line
  }

  // Nose, mouth, cheeks
  p.set(24, 31, skinDeep);
  p.set(25, 32, skinShade);
  if (look.monster) {
    p.rect(19, 34, 11, 2, '#3a2a20');
    for (let x = 20; x < 29; x += 3) p.tri(x, 34, x + 2, 34, x + 1, 36, '#f4ecd8');
  } else {
    p.line(22, 35, 26, 35, shade(skin, -0.38));
    p.set(23, 36, shade(skin, -0.18)); p.set(25, 36, shade(skin, -0.18));
    for (const bx of [14.5, 33.5]) p.ellipse(bx, 31.5, 2.6, 1.3, (x, y) => ((x + y) % 2 === 0 ? BLUSH : shade(BLUSH, 0.25)));
  }
  if (look.beard) {
    for (let y = 33; y <= 39; y++) for (let x = 14; x <= 34; x++) {
      if (y >= 34 && y <= 36 && x >= 21 && x <= 27) continue;
      const half = 14 * Math.sqrt(Math.max(0, 1 - ((y - 29) / 10.5) ** 2));
      if (Math.abs(x + 0.5 - 24) <= half) p.set(x, y, x > 31 ? shade(look.hair, -0.22) : look.hair);
    }
  }

  if (gear.helm?.style === 'chicken') { // beak and wattle over the nose and mouth
    p.tri(19.5, 30, 28.5, 30, 24, 36.5, '#f0b430'); p.line(20.5, 30.6, 23.5, 30.6, '#fbe090', 0.8);
    p.ellipse(24, 38.6, 1.8, 2.3, gear.helm.trim ?? '#d84a32');
  }

  p.light(0.1, 0.1);
  p.softOutline(0.6);
  return p.done();
}

export function portrait(look: Look, gear: Gear = {}): HTMLCanvasElement {
  return cached(`pt|${JSON.stringify(look)}|${JSON.stringify(gear)}`, () => drawPortrait(look, gear));
}

const urlCache = new Map<string, string>();
export function portraitUrl(look: Look, gear: Gear = {}): string {
  const key = `${JSON.stringify(look)}|${JSON.stringify(gear)}`;
  let u = urlCache.get(key);
  if (!u) { u = portrait(look, gear).toDataURL(); urlCache.set(key, u); }
  return u;
}
