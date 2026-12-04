import type { JobText } from '../../world/isles/types';
import type { WarmText } from '../../world/reef/warm';
import { soonEn as soon } from './soon';

// The texts of job warm, kweek (English; Dutch is the source: nl-warm.ts).

export const jobs: Record<string, JobText> = {
  warm: soon('The sea is too warm', ['Measure how warm the water is at the buoys.', 'And see how coral turns white.']),
  kweek: soon('A coral nursery', ['Help new coral grow.', 'Hang pieces of coral on the tables under water.']),
};

export const text: WarmText = {};
