import { WarmLayer } from './warm';

// Job 8 (`kust`): mangroves along the creek and seagrass in the meadow.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'coast.x', save part 'coast').
// Its places on the map are in ./coast-map.ts, its screens in ./coast-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-coast.ts.

/** The texts of this layer: `ReefText['coast']`, in src/i18n/reef/<nl|en>-coast.ts. */
export type CoastText = Record<string, string>;

export class CoastLayer extends WarmLayer {}
