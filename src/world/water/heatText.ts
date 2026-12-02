import type { JobPartText } from './kit';

/** The texts of a hot day: the heat goggles and the heat map, shade trees, the shade sail, opa Koos's cool day (src/i18n/water/nl-heat.ts and en-heat.ts). */
export type HeatText = JobPartText & {
  /** The six places, by id (square, tree, pond, dark, green, slide): what they are called on the heat map. */
  places: Record<string, string>;
  /**
   * What you hear when you measure a place, by id, with {deg}. Also `greenBare` (the shed's roof before it is
   * green) and `slideShade` (the slide once the sail hangs over it).
   */
  reads: Record<string, string>;
  /** The two ends of the legend. */
  scale: { cool: string; hot: string };
  /** The heat map screen. */
  map: {
    title: string;
    back: string;
    /** What to do, then: a colour that is right ({place}, {deg}, {colour}), one that is not, and the help after a second miss. */
    intro: string;
    right: string;
    wrong: string;
    hint: string;
    /** A colour let go beside the map. */
    beside: string;
    /** All six are coloured: what you see, the button that colours the rest of the village, and what that shows. */
    all: string;
    rest: string;
    lesson: string;
    /** The same, when the shade trees and the sail are there already. */
    lessonCool: string;
    done: string;
    legend: string;
    /** The five colours of the legend, from coolest to hottest: their names, and how to say their part of the scale ({from}, {to}). */
    colours: string[];
    upTo: string;
    between: string;
    from: string;
  };
  /** Opa Koos's day on the clock. */
  day: {
    title: string;
    back: string;
    intro: string;
    /** The five times of the day, from early to night: a short name and what the clock says. */
    times: { name: string; clock: string }[];
    outside: string;
    opa: string;
    /** What opa does, by id (walk, curtains, rest, plants, window): its name, why its time is right, and a nudge when it is not. */
    acts: Record<string, { name: string; right: string; wrong: string }>;
    /** After a second miss: the right time blinks. */
    hint: string;
    /** A time that would do as well, but is taken by the walk; and a time that has its picture already. */
    also: string;
    taken: string;
    /** A picture let go beside the day. */
    beside: string;
    /** Then the glasses of water: one at every time ({n} still to go). */
    drink: string;
    drinkMore: string;
    glass: string;
    /** The whole day is planned ({out} and {in}: the hottest it gets outside, and at opa's). */
    done: string;
    close: string;
  };
};
