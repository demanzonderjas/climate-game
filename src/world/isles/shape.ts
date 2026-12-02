import type { Geo, P, Theme } from '../geo';

// Helpers to lay out an island: every island is a wobbly oval with a beach around the
// green, the pier at the bottom and paths in the shape of a cross.

/** A wobbly oval: points around (cx, cy), each a bit further out or in than the last. */
export function ring(cx: number, cy: number, rx: number, ry: number, wobble: number[]): P[] {
  return wobble.map((f, i) => {
    const a = (i / wobble.length) * Math.PI * 2 - Math.PI / 2;
    return [Math.round(cx + Math.cos(a) * rx * f), Math.round(cy + Math.sin(a) * ry * f)];
  });
}

/** The measures every island shares, so the boat and the shop are where you expect them. */
export const BASE = {
  w: 1900,
  h: 1500,
  cx: 950,
  cy: 720,
  pier: { x: 870, y: 1262, w: 60, h: 168 },
  boat: { x: 990, y: 1420 },
};

/** The outline of an island: the beach, and the green inside it. */
export function coast(wobble: number[], rx = 800, ry = 598): Pick<Geo, 'sand' | 'grass'> {
  return {
    sand: ring(BASE.cx, BASE.cy, rx, ry, wobble),
    grass: ring(BASE.cx, BASE.cy - 14, rx - 96, ry - 84, wobble),
  };
}

/** Paths in a cross: from the pier up to the middle, then west, east and (if `north`) north. */
export function cross(my = 760, north = true): P[][] {
  const paths: P[][] = [
    [[900, 1300], [900, 1050], [900, my]],
    [[900, my], [650, my - 40], [400, my - 60]],
    [[900, my], [1150, my - 40], [1420, my - 60]],
  ];
  if (north) paths.push([[900, my], [900, 520], [900, 330]]);
  return paths;
}

export const SEA: Theme['sea'] = ['#7f9aa3', '#3db8f0'];
