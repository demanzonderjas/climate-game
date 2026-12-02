import type { Look } from '../draw';
import type { Geo, P } from '../geo';
import type { Room } from '../rooms';
import type { VKind } from '../traffic';

// How a later island is described. An island is its shape (Geo), what stands on it,
// who lives there, and a row of jobs. Jobs are done one after the other; each is one
// of four kinds, so that not every job is fetch-and-carry:
//
//   sort    pick things up and bring each one to the right place (a choice)
//   tend    places that need a few steps each: work with a tool, fetch something, apply it
//   craft   go into a building and solve a puzzle; that may give a kit to build somewhere
//   switch  one big lever, for the end of an island
//   escort  walk children somewhere safely, over the zebra crossings
//
// Buildings can also have a learning game inside (`room`): a word search, a quiz or true or
// not true, about the subjects of the island. A craft building opens for it once its job is done.
//
// All texts are in the language files, under `isles`, by the same ids.

/** How one thing is drawn: a picture and its height. */
export type Pic = { art: string; h: number; rot?: number; lift?: number };

/** Something that just stands there. */
export type Prop = {
  art: string;
  x: number;
  y: number;
  h: number;
  /** How wide it is to bump into (a circle); without it you walk through. */
  r?: number;
  /** For buildings drawn at an angle: see Engine.sprite. */
  base?: number;
  /** Gone once this job (by its place in the row) is done: cars that no longer drive. */
  gone?: number;
  /** From this health (0-100) on it shows `art2` instead: coral that gets its colour back. */
  heal?: number;
  art2?: string;
  /** A building you can go into for a learning game (see House.tsx). */
  room?: Room;
};

export type Npc = { id: string; x: number; y: number; look: Look; face: string };

type JobBase = {
  id: string;
  /** How much of the island's health this job is worth; all jobs together make 100. */
  heal: number;
  /** Climate points for each step of it (each thing delivered, each place finished). */
  points: number;
};

export type SortJob = JobBase & {
  kind: 'sort';
  /**
   * `grows`: the picture while it still grows in the ground (a crop to harvest); it stands upright
   * there, `growsH` tall, and becomes `art` in your hands. Without it, it lies on the ground like litter.
   */
  items: { id: string; art: string; x: number; y: number; to: string; h?: number; grows?: string; growsH?: number }[];
  bins: { id: string; art: string; x: number; y: number; h: number }[];
};

/** One step at a place: work with a tool (a few presses), or bring something from a station. */
export type Stage =
  | { kind: 'work'; tool: string; taps: number; anim: 'dig' | 'turn' }
  | { kind: 'bring'; item: string; from: string; anim: 'put' | 'pour' };

export type TendJob = JobBase & {
  kind: 'tend';
  spots: P[];
  stages: Stage[];
  /** Where the things for the `bring` steps come from. `dip`: you scoop it up (a well). */
  stations: { id: string; art: string; x: number; y: number; h: number; r?: number; dip?: boolean }[];
  /** Who hands you the tool before you can start. */
  giver: string;
  /** A patch of earth with a hole that gets deeper (for planting), drawn under the pictures. */
  soil?: boolean;
  /**
   * What a place looks like after 0, 1, 2 ... steps (one more entry than there are steps).
   * `$` as art stands for that place's own picture from `spotArt`.
   */
  looks: (Pic | null)[];
  spotArt?: string[];
  /** A finished place is a bike the player can ride (and park somewhere else). */
  ride?: boolean;
  /** Drawn on top of a place that is not finished yet: the net around a turtle. */
  cover?: Pic;
};

export type CraftJob = JobBase & {
  kind: 'craft';
  /** One building for all puzzles, or one building per puzzle. */
  doors: { art: string; x: number; y: number; h: number; r: number; base?: number; room?: Room }[];
  /** One puzzle per round. */
  puzzles: PuzzleSpec[];
  /** With a kit: every solved puzzle gives one, to carry to a building place. */
  kit?: string;
  sites?: P[];
  built?: Pic;
  /**
   * The kit goes onto a roof instead of on the ground: each site is the place (x, y) of a prop (a
   * house), and once built that house is drawn as the picture of the same number here (the same
   * house with solar panels on its roof). No dotted circle on the ground then.
   */
  roofs?: Pic[];
};

export type SwitchJob = JobBase & { kind: 'switch'; x: number; y: number; pulls: number };

/**
 * Walk children one by one to a place (the school), hand in hand. They only cross a street at a
 * zebra crossing, or at a crossing with lights once it shows the green walking man.
 */
export type EscortJob = JobBase & {
  kind: 'escort';
  kids: { id: string; x: number; y: number; look: Look; face: string }[];
  goal: { x: number; y: number };
  /** Where the children play once they are there. */
  play: P[];
};

/**
 * A job on the farm (see farm.ts): the farm itself keeps what it needs (the beds, the animals, the market),
 * and the job only counts how far it is: `need` things done.
 *   plough   drive the tractor over the hard beds          sow      put seeds in the ploughed beds and water them
 *   compost  fill the heap, turn it, spread it on the beds  pests    ladybugs on the beds with aphids (no poison)
 *   harvest  pick what is ripe and bring it to the market   herd     lead the cows out to the meadow
 *   market   market day: customers, prices and coins
 */
export type FarmTask = 'plough' | 'sow' | 'compost' | 'pests' | 'harvest' | 'herd' | 'market';
export type FarmJob = JobBase & { kind: 'farm'; task: FarmTask; need: number };

export type Job = SortJob | TendJob | CraftJob | SwitchJob | EscortJob | FarmJob;

/** An area with a fence around it: `gate` is where the opening is, on the fence. */
export type Pen = { x: number; y: number; w: number; h: number; gate?: P };

/** What a farm island has besides the usual (see farm.ts). */
export type FarmDef = {
  /** The middle of every bed in the field: a strip of earth with three plants in a row. */
  beds: P[];
  /** What you can sow, in the order the packets lie on the seed cart. */
  crops: string[];
  /** Where the seed cart stands (you take a packet there), the rain barrels (water), the compost heap. */
  seeds: P;
  barrels: P[];
  heap: P;
  /** Where the tractor waits when nobody drives it. */
  tractor: P;
  /** The windmill: bring wheat, get flour. The kitchen: bring flour, get bread (Anna's farmhouse door). */
  mill: P;
  kitchen: P;
  /** Where the peels come from (the kitchen door) and the manure (the stable). */
  stable: P;
  /** The insect hotel where the ladybugs live, and the shelf in the barn with the poison nobody should use. */
  bugs: P;
  poison: P;
  coop: Pen;
  meadow: Pen;
  sty: Pen;
  /** Fruit trees in the orchard: shake them for apples. */
  orchard: P[];
  /** The market: the stall (customers come here), the crates behind it (your harvest), the lorry from far away. */
  stall: P;
  crates: P;
  lorry: P;
  /** How many cows: in the stable at first, and how many of them go out to the meadow. */
  cows: number;
};

/**
 * Streets with traffic (see traffic.ts): junctions and the straight streets between them, each street
 * along x or along y. `at` is where a crossing lies along its street (an x for a street along x).
 */
export type Roads = {
  nodes: P[];
  edges: [number, number][];
  /** Junctions with traffic lights: the streets along x and along y take turns. */
  lights: number[];
  zebras: { edge: number; at: number }[];
  /** Crossings with lights for walkers and a button to press. */
  walks: { edge: number; at: number }[];
  /** Which cars drive: from the start, and after a job (by id) is done. Fewer and cleaner as the island heals. */
  fleet: { after?: string; kinds: VKind[] }[];
};

export type IsleDef = {
  id: string;
  geo: Geo;
  props: Prop[];
  npcs: Npc[];
  jobs: Job[];
  roads?: Roads;
  farm?: FarmDef;
};

// ---------- puzzles ----------

export type PuzzleSpec =
  /** Turn cable tiles until the power reaches every lamp. */
  | { kind: 'cables'; cols: number; rows: number; source: number; lamps: number[]; seed: number; from: string; to: string }
  /**
   * Plan a route on a grid: from the start, past every stop, to the goal, in at most `max` steps.
   * Rows are text: S start, o stop, G goal, # wall, . free. `riders` gives each stop its own picture, in turn.
   */
  | { kind: 'route'; rows: string[]; max: number; mover: string; stop: string; goal: string; wall: string; riders?: string[] }
  /** Slide over the ice: you only stop against something. Rows: S start, G goal, # block, . ice. */
  | { kind: 'slide'; rows: string[]; mover: string; goal: string; wall: string }
  /** Put the pictures in the right order. */
  | { kind: 'order'; items: string[] }
  /** Memory: find the two cards that belong together. */
  | { kind: 'pairs'; pairs: [string, string][] }
  /** Switch off what nobody needs; `keep` must stay on. */
  | { kind: 'switches'; things: { art: string; keep?: boolean }[] }
  /**
   * Splitting numbers: give every device exactly the power it `need`s from the panels (each makes its number).
   * The panels must leave a way for every device, whatever exact split is picked first.
   */
  | { kind: 'split'; devices: { art: string; need: number }[]; panels: number[] }
  /** Tap everything that is `good`. */
  | { kind: 'pick'; things: { art: string; good: boolean }[] }
  /** The greenhouse lab (src/games/Lab.tsx): cool an island down while it keeps power and transport. */
  | { kind: 'lab' };

// ---------- texts ----------

export type JobText = {
  title: string;
  /** Bo explains the job, and reacts when it is done. */
  intro: string[];
  done: string[];
  /** The checklist. sort: pick up, deliver. tend: one line per step (two for a `bring`: fetch, use). craft: puzzle, carry, build. switch: one. */
  steps: string[];
  /** What the buttons say, in the same order as `steps`. */
  labels: string[];
  /** When someone hands you a tool for this job. */
  give?: string[];
  /** sort: what the places are called, the question on the card, and what to say for a wrong choice ({bin}). */
  bins?: Record<string, string>;
  items?: Record<string, string>;
  ask?: string;
  wrong?: string;
  /** Short messages: `tool` (no tool yet), `early` (nothing needs this yet), `kit` (nothing to build with), `again` (keep pressing), `ready` (a place is finished). */
  hints?: Record<string, string>;
  puzzle?: PuzzleText;
};

export type PuzzleText = {
  title: string;
  /** What to do, per round. */
  say: string[];
  solved: string;
  /** On the button that ends it. */
  take: string;
  /** Names of the pictures, by art. */
  names?: Record<string, string>;
  /** Why something is right or wrong, by art; or what two cards have to do with each other, by the first of the pair. */
  why?: Record<string, string>;
};

export type IsleText = {
  name: string;
  about: string;
  intro: string[];
  finish: { title: string; body: string };
  /** What someone says, by how healthy the island is: one line is picked at random each time you talk. */
  npcs: Record<string, { name: string; sick: string[]; mid: string[]; well: string[] }>;
  /** `pet`: what the animal does when you pet it, one picked at random. */
  animals: Record<string, { name: string; line: string; ideas: string[]; pet: string[] }>;
  jobs: Record<string, JobText>;
  /** On a farm island: the names of the crops, the buttons, short messages and what people say (see farm.ts). */
  farm?: FarmText;
};

export type FarmText = {
  /** What each crop is called, by its id in FarmDef.crops. */
  crops: Record<string, string>;
  labels: Record<string, string>;
  hints: Record<string, string>;
  /** Longer things people say, one bubble per line. */
  lines: Record<string, string[]>;
  market: MarketText;
};

export type MarketText = {
  title: string;
  /** What the customer asks: `{n}` how many, `{thing}` what. One line per kind of thing. */
  want: string;
  and: string;
  /** The question: how much to pay, or how much change. */
  pay: string;
  change: string;
  gives: string;
  /** Under the counter, while it is empty. */
  drop: string;
  check: string;
  /** After a right answer, and after a wrong one ({sum} shows how to add it up). */
  right: string[];
  wrong: string;
  sum: string;
  thanks: string[];
  coin: string;
  coins: string;
  later: string;
  /** The names of what is sold, one and more. */
  names: Record<string, [string, string]>;
};
