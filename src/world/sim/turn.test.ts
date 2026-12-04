import { describe, expect, it } from 'vitest';
import { unturn } from './turn';

/** Where a point of the upright picture lands once drawn like `sprite` does: mirrored, then turned around the foot. */
function turn(pic: { x: number; y: number; rot?: number; flip?: boolean }, px: number, py: number) {
  let dx = px - pic.x;
  const dy = py - pic.y;
  if (pic.flip) dx = -dx;
  const r = pic.rot ?? 0;
  return { x: pic.x + dx * Math.cos(r) - dy * Math.sin(r), y: pic.y + dx * Math.sin(r) + dy * Math.cos(r) };
}

describe('unturn', () => {
  it('leaves an upright picture alone', () => {
    expect(unturn({ x: 10, y: 20 }, 13, 4)).toEqual({ x: 13, y: 4 });
  });

  it('takes a point of a turned or mirrored picture back to the upright one', () => {
    for (const pic of [{ x: 100, y: 200, rot: -0.3 }, { x: 100, y: 200, rot: 0.4, flip: true }, { x: 5, y: 5, flip: true }]) {
      for (const [px, py] of [[100, 170], [112, 190], [90, 160]]) {
        const at = turn(pic, px, py);
        const back = unturn(pic, at.x, at.y);
        expect(back.x).toBeCloseTo(px, 6);
        expect(back.y).toBeCloseTo(py, 6);
      }
    }
  });

  it('a turned top is no longer straight above the foot', () => {
    // Turned to the left: straight above the foot is now beside the picture.
    const back = unturn({ x: 0, y: 0, rot: -0.4 }, 0, -30);
    expect(Math.abs(back.x)).toBeGreaterThan(10);
  });
});
