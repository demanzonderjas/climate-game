import { ClearLayer } from './clear';

// Jobs 6 and 7 (`warm`, `kweek`): the warm sea, coral that turns white, the sour sea, and the coral nursery.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'warm.x', save part 'warm').
// Its places on the map are in ./warm-map.ts, its screens in ./warm-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-warm.ts.

/** The texts of this layer: `ReefText['warm']`, in src/i18n/reef/<nl|en>-warm.ts. */
export type WarmText = Record<string, string>;

export class WarmLayer extends ClearLayer {}
