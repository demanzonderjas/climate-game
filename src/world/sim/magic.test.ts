import { describe, expect, it } from 'vitest';
import { cornerOf, magicTap, MAGIC_MS, type Corner, type MagicState } from './magic';

const box = { left: 100, top: 50, width: 400, height: 300 };

const run = (taps: [Corner | null, number][]) => {
  let st: MagicState = { got: 0, since: 0 };
  const done: boolean[] = [];
  for (const [c, at] of taps) {
    const r = magicTap(st, c, at);
    st = r.st;
    done.push(r.done);
  }
  return done;
};

describe('cornerOf', () => {
  it('finds each corner and nothing in the middle or along an edge', () => {
    expect(cornerOf(110, 60, box)).toBe('tl');
    expect(cornerOf(490, 60, box)).toBe('tr');
    expect(cornerOf(490, 340, box)).toBe('br');
    expect(cornerOf(110, 340, box)).toBe('bl');
    expect(cornerOf(300, 200, box)).toBeNull();
    expect(cornerOf(300, 55, box)).toBeNull();
  });
});

describe('magicTap', () => {
  it('opens on top left, bottom left, bottom right, top left', () => {
    expect(run([['tl', 0], ['bl', 500], ['br', 1000], ['tl', 1500]])).toEqual([false, false, false, true]);
  });
  it('never opens from tapping one place over and over', () => {
    expect(run(Array.from({ length: 12 }, (_, i) => ['tl', i * 100] as [Corner, number]))).not.toContain(true);
    expect(run(Array.from({ length: 12 }, (_, i) => [null, i * 100] as [null, number]))).not.toContain(true);
  });
  it('starts over after a wrong corner, the wrong way round or too slow', () => {
    expect(run([['tl', 0], ['tr', 100], ['br', 200], ['bl', 300]])).not.toContain(true);
    expect(run([['tl', 0], ['bl', 100], ['tl', 200], ['bl', 300], ['br', 400], ['tl', 500]])).toEqual([false, false, false, false, false, true]);
    expect(run([['tl', 0], ['bl', 100], ['br', 200], ['tl', MAGIC_MS + 1]])).not.toContain(true);
  });
});
