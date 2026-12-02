import type { SpongeText } from './spongeText';
import type { RainText } from './rainText';
import type { DikeText } from './dikeText';
import type { RiverText } from './riverText';
import type { DuneText } from './duneText';
import type { HeatText } from './heatText';
import type { DroughtText } from './droughtText';
import type { DrillText } from './drillText';
import type { JumpText } from './jumpText';

/** The texts of the layers of Waterland's engine, by task (WaterText.parts). */
export type WaterParts = {
  sponge: SpongeText;
  rain: RainText;
  dike: DikeText;
  river: RiverText;
  dune: DuneText;
  heat: HeatText;
  drought: DroughtText;
  drill: DrillText;
  jump: JumpText;
};
