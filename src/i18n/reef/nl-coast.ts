import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';
import { soonNl as soon } from './soon';

// De teksten van job kust (Dutch is the source; English in en-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: soon('Mangroven en zeegras', ['Plant mangroven langs de kreek en zeegras in de baai.', 'Daar schuilen jonge vissen.']),
};

export const text: CoastText = {};
