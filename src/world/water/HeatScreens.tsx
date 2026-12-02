import { HeatDay } from './HeatDay';
import { HeatMapScreen } from './HeatMapScreen';
import type { Screens } from './kit';

// The learning screens of a hot day: the heat goggles and the heat map, shade trees, the shade sail, opa Koos's cool day.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('heat.<name>')`.

export const HEAT_SCREENS: Screens = {
  // Colour the heat map from the key (HeatMapScreen.tsx).
  'heat.map': HeatMapScreen,
  // Opa Koos's day on the clock (HeatDay.tsx).
  'heat.day': HeatDay,
};
