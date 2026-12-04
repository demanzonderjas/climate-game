import type { JobText } from '../../world/isles/types';
import type { PlasticText } from '../../world/reef/plastic';
import { soonNl as soon } from './soon';

// De teksten van job bron, kruimels (Dutch is the source; English in en-plastic.ts).

export const jobs: Record<string, JobText> = {
  bron: soon('Waar komt het plastic vandaan?', ['Het meeste plastic in zee komt van het land.', 'Volg een fles terug naar waar hij vandaan komt.']),
  kruimels: soon('Plastic kruimels', ['Plastic gaat nooit weg. Het wordt alleen kleiner.', 'Zeef het zand in het lab van Lani.']),
};

export const text: PlasticText = {};
