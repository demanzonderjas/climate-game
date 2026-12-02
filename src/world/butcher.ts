// The slaughterhouse and the butcher's on Boereneiland (the farm job 'butcher', see farm.ts).
//
// You lead an animal from the farm to the slaughterhouse: it walks in through the door, the door closes,
// and a little later what it gives comes out in a crate. Nothing else is shown: no blood, nothing scary.
// That animal is gone from the farm for good (one pig fewer in the sty). You carry the crate to Ruud the
// butcher, and behind his counter (Slagerij.tsx) you sort the meat, work out how much feed it cost, and
// think about how often you eat meat. Less meat, not never.

/** The animals the job asks for, in this order: first a pig, then a hen, then a cow from the meadow. */
export type Beast = 'pig' | 'hen' | 'cow';
export const BEASTS: Beast[] = ['pig', 'hen', 'cow'];
export const BEAST_ART: Record<Beast, 'varken' | 'kip' | 'koe'> = { pig: 'varken', hen: 'kip', cow: 'koe' };
/** How tall each animal is drawn on the farm. */
export const BEAST_H: Record<Beast, number> = { pig: 52, hen: 34, cow: 74 };

/** What comes out of the slaughterhouse, by animal (pictures). */
export const MEAT: Record<Beast, string[]> = {
  pig: ['worst', 'ham', 'karbonade', 'spek'],
  hen: ['kippenpoot', 'kipfilet'],
  cow: ['biefstuk', 'gehakt', 'burger'],
};

/** On the farm at first: pigs in the sty (besides the one you can pet) and hens in the coop. */
export const PIGS = 2;
export const HENS = 5;

export const SLAUGHTER_H = 200;
export const BUTCHER_H = 220;
/** Where the door is on the slaughterhouse picture, from the point it stands on (parts of its height). */
export const DOOR: [number, number] = [-0.14, 0.15];
/** Where the crate with the meat waits, from the slaughterhouse's point (pixels). */
export const CRATE: [number, number] = [52, 40];
export const CRATE_H = 50;
/** Where the butcher's door is on its picture (parts of its height). */
export const SHOP_DOOR: [number, number] = [0.29, 0.04];

/** Seconds: walking in through the door, the door shut until the meat comes out, between two pieces. */
export const WALK_IN = 1.6;
export const INSIDE = 6;
export const OUT_GAP = 0.4;
