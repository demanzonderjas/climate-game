import { describe, expect, it } from 'vitest';
import { surprisePlants, SURPRISE } from '../map';
import { pickSurprise, type SurpriseDraw } from './surprise';

/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

const draw = (over: Partial<SurpriseDraw<string>> = {}): SurpriseDraw<string> => ({
  local: ['c', 'd'],
  pool: ['a', 'b', 'c', 'd'],
  found: [],
  clothes: [],
  clothesChance: 0.25,
  here: 0.6,
  ...over,
});

describe('pickSurprise', () => {
  it('finds every plant before one comes twice', () => {
    const rand = seeded(7);
    const found: string[] = [];
    for (let i = 0; i < 4; i++) {
      const pick = pickSurprise(draw({ found }), rand);
      expect(pick.kind).toBe('plant');
      if (pick.kind === 'plant') {
        expect(found).not.toContain(pick.art);
        found.push(pick.art);
      }
    }
    expect([...found].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('leans to the plants of the island it is bought on, but still brings earlier ones', () => {
    const rand = seeded(3);
    let local = 0;
    for (let i = 0; i < 1000; i++) {
      const pick = pickSurprise(draw(), rand);
      if (pick.kind === 'plant' && ['c', 'd'].includes(pick.art)) local++;
    }
    expect(local).toBeGreaterThan(520);
    expect(local).toBeLessThan(680);
  });

  it('gives any plant of the pool once all are found, and clothes now and then', () => {
    const rand = seeded(11);
    const seen = new Set<string>();
    let clothes = 0;
    for (let i = 0; i < 400; i++) {
      const pick = pickSurprise(draw({ found: ['a', 'b', 'c', 'd'], clothes: ['cap'] }), rand);
      if (pick.kind === 'clothes') clothes++;
      else seen.add(pick.art);
    }
    expect([...seen].sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(clothes).toBeGreaterThan(60);
    expect(clothes).toBeLessThan(140);
  });

  it('keeps to the local plants when that is all the pool holds (IJseiland)', () => {
    const rand = seeded(5);
    for (let i = 0; i < 50; i++) {
      const pick = pickSurprise(draw({ pool: ['c', 'd'], found: ['c'] }), rand);
      expect(pick).toEqual({ kind: 'plant', art: 'd' });
    }
  });
});

describe('the special plants', () => {
  it('grow in number with every island, and none is in two islands', () => {
    expect(surprisePlants(0)).toEqual(SURPRISE.isles[0]);
    for (let i = 1; i < SURPRISE.isles.length; i++) expect(surprisePlants(i).length).toBeGreaterThan(surprisePlants(i - 1).length);
    expect(new Set(SURPRISE.plants).size).toBe(SURPRISE.plants.length);
  });
});
