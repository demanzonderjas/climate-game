import type { WxMix } from './weather';
import * as M from './map';
import type { Relief } from './relief';

// What every island has, whatever happens on it: its shape, its colours, where the
// boat lies and which animals live there. The engine draws and walks with only this.

export type P = [number, number];
/** A colour for when the island is sick and one for when it is healthy. */
export type Two = [string, string];

export type Theme = {
  sea: Two;
  sand: Two;
  grass: Two;
  grassEdge: Two;
  tuft: Two;
  pathEdge: Two;
  path: Two;
  pond: Two;
  pondEdge: Two;
  /** The colour (r, g, b) of the haze over a sick island, and how thick it is at its worst (0-1). */
  haze: [number, number, number];
  hazeMax: number;
  /** Clouds of smoke drifting over the island while it is sick. */
  smog: boolean;
  /** Which weather comes how often here (see weather.ts); without it, the usual Dutch mix. */
  weather?: WxMix;
  /** The coast is a shelf of ice: a blue cliff face under the edge of the land. */
  shelf?: Two;
  /** Snow instead of grass: wind ripples and glints where the tufts would be. */
  snow?: boolean;
};

export type Animal = {
  id: string;
  art: string;
  x: number;
  y: number;
  /** The animal comes back when the island is at least this healthy (0-100). */
  at: number;
  fly?: boolean;
  /** Swims: it wanders further and has no shadow. */
  swim?: boolean;
  /** A swimmer that dives along under the surface and leaps out of the water in arcs, like a dolphin. */
  leap?: boolean;
};

export type Geo = {
  w: number;
  h: number;
  start: { x: number; y: number };
  /** Outline of the beach, and of the grass inside it. */
  sand: P[];
  grass: P[];
  /** Water you cannot walk through. */
  ponds: { x: number; y: number; rx: number; ry: number }[];
  /**
   * Patches of another green (a hill, a wood) drawn on the grass. With a `rise` the patch is raised
   * ground (a terp, a mound) that many units high: drawn with a slope, and what stands on it stands higher (rise.ts).
   */
  patches: { x: number; y: number; rx: number; ry: number; colour: Two; rise?: number }[];
  paths: P[][];
  /**
   * Narrow garden paths from a door to the nearest path, drawn like the paths but thinner. They may run right up to
   * a building (the paths may not: scripts/check-isles.ts), so a house stands on its street and not loose in the grass.
   */
  lanes?: P[][];
  pier: { x: number; y: number; w: number; h: number };
  boat: { x: number; y: number };
  /** Oma Tine's shop. */
  shop: { x: number; y: number };
  animals: Animal[];
  /**
   * Flowers that come up by themselves once the island is at least `at` percent healthy.
   * They can be lifted and planted somewhere else, like the flowers the player buys.
   */
  flowers?: { art: string; x: number; y: number; at: number }[];
  /** Hills, a glacier, ice and rocks drawn on the ground (see relief.ts). */
  relief?: Relief;
  theme: Theme;
};

/** Kanjereiland, the first island. Everything that stands on it is in map.ts. */
export const KANJER: Geo = {
  w: M.WORLD.w,
  h: M.WORLD.h,
  start: M.START,
  sand: M.SAND,
  grass: M.GRASS,
  ponds: [M.POND],
  patches: [
    { ...M.FOREST, colour: ['#979b77', '#6cc74c'] },
    { ...M.HILL, colour: ['#adaf87', '#9ae36c'] },
    { x: M.HILL.x - 10, y: M.HILL.y - 16, rx: M.HILL.rx * 0.68, ry: M.HILL.ry * 0.66, colour: ['#b4b68f', '#aceb7d'] },
  ],
  paths: M.PATHS,
  pier: M.PIER,
  boat: M.BOAT,
  shop: M.SHOP,
  animals: M.ANIMALS.map((a) => ({ ...a, swim: a.id === 'duck' })),
  flowers: M.FLOWERS,
  theme: {
    sea: ['#7f9aa3', '#3db8f0'],
    sand: ['#c9bd9c', '#ffe7a6'],
    grass: ['#a2a57d', '#83d65b'],
    grassEdge: ['#8f9470', '#6cc447'],
    tuft: ['#8d9270', '#62b945'],
    pathEdge: ['#a39a7c', '#d9bd84'],
    path: ['#c4ba9b', '#f6dfa8'],
    pond: ['#7e8f86', '#5cc8f4'],
    pondEdge: ['#b0a587', '#e9d49b'],
    haze: [122, 108, 92],
    hazeMax: 0.34,
    smog: true,
  },
};
