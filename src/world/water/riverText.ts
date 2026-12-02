import type { JobPartText } from './kit';

/** The three rivers of the sand table: narrow between high dikes, with a floodplain, with a floodplain and a side channel. */
export type RiverModel = 'narrow' | 'plain' | 'channel';

/** The texts of room for the river: the sand table, the side channel, the sheep to the mound, the inlet (src/i18n/water/nl-river.ts and en-river.ts). */
export type RiverText = JobPartText & {
  /** The sand table (RiverScreens.tsx): predict which river keeps the town driest, pour, and read the gauges. */
  table: {
    title: string;
    back: string;
    /** What each river is called, and what you see when the water has come ({n}: wet stripes on the gauge). */
    names: Record<RiverModel, string>;
    seen: Record<RiverModel, string>;
    /** Step 1, the guess: the question, what you chose ({name}), and the button to go and test it. */
    guess: string;
    guessed: string;
    test: string;
    /** Step 2, pouring: what to do, while the water comes, and the label under a gauge ({n}). */
    pour: string;
    pouring: string;
    high: string;
    /** Step 3, reading: the question, a wrong answer, and the answer shown after a second one ({n}). */
    ask: string;
    wrong: string;
    show: string;
    /** Step 4: you had guessed it, or you had guessed another one ({name}); then why it is so. */
    rightGuess: string;
    otherGuess: string;
    next: string;
    why: string;
    done: string;
    /** What the things to drag are called (for screen readers). */
    flag: string;
    can: string;
  };
};
