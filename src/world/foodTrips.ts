// The food in the lorries on Boereneiland: where it comes from, how, how far, how many puffs of smoke it
// makes on the way, and whether it could grow on the island too. Truck.tsx shows the trips on a map of the
// world; farm.ts sends fewer lorries from the harbour the more of it you grow and sell yourself.

export type By = 'plane' | 'boat' | 'truck';
export type P = [number, number];
/** A crate in the lorry: where it comes from, how, how far, how many puffs of smoke, and whether it grows here. */
export type Trip = { art: string; route: P[]; by: By; km: number; smoke: number; grows: boolean };

/** The map picture (wereldkaart) is this big; everything on it is in these pixels. */
export const W = 1080;
export const H = 603;
/** Boereneiland, where the Netherlands are on the map. */
export const HOME: P = [522, 192];
/** Into port, through the Channel. */
const CHANNEL: P[] = [[485, 207], [510, 198], HOME];
const GIBRALTAR: P[] = [[515, 250], [488, 250], [468, 230], ...CHANNEL];
/**
 * The smoke is a rough share of the CO2 per kilo of food: a plane makes some 50 times as much per kilometre
 * as a big ship, a lorry some 5 to 10 times. So the apples from New Zealand (by ship, the longest trip) make
 * about as little as the tomatoes from Morocco (a short trip by lorry), and the beans by plane a lot.
 */
export const TRIPS: Trip[] = [
  { art: 'bonen', by: 'plane', km: 6700, smoke: 8, grows: true, route: [[622, 350], HOME] },
  { art: 'g-apple', by: 'boat', km: 19000, smoke: 2, grows: true, route: [[1003, 490], [960, 525], [860, 510], [760, 420], [690, 335], [655, 322], [630, 300], [607, 272], [598, 260], [560, 253], ...GIBRALTAR] },
  { art: 'bananen', by: 'boat', km: 10000, smoke: 1, grows: false, route: [[283, 343], [262, 322], [268, 305], [300, 290], [360, 270], [430, 240], [470, 215], ...CHANNEL.slice(1)] },
  { art: 'tomaat', by: 'truck', km: 2800, smoke: 2, grows: true, route: [[497, 263], [495, 245], [500, 225], [512, 205], HOME] },
  { art: 'cacao', by: 'boat', km: 7000, smoke: 1, grows: false, route: [[506, 340], [478, 342], [440, 318], [432, 280], [450, 245], [468, 225], ...CHANNEL] },
  { art: 'aardbeien', by: 'truck', km: 1900, smoke: 1, grows: true, route: [[498, 233], [512, 205], HOME] },
  { art: 'aardappel', by: 'boat', km: 5500, smoke: 1, grows: true, route: [[592, 262], [550, 252], ...GIBRALTAR] },
];

/** The foods in the lorries that could grow on the island: sell them at the market and they need no lorry. */
export const GROWS_HERE = TRIPS.filter((t) => t.grows).map((t) => t.art);
