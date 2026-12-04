// How long finding a way takes on a big made-up island with a maze of walls: `npx tsx scripts/bench-route.ts`.
import { findRoute, type RouteWorld } from '../src/world/sim/route';

const w = 4000;
const h = 3000;
// Walls across the island with a gap at alternating ends: the way has to zigzag through all of them.
const walls = Array.from({ length: 12 }, (_, i) => ({ x: 300 + i * 300, gapTop: i % 2 === 0 }));
const world: RouteWorld = {
  w,
  h,
  walkable: (x, y) => x >= 0 && y >= 0 && x <= w && y <= h,
  standable: (x, y, room) =>
    x >= 0 && y >= 0 && x <= w && y <= h &&
    !walls.some((b) => Math.abs(x - b.x) < 20 + 13 + room && (b.gapTop ? y > 300 : y < h - 300)),
  stepCost: () => 0,
};
let calls = 0;
const stand = world.standable;
world.standable = (x, y, r) => (calls++, stand(x, y, r));
const runs = 20;
let corners = 0;
const t0 = performance.now();
for (let k = 0; k < runs; k++) corners = findRoute(world, 100, 1500, 3900, 1500).length;
console.log(`${((performance.now() - t0) / runs).toFixed(1)} ms a way (${corners} corners, ${Math.round(calls / runs)} standable calls)`);
