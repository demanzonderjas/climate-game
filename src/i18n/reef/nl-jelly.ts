import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';
import { soonNl as soon } from './soon';

// De teksten van job kwal (Dutch is the source; English in en-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: soon('Kwal of zak?', ['Een schildpad eet kwallen. Maar een plastic zak lijkt op een kwal!', 'Zwem als schildpad door de zee.']),
};

export const text: JellyText = {};
