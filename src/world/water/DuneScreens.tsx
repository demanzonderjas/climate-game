import './dune.css';
import { DuneTide } from './DuneTide';
import { DuneWind } from './DuneWind';
import type { Screens } from './kit';

// The learning screens of the coast: the fan test, marram grass, sand fences, the tide gate.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('dune.<name>')`.

export const DUNE_SCREENS: Screens = {
  // Predict, then test, with blowing: which heap of sand does the wind take? (DuneWind.tsx)
  'dune.wind': DuneWind,
  // Read two things and decide: the tide gauge and the forecast. (DuneTide.tsx)
  'dune.tide': DuneTide,
};
