import type { Screens } from './kit';
import { DroughtBudget } from './DroughtTank';
import { DroughtWeirs } from './DroughtPuzzle';
import './drought.css';

// The learning screens of a dry summer: the weirs, the wet marsh, the water tank sums.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('drought.<name>')`.

export const DROUGHT_SCREENS: Screens = {
  // The level puzzle at a weir in the polder: three stretches of ditch, three weirs, three fields.
  'drought.weirs': DroughtWeirs,
  // The sums in litres at the water tank: what fits in a day's drinking water.
  'drought.budget': DroughtBudget,
};
