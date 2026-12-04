import type { MapPart } from './places';

// What job water adds to the Koraalzee's map (src/world/isles/koraal.ts spreads it in).
// Keep to the places in ./places.ts that are meant for this part.
//
// Nothing fixed: the drain pipe, the reed bed, the filter pit and what the job needs (spade, buckets, the pipe)
// change as the job goes on, so the layer draws them itself (src/world/reef/clear.ts). The village path from the
// pier already ends at the filter's field.

export const CLEAR_MAP: MapPart = { props: [], npcs: [], paths: [], ponds: [] };
