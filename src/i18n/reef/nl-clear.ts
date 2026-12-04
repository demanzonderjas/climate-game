import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';
import { soonNl as soon } from './soon';

// De teksten van job water (Dutch is the source; English in en-clear.ts).

export const jobs: Record<string, JobText> = {
  water: soon('Schoon water voor het rif', ['Vies water uit de pijp maakt het rif ziek.', 'Bouw een filter van zand en riet.']),
};

export const text: ClearText = {};
