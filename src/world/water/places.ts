import type { WaterThing } from './kit';
import { SPONGE_ART, SPONGE_THINGS } from './spongeMap';
import { RAIN_ART, RAIN_THINGS } from './rainMap';
import { DIKE_ART, DIKE_THINGS } from './dikeMap';
import { RIVER_ART, RIVER_THINGS } from './riverMap';
import { DUNE_ART, DUNE_THINGS } from './duneMap';
import { HEAT_ART, HEAT_THINGS } from './heatMap';
import { DROUGHT_ART, DROUGHT_THINGS } from './droughtMap';
import { DRILL_ART, DRILL_THINGS } from './drillMap';
import { JUMP_ART, JUMP_THINGS } from './jumpMap';

// Everything the layers put on Waterland, together: for scripts/check-isles.ts.

export const WATER_THINGS: WaterThing[] = [...SPONGE_THINGS, ...RAIN_THINGS, ...DIKE_THINGS, ...RIVER_THINGS, ...DUNE_THINGS, ...HEAT_THINGS, ...DROUGHT_THINGS, ...DRILL_THINGS, ...JUMP_THINGS];
export const WATER_ART: string[] = [...SPONGE_ART, ...RAIN_ART, ...DIKE_ART, ...RIVER_ART, ...DUNE_ART, ...HEAT_ART, ...DROUGHT_ART, ...DRILL_ART, ...JUMP_ART];
