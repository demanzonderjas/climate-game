// How big things are drawn, in world units, measured against the child you play (about 75 tall).
// Buildings, trees and vehicles are drawn smaller than in real life so the world fits on a screen;
// small things (litter, flowers, fruit, animals) are kept in proportion to the child, a little
// bigger than real so they stay easy to see and to tap.

/** The child you play, from feet to the top of the head. */
export const KID = 75;

export const SIZE = {
  /** Litter lying around, and the things to sort on the later islands. */
  litter: 32,
  /** Something small in your hands (litter); tools and kits are bigger. */
  held: 26,
  heldBig: 40,
  /** Fruit for an animal, in your hands. */
  heldFood: 20,
  /** Fruit that fell out of a tree. */
  fruit: 22,
  coconut: 26,
  /** A packet of seeds in your hands. */
  gift: 36,
  stump: 36,
  /** The wheelie bins: a bit shorter than the child. */
  bin: 66,
  /** The planter with saplings. */
  crate: 76,
};

/**
 * How tall each plant stands once it grows in the ground, next to the child (75). Bigger than real
 * life for the small ones so they stay easy to see and to tap; the tall ones reach the child's
 * shoulder or over its head, and the trees (the blossom tree, willow, pine, palm) tower over it.
 */
const PLANT_H: Record<string, number> = {
  'g-forgetmenot': 40,
  'g-basil': 44,
  'g-arcticpoppy': 46,
  'g-marigold': 48,
  'g-potato': 56,
  'g-pepper': 62,
  'g-birdofparadise': 80,
  'g-bean': 90,
  'g-mangrove': 118,
  'g-clover': 34,
  'g-mushroom': 34,
  'g-snowdrop': 38,
  'g-kingcup': 40,
  'g-daisy': 42,
  'g-tulip': 46,
  'g-fritillary': 48,
  'g-cornflower': 48,
  'g-poppy': 50,
  'g-strawberry': 50,
  'g-flowerbox': 50,
  'g-pumpkin': 56,
  'g-iris': 64,
  'g-hibiscus': 66,
  'g-wheat': 68,
  'g-tomato': 72,
  'g-reed': 88,
  'g-corn': 92,
  'g-sunflower': 96,
  'g-blossom': 112,
  'g-willow': 126,
  'g-snowpine': 128,
  'g-palm': 150,
  // The surprise package's special plants of the later islands (SURPRISE in map.ts).
  'g-crowberry': 34,
  'g-dandelion': 36,
  'g-cloudberry': 36,
  'g-nasturtium': 40,
  'g-buttercup': 40,
  'g-carrot': 44,
  'g-cabbage': 44,
  'g-cottongrass': 46,
  'g-aloe': 52,
  'g-pineapple': 56,
  'g-lupine': 70,
  'g-meadowsweet': 70,
  'g-cattail': 90,
  'g-hollyhock': 104,
  'g-banana': 140,
};

/** A plant growing in the ground (`fallback` for one not in the list). */
export const plantH = (art: string, fallback = 44) => PLANT_H[art] ?? fallback;

/** Each animal by its picture: a ladybug is tiny, a cow is as tall as the child. */
const ANIMAL: Record<string, number> = {
  'g-ladybug': 22,
  bee: 24,
  mus: 26,
  'g-butterfly': 28,
  'g-bird': 28,
  clownvis: 28,
  'g-frog': 30,
  zeepaardje: 30,
  'g-hedgehog': 32,
  ijsvogel: 28,
  meerkoet: 34,
  kievit: 34,
  kluut: 40,
  reiger: 46,
  bever: 46,
  papegaaiduiker: 32,
  duif: 34,
  'g-duck': 54,
  'g-squirrel': 36,
  kip: 36,
  sneeuwuil: 38,
  'g-rabbit': 40,
  kat: 42,
  varken: 52,
  schaap: 56,
  pelikaan: 56,
  poolvos: 60,
  zeehond: 64,
  dolfijn: 60,
  'dolfijn-zij': 52,
  walrus: 66,
  rendier: 72,
  koe: 74,
  polarbear: 86,
};

export const animalH = (a: { art: string; fly?: boolean }) => ANIMAL[a.art] ?? (a.fly ? 30 : 40);
