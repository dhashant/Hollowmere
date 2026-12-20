import { describe, expect, it } from 'vitest';

// Tests run without a DOM: a stub canvas keeps what Px writes so pixels can be read back.
interface Stub { width: number; height: number; getContext: () => unknown; pixel: (x: number, y: number) => number[] }
function stubCanvas(): Stub {
  let img: Uint8ClampedArray | null = null;
  const cv: Stub = {
    width: 0, height: 0,
    pixel: (x, y) => Array.from(img!.slice((y * cv.width + x) * 4, (y * cv.width + x) * 4 + 4)),
    getContext: () => ({
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    putImageData: (d: { data: Uint8ClampedArray }) => { img = d.data; },
    drawImage() {}, translate() {}, scale() {},
    }),
  };
  return cv;
}
(globalThis as unknown as { document: unknown }).document = { createElement: () => stubCanvas() };

describe('rehearsal art', () => {
  it('draws the tuft and tonic icons (not the magenta fallback)', async () => {
    const { iconCanvas } = await import('../src/render/icons');
    for (const k of ['tuft', 'tonic']) {
      const c = iconCanvas(k) as unknown as Stub;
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
