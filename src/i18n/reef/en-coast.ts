import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';
import { soonEn as soon } from './soon';

// The texts of job kust (English; Dutch is the source: nl-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: soon('Mangroves and seagrass', ['Plant mangroves along the creek and seagrass in the bay.', 'Young fish hide there.']),
};

export const text: CoastText = {};
