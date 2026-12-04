import { TurtleLayer } from './turtle';

// Job 10 (`kwal`) and the open game "Jellyfish or bag?".
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'jelly.x', save part 'jelly').
// Its places on the map are in ./jelly-map.ts, its screens in ./jelly-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-jelly.ts.

/** The texts of this layer: `ReefText['jelly']`, in src/i18n/reef/<nl|en>-jelly.ts. */
export type JellyText = Record<string, string>;

export class JellyLayer extends TurtleLayer {}
