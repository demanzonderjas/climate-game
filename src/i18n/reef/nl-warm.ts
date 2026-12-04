import type { JobText } from '../../world/isles/types';
import type { WarmText } from '../../world/reef/warm';
import { soonNl as soon } from './soon';

// De teksten van job warm, kweek (Dutch is the source; English in en-warm.ts).

export const jobs: Record<string, JobText> = {
  warm: soon('De zee is te warm', ['Meet hoe warm het water is bij de boeien.', 'En kijk hoe koraal wit wordt.']),
  kweek: soon('Een kwekerij voor koraal', ['Help nieuw koraal groeien.', 'Hang stukjes koraal op de tafels onder water.']),
};

export const text: WarmText = {};
