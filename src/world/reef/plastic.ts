import { NetLayer } from './nets';

// Jobs 3 and 4 (`bron`, `kruimels`): where sea plastic comes from, and that it only gets smaller. Also the drifting-plastic system.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'plastic.x', save part 'plastic').
// Its places on the map are in ./plastic-map.ts, its screens in ./plastic-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-plastic.ts.

/** The texts of this layer: `ReefText['plastic']`, in src/i18n/reef/<nl|en>-plastic.ts. */
export type PlasticText = Record<string, string>;

export class PlasticLayer extends NetLayer {}
