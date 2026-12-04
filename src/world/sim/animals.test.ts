import { describe, expect, it } from 'vitest';
import type { Animal } from '../geo';
import { errandPos, hovers, isBird, leapAt, LEAP_ROUND, nextLeg, nextRoam, roamPos, swimAt, type Roam, type RoamWorld } from './animals';

function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

const animal = (art: string, extra: Partial<Animal> = {}): Animal => ({ id: art, art, x: 500, y: 400, ...extra }) as Animal;
const FOX = animal('vos');
const BIRD = animal('mus', { fly: true });
const BEE = animal('bee', { fly: true });

/** An island of grass from 0 to 1000 by 0 to 800, a pond in the middle (no ground there), a street at y 600-640. */
function island(extra: Partial<RoamWorld> = {}): RoamWorld {
  const inPond = (x: number, y: number) => Math.hypot(x - 500, y - 200) < 80;
  const onIsland = (x: number, y: number) => x > 0 && x < 1000 && y > 0 && y < 800;
  const ground = (x: number, y: number) => onIsland(x, y) && !inPond(x, y);
  const may = (_x: number, y: number) => y < 600 || y > 640;
  return {
    onIsland,
    ground,
    may,
    covered: () => false,
    way: (x, y, tx, ty) => {
      for (let i = 1; i <= 20; i++) {
        const px = x + ((tx - x) * i) / 20;
        const py = y + ((ty - y) * i) / 20;
        if (!ground(px, py) || !may(px, py)) return false;
      }
      return true;
    },
    crossings: [],
    ...extra,
  };
}

const still = (x: number, y: number): Roam => ({ x, y, tx: x, ty: y, t0: 0, dur: 0, until: 0, flip: false });

describe('kinds', () => {
  it('tells insects from birds from animals on foot', () => {
    expect(hovers(BEE)).toBe(true);
    expect(isBird(BEE)).toBe(false);
    expect(isBird(BIRD)).toBe(true);
    expect(hovers(FOX) || isBird(FOX)).toBe(false);
  });
});

describe('positions', () => {
  it('a swimmer stays near its home', () => {
    for (let t = 0; t < 60; t += 0.7) {
      const p = swimAt(FOX, 2, t);
      expect(Math.hypot(p.x - FOX.x, p.y - FOX.y)).toBeLessThanOrEqual(Math.hypot(26, 26 * 0.4));
    }
  });

  it('a leaper goes back and forth past its home, round after round', () => {
    const a = animal('dolfijn');
    const xs: number[] = [];
    for (let t = 0; t < LEAP_ROUND * 4; t += 0.1) xs.push(leapAt(a, 0, t).x);
    expect(Math.min(...xs)).toBeLessThan(a.x - 200);
    expect(Math.max(...xs)).toBeGreaterThan(a.x + 200);
    // It moves smoothly: never a jump of more than a few pixels between frames a tenth of a second apart.
    for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i] - xs[i - 1])).toBeLessThan(40);
  });

  it('a roaming animal goes from the start of its leg to the end in its time', () => {
    const r: Roam = { x: 100, y: 100, tx: 300, ty: 100, t0: 10, dur: 4, until: 16, flip: false };
    expect(roamPos(FOX, 0, r, [0, 0], 9).x).toBe(100);
    expect(roamPos(FOX, 0, r, [0, 0], 12).x).toBeCloseTo(200);
    expect(roamPos(FOX, 0, r, [0, 0], 20).x).toBe(300);
    expect(roamPos(FOX, 0, undefined, [42, 43], 5)).toMatchObject({ x: 42, y: 43 });
  });

  it('an animal on an errand goes to the fruit, eats, and comes home', () => {
    const home = { x: 100, y: 100, lift: 0, flip: false };
    const e = { fruit: 'f1', art: 'g-apple', tx: 300, ty: 100, from: { x: 100, y: 100 }, t0: 0, go: 2 };
    expect(errandPos(FOX, e, home, 1).x).toBeCloseTo(200);
    expect(errandPos(FOX, e, home, 5)).toMatchObject({ x: 300, y: 100 });
    const back = { ...e, back: { from: { x: 300, y: 100 }, t0: 10 } };
    expect(errandPos(FOX, back, home, 11).x).toBeCloseTo(200);
    expect(errandPos(FOX, back, home, 13)).toBe(home);
  });
});

describe('nextRoam', () => {
  it('an animal on foot only goes where it may stand, can walk to, and is not hidden', () => {
    const random = seeded(3);
    const covered = (x: number, y: number) => x > 700 && y < 300;
    const world = island({ covered });
    let r = still(300, 400);
    for (let k = 0; k < 500; k++) {
      const next = nextRoam(FOX, r, world, random);
      if (next.x !== r.tx || next.y !== r.ty) {
        expect(world.ground(next.x, next.y)).toBe(true);
        expect(world.may(next.x, next.y)).toBe(true);
        expect(covered(next.x, next.y)).toBe(false);
        expect(world.way(r.tx, r.ty, next.x, next.y)).toBe(true);
      }
      r = nextLeg(FOX, r, next, k, random);
    }
  });

  it('takes a zebra crossing now and then, and goes over it', () => {
    const random = seeded(11);
    const crossings: [number, number][][] = [[[400, 590], [400, 650]]];
    const world = island({ crossings, may: () => true });
    let over = 0;
    for (let k = 0; k < 400; k++) {
      const next = nextRoam(FOX, still(420, 560), world, random);
      if (next.then) {
        over++;
        expect([next.x, next.y]).toEqual([400, 590]);
        expect(next.then).toEqual([400, 650]);
      }
    }
    expect(over).toBeGreaterThan(40);
  });

  it('a bird flies off now and then; a flight may cross what it could not walk over', () => {
    const random = seeded(5);
    let flights = 0;
    for (let k = 0; k < 300; k++) if (nextRoam(BIRD, still(500, 500), island(), random).flight) flights++;
    expect(flights).toBeGreaterThan(80);
    expect(flights).toBeLessThan(220);
  });

  it('stays put when there is nowhere to go', () => {
    const world = island({ ground: () => false });
    expect(nextRoam(FOX, still(300, 400), world, seeded(1))).toEqual({ x: 300, y: 400 });
  });
});

describe('nextLeg', () => {
  it('takes as long as the way at the animal\'s pace, then rests', () => {
    const next = nextLeg(FOX, still(100, 100), { x: 200, y: 100 }, 5, seeded(2));
    expect(next).toMatchObject({ x: 100, y: 100, tx: 200, ty: 100, t0: 5, flip: false });
    expect(next.dur).toBeGreaterThan(0);
    expect(next.until).toBeGreaterThan(5 + next.dur + 1.4);
    // Over a zebra crossing it goes on almost at once.
    const cross = nextLeg(FOX, still(100, 100), { x: 50, y: 100, then: [50, 200] }, 5, seeded(2));
    expect(cross.flip).toBe(true);
    expect(cross.until - (5 + cross.dur)).toBeCloseTo(0.3);
  });
});
