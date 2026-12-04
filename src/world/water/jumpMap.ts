import type { WaterThing } from './kit';
import { s } from './spread';

// Where everything of this job stands, and what it needs: plain data, no engine (scripts/check-isles.ts reads it too).
// docs/waterland-plan.md: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.

/**
 * The post of the pole-jump game: a rack of vault poles on the north bank of the polder's north ditch (the one
 * at y=640, which the punt does not use), half-way between the weir's hand wheel at (800, 608) and the pool at
 * the weather station's landing stage. You pass it on the way to Sami's weather station.
 * (Not on the west bank of the ditch at x=620: there the sails of the pumping mill hang over it.)
 */
export const JUMP_POST: [number, number] = [s(900), s(640) - 42];
export const JUMP_POST_H = 110;
/** From how far the post offers the game. */
export const JUMP_REACH = 84;
/** The take-off board on the edge of the ditch, in front of the rack: flat on the ground (drawn by the jump feature). */
export const JUMP_BOARD = { x: JUMP_POST[0] - 14, y: JUMP_POST[1] + 6, w: 28, h: 20 };

/** The pictures this job uses: the engine loads them, the check makes sure they exist. */
export const JUMP_ART: string[] = [
  // In the world: the rack of poles. In the game: the pole, the prize, the polder behind the ditches (well and sodden).
  'jump-paal', 'jump-stok', 'jump-klomp', 'jump-polder', 'jump-polder-nat',
  // Who watches: sheep, the stork, a frog and a duck; reeds and a pollard willow on the banks.
  'schaap', 'ooievaar', 'g-frog', 'g-duck', 'riet', 'knotwilg', 'lock',
];

/** What stands where (checked: on land, out of the water, not inside something else, reachable from the pier). */
export const JUMP_THINGS: WaterThing[] = [{ n: 'jump-post', at: JUMP_POST, r: 16, tall: JUMP_POST_H, kind: 'touch' }];
