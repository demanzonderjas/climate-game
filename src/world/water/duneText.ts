import type { JobPartText } from './kit';

/** The texts of the coast: the fan test, marram grass, sand fences, the tide gate (src/i18n/water/nl-dune.ts and en-dune.ts). */
export type DuneText = JobPartText & {
  /**
   * The fan test (DuneWind.tsx): three little tests, each with two heaps of sand in front of a fan. You say which
   * heap you think it is (`ask`), switch the fan on, and see it (`right` when you thought so, `wrong` when not).
   */
  wind: {
    title: string;
    back: string;
    /** What you thought, shown before the fan goes on. */
    picked: string;
    /** The buttons: fan on, look under the sand, the next test, done. */
    fan: string;
    dig: string;
    next: string;
    done: string;
    /** What stands under each kind of heap. */
    heaps: { bare: string; grass: string; fence: string; open: string; whole: string; trodden: string };
    rounds: { ask: string; right: string; wrong: string }[];
    /** After the first test: the roots, laid bare. */
    roots: string;
    end: string;
  };
  /**
   * The tide gate (DuneTide.tsx): read the gauge and the forecast, and say whether the gate stays open or is shut.
   * `{n}` the mark the sea stands at, `{m}` how many marks the wind pushes it up, `{sum}` the two together,
   * `{red}` the mark of the red line.
   */
  tide: {
    title: string;
    back: string;
    intro: string;
    start: string;
    ask: string;
    /** The last round is today's real forecast. */
    real: string;
    open: string;
    shut: string;
    next: string;
    retry: string;
    done: string;
    /** On the scene: the red line, and Sami's forecast. */
    red: string;
    forecast: string;
    calm: string;
    storm: string;
    /** What happened, for each choice. */
    openGood: string;
    shutGood: string;
    openBad: string;
    shutBad: string;
    /** After a second miss: the sum, said out loud, and what follows from it. */
    count: string;
    countCalm: string;
    under: string;
    over: string;
    end: string;
    again: string;
  };
};
