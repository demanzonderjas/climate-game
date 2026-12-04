import type { P } from '../geo';
import type { ClearText } from './clear';
import type { CoastText } from './coast';
import type { EndingText } from './ending';
import type { JellyText } from './jelly';
import type { PlasticText } from './plastic';
import type { TurtleText } from './turtle';
import type { WarmText } from './warm';

// What the Koraalzee has besides an ordinary island (src/world/isles/koraal.ts), and the texts of its own
// things (src/i18n/reef). See docs/koraalzee-plan.md.

/** An oval: the lagoon, a reef patch. */
export type Oval = { x: number; y: number; rx: number; ry: number };

/** A coral head under the surface of the lagoon: it gets its colour back from this health (0-100) on. */
export type CoralHead = { x: number; y: number; h: number; at: number };

export type ReefDef = {
  /** The lagoon: the water you swim in and paddle over (it is also one of the island's ponds, so it is drawn as one). */
  lagoon: Oval;
  /** Coral seen through the water. */
  coral: CoralHead[];
  /** Job 1: the rack with the dive gear by Kai's boathouse, and the boathouse itself. */
  rack: P;
  boathouse: P;
  /** Where the canoe lies at first (on the water by the boathouse's jetty), and the jetty itself (from the land into the water). */
  canoe: P;
  jetty: { x: number; y: number; w: number; h: number };
  /** Lani's reef lab. */
  lab: P;
  /** The dive buoys: the five of the snorkel trail, then the one at the reef edge (the count). */
  buoys: P[];
  /** Job 2: the harbour scales and the net depot by the harbour's jetty, where the canoe brings the nets. */
  scales: P;
  depot: P;
  harbour: { x: number; y: number; w: number; h: number };
  /** Job 2: animals caught in old nets on the beach, and the lost nets drifting in the lagoon. */
  beachNets: { x: number; y: number; art: string }[];
  drift: P[];
};

/** The texts of a dive (ReefDive.tsx). */
export type DiveText = {
  up: string;
  air: string;
  airOut: string;
  /** What to do, shown at the top: find the animal of the trail, count, free the animals; and with nothing to do. */
  find: string;
  count: string;
  nets: string;
  look: string;
  /** Pointing at something too far away: swim closer first. */
  closer: string;
  /** Tapping an animal in a net without the net scissors. */
  noScissors: string;
  /** The animal of the trail found: after its card (`onward` is the card's button). */
  next: string;
  onward: string;
  /** The count: the slate's title, what it says when every animal is counted ({n} in all), and the slate's rows. */
  slate: string;
  counted: string;
  /** All animals out of the nets here. */
  freed: string;
  /** How to swim, the first time. */
  how: string;
};

/** Cutting an animal out of a net (CutFree.tsx). `{n}` strands left. */
export type CutText = { title: string; back: string; how: string; left: string; blunt: string; again: string; free: string; why: string; done: string };

/** Weighing the nets at the harbour (NetScale.tsx). */
export type ScaleText = {
  title: string;
  back: string;
  read: string;
  wrong: string;
  right: string;
  /** After the last net: how much all of them together ({a}, {b}, {c}). */
  sum: string;
  sumWrong: string;
  sumRight: string;
  /** Before the last net, and when every net is weighed. */
  more: string;
  done: string;
  kg: string;
};

/** A creature of the reef: its name and one thing to know about it (the cards of the snorkel trail). */
export type CreatureText = { name: string; fact: string };

export type ReefText = {
  labels: Record<string, string>;
  hints: Record<string, string>;
  dive: DiveText;
  cut: CutText;
  scale: ScaleText;
  creatures: Record<string, CreatureText>;
  /** The texts of the later jobs, one part each (see ./places.ts). */
  plastic: PlasticText;
  clear: ClearText;
  warm: WarmText;
  coast: CoastText;
  turtle: TurtleText;
  jelly: JellyText;
  ending: EndingText;
};
