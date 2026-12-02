import type { BudgetAskId, BudgetNeedId, BudgetUseId } from './droughtLitres';
import type { JobPartText } from './kit';

/** The texts of a dry summer: the weirs, the wet marsh, the water tank sums (src/i18n/water/nl-drought.ts and en-drought.ts). */
export type DroughtText = JobPartText & {
  /** `labels`: weir, weirAgain, take, plant, drain, tank, tankAgain. */
  labels: Record<'weir' | 'weirAgain' | 'take' | 'plant' | 'drain' | 'tank' | 'tankAgain', string>;
  /** `hints`: what is said in the world. `{n}`: how many are left. */
  hints: Record<'marshDry' | 'toSpot' | 'planted' | 'reedsDone' | 'drainShut' | 'marshWet' | 'weirSet' | 'weirsDone', string>;
  /** The weir puzzle (DroughtPuzzle.tsx). */
  weirs: {
    title: string;
    back: string;
    /** What each round asks, and what it showed once it is right. */
    rounds: { ask: string; right: string }[];
    /** The word on a field: too dry, right, too wet. */
    states: { dry: string; ok: string; flood: string };
    /** Names on the picture: where the water comes from and where it goes. */
    signs: { inflow: string; canal: string };
    /** Help after a few tries: `{field}` and `{weir}` are numbers, counted from the left. */
    help: { dryUp: string; floodDown: string; marks: string };
    /** While it is not right yet, after a first try. */
    notYet: string;
    done: string;
  };
  /** The water tank sums (DroughtTank.tsx). */
  budget: {
    title: string;
    back: string;
    /** `{n}`: which day. */
    day: string;
    /** The units, one and many, and how a bucket and litres belong together. */
    units: { bucket: [string, string]; litre: [string, string] };
    bucketIs: string;
    /** What the day needs, by the id of the need. */
    needs: Record<BudgetNeedId, string>;
    /** The ways to meet a need, by their id. */
    uses: Record<BudgetUseId, string>;
    /** Working out what something costs: `{a}` times, `{b}` each, `{unit}`. By the id of the way. */
    asks: Record<BudgetAskId, string>;
    askWrong: string;
    /** Counted out together: `{sum}` is the sum with its answer. */
    askHelp: string;
    askRight: string;
    /** Choosing what fits: `{tank}` and `{unit}`; the tank on a dry day. */
    choose: string;
    chooseDry: string;
    /** Not every need has a way yet. */
    missing: string;
    test: string;
    /** It does not fit: `{n}` too much. And the way out, after a second try. */
    over: string;
    overHelp: string;
    /** It fits; how much is left? `{tank}`, `{used}`, `{unit}`. */
    fits: string;
    leftWrong: string;
    leftHelp: string;
    /** `{n}` and `{unit}` are left. */
    left: string;
    leftNone: string;
    /** On the tank: where it is full, what is left in it, what you are short; and what a way costs that takes nothing out of the tank. */
    full: string;
    free: string;
    short: string;
    nothing: string;
    go: string;
    next: string;
    done: string;
    /** What the day showed, for each day. */
    lessons: string[];
  };
};
