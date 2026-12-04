import { JellyLayer } from './jelly';

// Job 11 (`telling`): the big count, and the meeting of all islands that ends the game.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'ending.x', save part 'ending').
// Its places on the map are in ./ending-map.ts, its screens in ./ending-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-ending.ts.

/** The texts of this layer: `ReefText['ending']`, in src/i18n/reef/<nl|en>-ending.ts. */
export type EndingText = Record<string, string>;

export class EndLayer extends JellyLayer {}
