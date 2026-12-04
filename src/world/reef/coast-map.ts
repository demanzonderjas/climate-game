import type { MapPart } from './places';

// What job kust adds to the Koraalzee's map (src/world/isles/koraal.ts spreads it in).
// Keep to the places in ./places.ts that are meant for this part.
//
// The mangroves, the crate of seedlings, the spade, the mud banks of the creek and the buoy over the seagrass
// meadow change with the job, so the layer draws them itself (./coast.ts). Here only the way to the creek bank.

export const COAST_MAP: MapPart = {
  props: [],
  npcs: [],
  // From the path to the harbour down to the crate on the creek's north bank.
  paths: [[[800, 1112], [700, 1170], [660, 1196]]],
  ponds: [],
};
