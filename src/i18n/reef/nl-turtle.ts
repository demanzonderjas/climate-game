import type { JobText } from '../../world/isles/types';
import type { TurtleText } from '../../world/reef/turtle';
import { soonNl as soon } from './soon';

// De teksten van job schildpad (Dutch is the source; English in en-turtle.ts).

export const jobs: Record<string, JobText> = {
  schildpad: soon('Het schildpaddenstrand', ['De zee stijgt en het zand is warm.', 'Help de nesten van de schildpadden.']),
};

export const text: TurtleText = {};
