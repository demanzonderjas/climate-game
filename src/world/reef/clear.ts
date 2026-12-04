import { PlasticLayer } from './plastic';

// Job 5 (`water`): dirty water from the drain, the reed filter, and the clear-or-murky lagoon.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'clear.x', save part 'clear').
// Its places on the map are in ./clear-map.ts, its screens in ./clear-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-clear.ts.

/** The texts of this layer: `ReefText['clear']`, in src/i18n/reef/<nl|en>-clear.ts. */
export type ClearText = Record<string, string>;

export class ClearLayer extends PlasticLayer {}
