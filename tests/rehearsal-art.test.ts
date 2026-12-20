import { describe, expect, it } from 'vitest';

// Tests run without a DOM: a stub canvas keeps what Px writes so pixels can be read back.
function stubCanvas() {
  const cv: any = { width: 0, height: 0 };
  let img: Uint8ClampedArray | null = null;
  cv.getContext = () => ({
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    putImageData: (d: { data: Uint8ClampedArray }) => { img = d.data; },
    drawImage() {}, translate() {}, scale() {},
  });
  cv.pixel = (x: number, y: number) => Array.from(img!.slice((y * cv.width + x) * 4, (y * cv.width + x) * 4 + 4));
  return cv;
}
(globalThis as any).document = { createElement: () => stubCanvas() };

describe('rehearsal art', () => {
  it('draws the tuft and tonic icons (not the magenta fallback)', async () => {
    const { iconCanvas } = await import('../src/render/icons');
    for (const k of ['tuft', 'tonic']) {
      const c: any = iconCanvas(k);
      const [r, g, b, a] = c.pixel(16, 16);
      expect(a, `${k} centre drawn`).toBe(255);
      expect(r === 255 && g === 0 && b === 255, `${k} is the fallback`).toBe(false);
    }
  });
  it('registers the meadow_stone scenery', async () => {
    const { scenery } = await import('../src/render/sprites');
    expect(scenery('meadow_stone')).not.toBeNull();
  });
});
