import type { JobText } from '../../world/isles/types';
import type { TurtleText } from '../../world/reef/turtle';
import { soonEn as soon } from './soon';

// The texts of job schildpad (English; Dutch is the source: nl-turtle.ts).

export const jobs: Record<string, JobText> = {
  schildpad: soon('The turtle beach', ['The sea is rising and the sand is warm.', 'Help the turtle nests.']),
};

export const text: TurtleText = {};
