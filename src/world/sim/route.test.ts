import { describe, expect, it } from 'vitest';
import { findRoute, steerAround, type RouteWorld } from './route';

const BODY = 13;
type Wall = { x0: number; y0: number; x1: number; y1: number };

/** A made-up island: a rectangle of ground with walls (boxes) on it and an optional costly strip. */
function island(walls: Wall[], cost: (x: number, y: number) => number = () => 0): RouteWorld {
  const w = 600;
  const h = 400;
  const walkable = (x: number, y: number) => x >= 0 && y >= 0 && x <= w && y <= h;
  const inWall = (x: number, y: number, room: number) =>
    walls.some((b) => x > b.x0 - room && x < b.x1 + room && y > b.y0 - room && y < b.y1 + room);
  return { w, h, walkable, standable: (x, y, room) => walkable(x, y) && !inWall(x, y, BODY + room), stepCost: cost };
}

/** Walks the way and says whether every step of it can be stood on. */
function walkable(world: RouteWorld, from: [number, number], way: [number, number][], to: [number, number]) {
  const pts = [from, ...way, to];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
    for (let k = 0; k <= n; k++) if (!world.standable(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, -2)) return false;
  }
  return true;
}

describe('findRoute', () => {
  it('needs no corners when the way is clear', () => {
    expect(findRoute(island([]), 50, 200, 550, 200)).toEqual([]);
  });

  it('goes round a wall in between', () => {
    const world = island([{ x0: 280, y0: 60, x1: 320, y1: 400 }]);
    const way = findRoute(world, 50, 300, 550, 300);
    expect(way.length).toBeGreaterThan(0);
    // Over the top of the wall, where the gap is.
    expect(Math.min(...way.map(([, y]) => y))).toBeLessThan(60);
    expect(walkable(world, [50, 300], way, [550, 300])).toBe(true);
  });

  it('leads as near as it can get to a place that cannot be stood on', () => {
    const world = island([{ x0: 400, y0: 150, x1: 500, y1: 250 }]);
    const way = findRoute(world, 50, 200, 450, 200);
    const last = way[way.length - 1] ?? [50, 200];
    expect(Math.hypot(last[0] - 450, last[1] - 200)).toBeLessThan(110);
    expect(world.standable(last[0], last[1], 0)).toBe(true);
  });

  it('walks round ground that costs extra rather than straight over it', () => {
    const strip = (x: number) => (x > 250 && x < 350 ? 5 : 0);
    const world = island([], (x, y) => (y > 100 ? strip(x) : 0));
    const way = findRoute(world, 50, 300, 550, 300);
    expect(way.length).toBeGreaterThan(0);
    expect(Math.min(...way.map(([, y]) => y))).toBeLessThanOrEqual(110);
  });
});

describe('steerAround', () => {
  const route = (world: RouteWorld, px: number, py: number) => (tx: number, ty: number) => findRoute(world, px, py, tx, ty);

  it('walks straight on when nothing is in front', () => {
    const world = island([]);
    const { dir, way } = steerAround(world, 100, 200, 1, 0, null, 0, 0, route(world, 100, 200));
    expect(dir).toEqual([1, 0]);
    expect(way).toBeNull();
  });

  it('turns aside when a post stands right in front, and keeps the way round', () => {
    const world = island([{ x0: 150, y0: 180, x1: 170, y1: 220 }]);
    const { dir, way } = steerAround(world, 100, 200, 1, 0, null, 0, 0, route(world, 100, 200));
    expect(way?.path.length).toBeGreaterThan(0);
    expect(Math.abs(dir[1])).toBeGreaterThan(0.1);
    expect(dir[0]).toBeGreaterThan(-0.5);
  });
});
