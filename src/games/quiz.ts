import type { Strings } from '../i18n';

type ItemId = keyof Strings['quiz']['items'];

// The statements themselves live in the language files; this is the answer key.
export const ANSWERS: Record<ItemId, boolean> = {
  weather: false,
  warmer: true,
  trees: true,
  invisible: false,
  solar: true,
  coldDay: false,
  car: true,
  ice: true,
  adults: false,
  greenhouse: false,
  windmill: true,
  lamp: false,
  meat: true,
  sea: true,
  repair: true,
  ozone: false,
  cows: true,
  plane: false,
  shower: true,
  bikeVsCar: true,
};
