import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';
import { soonEn as soon } from './soon';

// The texts of job kwal (English; Dutch is the source: nl-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: soon('Jellyfish or bag?', ['A turtle eats jellyfish. But a plastic bag looks like a jellyfish!', 'Swim through the sea as a turtle.']),
};

export const text: JellyText = {};
