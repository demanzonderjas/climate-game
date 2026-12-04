import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';
import { soonEn as soon } from './soon';

// The texts of job water (English; Dutch is the source: nl-clear.ts).

export const jobs: Record<string, JobText> = {
  water: soon('Clean water for the reef', ['Dirty water from the pipe makes the reef ill.', 'Build a filter of sand and reeds.']),
};

export const text: ClearText = {};
