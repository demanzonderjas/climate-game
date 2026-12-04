import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';
import { soonNl as soon } from './soon';

// De teksten van job telling (Dutch is the source; English in en-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: soon('De grote telling', ['Duik nog één keer en tel opnieuw.', 'Wat is er veranderd?']),
};

export const text: EndingText = {};
