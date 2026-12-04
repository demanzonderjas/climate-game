import { describe, expect, it } from 'vitest';
import { makeSum, sumLevel } from './sums';

/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

const THINGS = ['can', 'bottle', 'g-apple'];
const GRADES = [0, 1, 2, 3, 4];
const SOLVED = [0, 5, 20];

describe('sumLevel', () => {
  it('starts low for the youngest and grows with sums solved, up to a cap per age', () => {
    expect(sumLevel(0, 0)).toBe(1);
    expect(sumLevel(0, 100)).toBe(3);
    expect(sumLevel(2, 0)).toBe(3);
    expect(sumLevel(4, 0)).toBe(4);
    expect(sumLevel(4, 100)).toBe(5);
  });
});

describe('makeSum', () => {
  for (const grade of GRADES) {
    for (const solved of SOLVED) {
      it(`grade ${grade}, ${solved} solved: right answers, three choices, countable pictures`, () => {
        const random = seeded(grade * 100 + solved + 1);
        const level = sumLevel(grade, solved);
        for (let k = 0; k < 300; k++) {
          const sum = makeSum('can', THINGS, grade, solved, random);
          const { a, b, op, answer, choices } = sum;
          expect(answer).toBe(op === '+' ? a.n + b.n : op === '-' ? a.n - b.n : a.n * b.n);
          expect(choices).toContain(answer);
          expect(new Set(choices).size).toBe(choices.length);
          expect(choices.length).toBe(3);
          expect(choices.every((c) => c >= 0)).toBe(true);
          expect([...choices].sort((x, y) => x - y)).toEqual(choices);
          expect(a.n).toBeGreaterThan(0);
          expect(b.n).toBeGreaterThan(0);
          if (op === '-') expect(answer).toBeGreaterThan(0);
          if (op === '×') {
            expect(level).toBeGreaterThanOrEqual(4);
            expect(answer).toBeLessThanOrEqual(30);
          } else {
            // Never more pictures than the level allows: 10 at the start, then 15, then 20.
            expect(Math.max(a.n, b.n, op === '+' ? answer : a.n)).toBeLessThanOrEqual(level === 1 ? 10 : level === 2 ? 15 : 20);
          }
          if (level === 1) expect(op).toBe('+');
        }
      });
    }
  }

  it('counts something else of the island in a plus sum, never the same thing twice when it can', () => {
    const random = seeded(7);
    for (let k = 0; k < 100; k++) {
      const sum = makeSum('can', THINGS, 0, 0, random);
      expect(sum.b.art).not.toBe('can');
    }
  });
});
