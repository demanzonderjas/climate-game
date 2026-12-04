import { CoastLayer } from './coast';

// Job 9 (`schildpad`): the turtle beach, the rising sea and warm sand.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'turtle.x', save part 'turtle').
// Its places on the map are in ./turtle-map.ts, its screens in ./turtle-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-turtle.ts.

/** The texts of this layer: `ReefText['turtle']`, in src/i18n/reef/<nl|en>-turtle.ts. */
export type TurtleText = Record<string, string>;

export class TurtleLayer extends CoastLayer {}
