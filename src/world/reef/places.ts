import type { ReactNode } from 'react';
import type { P } from '../geo';
import type { Npc, Prop } from '../isles/types';
import type { ReefEngine } from './index';
import type { ReefText } from './types';

// What the parts of the Koraalzee share, so each job's layer can be built in its own files.
//
// Every later job (docs/koraalzee-plan.md, jobs 3 to 11) is one part: a layer of the engine (./<part>.ts),
// what it adds to the map (./<part>-map.ts), its screens (./<part>-screens.tsx) and its texts
// (src/i18n/reef/<nl|en>-<part>.ts). The parts in order, each layer extending the one before:
//   plastic (bron, kruimels) > clear (water) > warm (warm, kweek) > coast (kust) > turtle (schildpad)
//   > jelly (kwal) > ending (telling)
//
// The map of the whole island is src/world/isles/koraal.ts. The places below say where each part may build,
// so the parts do not end up on top of each other. The island is 2800 × 2250; the lagoon is the oval
// around (1400, 640), 720 × 360 across its half-axes; the beach runs all round the coast.

/** What a part adds to the island's map. */
export type MapPart = {
  props: Prop[];
  npcs: Npc[];
  paths: P[][];
  /** More water: ovals, drawn and kept off-limits like the lagoon. */
  ponds: { x: number; y: number; rx: number; ry: number }[];
};

/** A part's learning screens, by the id its layer opens them with (`openScreen(id)`). */
export type ScreenMap = Record<string, (p: { engine: ReefEngine; rt: ReefText; debug?: boolean; close: () => void }) => ReactNode>;

/**
 * Where each part builds (centres; each part draws and places its own things there).
 * - The creek: a little river from the village to the sea in the west. Plastic (the boom across its mouth),
 *   coast (mangroves along its banks).
 * - The village, south-west, between the beach hut and the pier: drain, bin, street lamps, the reed filter.
 *   Plastic (drain grate, bin lid), clear (reed filter and the pipe), turtle (shields on the street lamps).
 * - The turtle beach: the south-east stretch of the beach, east of the pier. Turtle.
 * - The seagrass meadow: the shallow north-east of the lagoon. Coast (and the seahorse comes back there).
 * - The nursery tables: the shallow south-west of the lagoon, near the boathouse. Warm (kweek).
 * - The thermometer buoys of the warm job are the dive buoys of the snorkel trail (KORAAL_REEF.buoys).
 * - Lani's reef lab (KORAAL_REEF.lab) holds the screens of kruimels, the water test, the sour-sea test and
 *   the count board; the open game "Jellyfish or bag?" starts from a post on the turtle beach.
 */
export const PLACES = {
  /** The creek, from its head in the village to its mouth in the sea, and how wide its water is. */
  creek: { line: [[800, 1470], [660, 1330], [480, 1200], [300, 1100], [150, 1050]] as P[], width: 46 },
  village: { x: 1020, y: 1560 },
  /** Where the drain runs out into the creek's head, and the village's overflowing bin. */
  drain: [830, 1470] as P,
  bin: [1080, 1500] as P,
  /** The field where the reed filter is built, between the drain and the creek. */
  filter: [700, 1560] as P,
  /** The village's street lamps, near the turtle beach. */
  lamps: [[1560, 1700], [1720, 1650], [1880, 1580]] as P[],
  /** The turtle beach: the stretch of beach between these angles (degrees, 0 = east, 90 = south), and its post. */
  turtleBeach: { from: 40, to: 75 },
  turtlePost: [2050, 1640] as P,
  meadow: { x: 1850, y: 460, rx: 200, ry: 110 },
  nursery: { x: 1050, y: 860, rx: 140, ry: 60 },
};
