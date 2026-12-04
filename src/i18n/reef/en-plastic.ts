import type { JobText } from '../../world/isles/types';
import type { PlasticText } from '../../world/reef/plastic';
import { soonEn as soon } from './soon';

// The texts of job bron, kruimels (English; Dutch is the source: nl-plastic.ts).

export const jobs: Record<string, JobText> = {
  bron: soon('Where does the plastic come from?', ['Most plastic in the sea comes from the land.', 'Follow a bottle back to where it came from.']),
  kruimels: soon('Plastic crumbs', ['Plastic never goes away. It only gets smaller.', "Sieve the sand in Lani's lab."]),
};

export const text: PlasticText = {};
