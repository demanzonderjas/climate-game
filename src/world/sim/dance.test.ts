import { describe, expect, it } from 'vitest';
import { danceMove, danceSeed, danceStyle } from './dance';

describe('dance', () => {
  const names = ['sam', 'mo', 'juf', 'bram', 'lotte', 'ruud', 'anna', 'noor', 'olaf', 'jet', 'sami', 'koos', 'kai', 'lani'];

  it('gives the crowd more than one style', () => {
    const styles = new Set(names.map((n) => danceStyle(danceSeed(n))));
    expect(styles.size).toBeGreaterThanOrEqual(4);
  });

  it('never goes below the ground and stays a small hop', () => {
    for (const n of names) {
      for (let b = 0; b < 16; b += 0.13) {
        const m = danceMove(danceSeed(n), b);
        expect(m.lift).toBeGreaterThanOrEqual(0);
        expect(m.lift).toBeLessThan(40);
        expect(Math.abs(m.tilt)).toBeLessThan(0.3);
        expect(Math.abs(m.dx)).toBeLessThanOrEqual(18);
        expect(Math.abs(m.dy)).toBeLessThanOrEqual(18);
      }
    }
  });

  it('does not have everybody at the top of a jump at the same moment', () => {
    const lifts = names.map((n) => Math.round(danceMove(danceSeed(n), 3.5).lift));
    expect(new Set(lifts).size).toBeGreaterThan(3);
  });
});
