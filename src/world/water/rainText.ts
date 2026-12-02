import type { JobPartText } from './kit';

/** The texts of catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved (src/i18n/water/nl-rain.ts and en-rain.ts). */
export type RainText = JobPartText & {
  /** The gutter run (RainScreens.tsx): lay sloping gutters from the roof to the barrel, and from the barrel to the garden. */
  gutter: {
    title: string;
    back: string;
    /** What to do, one for each of the three houses. */
    intro: string[];
    /** The buttons: let it rain, build on after a test that went wrong, and ready. */
    test: string;
    build: string;
    done: string;
    /** While the water runs. */
    running: string;
    /** How a test ended: straight into the drain (nothing built), onto the street, into the garden past the barrel, the barrel spills onto the street, and right. */
    drain: string;
    street: string;
    past: string;
    spill: string;
    right: string;
    /** After the second test that went wrong: the places light up. */
    way: string;
    /** A gutter cannot hang there. */
    noFit: string;
    /** Name tags in the picture. */
    barrel: string;
    garden: string;
    tray: string;
  };
};
