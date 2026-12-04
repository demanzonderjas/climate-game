import type { JobPartText } from './kit';

/** The texts of the pole-jump game (fierljeppen) over the ditches: open at all times, and also a job: jump the first two courses (src/i18n/water/nl-jump.ts and en-jump.ts). */
export type JumpText = JobPartText & {
  /** The game itself (JumpGame.tsx). */
  game: {
    title: string;
    back: string;
    /** The first time: what fierljeppen is. */
    story: string[];
    toCourses: string;
    /** The five courses, by name; how many ditches a course has; a course that is not open yet. */
    courses: string[];
    row: { one: string; many: string };
    locked: string;
    /** How the island's health shows in the ditches: while it cannot cope, half-way, and when it copes. */
    isle: { sick: string; mid: string; well: string };
    /** How to play, a line per thing to do (`auto`: instead of `climb`, where the climbing goes by itself). */
    how: { run: string; climb: string; auto: string; let: string };
    keys: string;
    start: string;
    /** The buttons while you jump. */
    buttons: { run: string; plant: string; wait: string; let: string; climb: string; again: string; next: string };
    /** Top left while you jump: which ditch of the row, and your best jump over it. */
    ditch: string;
    best: string;
    /** The mark for a decimal ("4,6"), and a distance on the flag where you land. */
    decimal: string;
    flag: string;
    /** Words that pop up for a moment. `plant`: an early, a good and a perfect take-off. */
    pops: { early: string; plant: string[]; top: string; over: string; wait: string; land: string; flop: string; record: string; splash: string[]; now: string };
    /** Why you got wet, and what to do about it. */
    why: { edge: string; plant: string; early: string; low: string; slip: string };
    /** After two misses at one ditch: the way is shown. */
    help: string;
    result: {
      win: string;
      dry: string;
      wet: { one: string; many: string };
      line: string;
      record: string;
      /** While the island cannot cope yet: how to make the jumping easier. */
      tip: string;
      all: string;
      again: string;
      next: string;
      done: string;
    };
  };
};
