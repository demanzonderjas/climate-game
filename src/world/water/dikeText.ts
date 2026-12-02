import type { DikeKind } from './dikeMap';
import type { JobPartText } from './kit';

/** The texts of look after the dike: five weak spots, the sheep, building the dike in cross-section (src/i18n/water/nl-dike.ts and en-dike.ts). */
export type DikeText = JobPartText & {
  /** What Jet says when she hands you her list. */
  give: string[];
  /** The five kinds of weak spot, as they stand on Jet's list (the job card). */
  kinds: Record<DikeKind, string>;
  /** On the job card, a weak spot you found but did not close yet ({what}). */
  open: string;
  /** What you hear when you find one: what it is, and why it makes the dike weak. */
  found: Record<DikeKind, string>;
  /** The build screen (DikeScreens.tsx): build the dike in cross-section and test it with a wave. */
  build: {
    title: string;
    back: string;
    /** What to do first: drag the three layers into the dike. */
    intro: string;
    /** All three are in: now the foot. */
    foot: string;
    /** A layer was dropped beside the dike. */
    other: string;
    /** A layer was picked with a tap: now tap where it goes. */
    pick: string;
    /** The three things to build with, and the three places in the dike they can go. */
    parts: { sand: string; clay: string; grass: string };
    zones: { core: string; coat: string; skin: string };
    /** The line the high water comes up to, and the buttons that make the foot narrower and wider. */
    mark: string;
    narrower: string;
    wider: string;
    test: string;
    /** While the wave rolls in. */
    wave: string;
    /** Why the wave washed the dike away, by what was wrong. */
    why: { skinSand: string; skinClay: string; coatSand: string; steep: string };
    again: string;
    /** After a second miss: how it should be (the layers, the foot). */
    hintOrder: string;
    hintFoot: string;
    /** The dike held: what each part does. */
    held: string;
    done: string;
  };
};
