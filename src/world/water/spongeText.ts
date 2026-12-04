import type { JobPartText } from './kit';

/** The texts of the sponge town: the pour test, tiles out and plants in (the garden planner), the wadi (src/i18n/water/nl-sponge.ts and en-sponge.ts). */
export type SpongeText = JobPartText & {
  /** The pour test in the school yard: predict, pour, look. `{tray}` is one of `the`. */
  pour: {
    title: string;
    back: string;
    done: string;
    /** The button that goes on after the last tray. */
    next: string;
    /** The three trays: what stands under each one, and how a sentence names it ("the tiles"). */
    names: { tiles: string; grass: string; plants: string };
    the: { tiles: string; grass: string; plants: string };
    /** Predict: where will a puddle stay? Then: now pour ({tray}: your guess). */
    ask: string;
    guessed: string;
    mine: string;
    can: string;
    /** Let go of the watering can somewhere else; a tray that is wet already. */
    miss: string;
    wet: string;
    /** What you see after pouring on each tray, and (added to it) that there are more trays to do. */
    saw: { tiles: string; grass: string; plants: string };
    more: string;
    /** All three poured: was the guess right? ({tray}: your guess.) Then the second question. */
    rightGuess: string;
    wrongGuess: string;
    ask2: string;
    wrong2: string;
    help2: string;
    right2: string;
  };
  /** The flower sudoku: the plant crate is filled for a place. */
  flowers: {
    title: string;
    back: string;
    done: string;
    /** One line per level (six, see FLOWER_LEVELS): what to do, and the rule. */
    intro: string[];
    /** The flowers' names, by picture. */
    names: { 'g-poppy': string; 'g-cornflower': string; 'g-daisy': string; 'g-iris': string };
    /** An empty spot; tap a flower first; dropped beside the grid. */
    empty: string;
    pick: string;
    miss: string;
    /** It does not fit: one like it ({flower}) is in this row, column or block already; or it is just not the right one. */
    row: string;
    col: string;
    block: string;
    notHere: string;
    notHereBlock: string;
    /** Praise after a good one (one after another). All {n} are in: the crate is full. */
    good: string[];
    full: string;
  };
  /** The garden planner. */
  plan: {
    title: string;
    back: string;
    done: string;
    /** One line per garden (three), then the rule in short. */
    intro: string[];
    meter: string;
    /** What the two things you drag are called, and the three fixed things of the garden. */
    plants: string;
    tile: string;
    door: string;
    shed: string;
    gate: string;
    /** The path is broken: to the door, to the shed. After the second time: the tiles that blink stay. */
    cutDoor: string;
    cutShed: string;
    help: string;
    /** Still room: {n} more beds and the meter is full. The tree stays. Dropped beside the garden. */
    more: string;
    tree: string;
    miss: string;
    /** The meter is full and the paths are whole; the button that makes it rain; what you see then. */
    full: string;
    rain: string;
    rained: string;
  };
};
