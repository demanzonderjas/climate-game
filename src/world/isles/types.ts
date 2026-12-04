import type { Look } from '../draw';
import type { WaterParts } from '../water/texts';
import type { ReefDef, ReefText } from '../reef/types';
import type { Geo, P } from '../geo';
import type { Room } from '../rooms';
import type { Place } from '../engine';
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
  /** No shadow under it: a mountain gets a snow drift at its foot instead (relief.ts). */
  shadow?: false;
  /** Gone once this job (by its place in the row) is done: cars that no longer drive. */
  gone?: number;
  /** From this health (0-100) on it shows `art2` instead: coral that gets its colour back. */
  heal?: number;
  art2?: string;
  /** A building you can go into for a learning game (see House.tsx). */
  room?: Room;
  /** Tapping it opens a screen of its own (the thermometer on IJseiland). */
  open?: Place;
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
  /** `animal`: the place is an animal of the island (by id), wherever it roams; x and y are only where it starts. */
  bins: { id: string; art: string; x: number; y: number; h: number; animal?: string }[];
  /** The things are young animals that run away from you: tag one to catch it. Once home they follow their mother. */
  catch?: boolean;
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
  /**
   * How many of the puzzles finish the job, for a player of 6, 7, 8, 9 and 10 (see state/age.ts).
   * The rest stay open to play; without it every puzzle has to be solved.
   */
  need?: number[];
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
  /**
   * The last step: once every kit is built, the clean power is there and this coal plant can go off.
   * Pull its lever `pulls` times. Its state is the last number of the job (after the sites).
   */
  plant?: Plant;
};

/** A coal plant that smokes until its lever is pulled. `lever` is where the lever stands. */
export type Plant = { art: string; x: number; y: number; h: number; r: number; lever: P; pulls: number };

/**
 * One big lever. With `puzzles` every pull first asks for a puzzle (one per pull, so `pulls` is
 * as many): the lever opens it, and solving it pulls the lever once.
 */
export type SwitchJob = JobBase & { kind: 'switch'; x: number; y: number; pulls: number; puzzles?: PuzzleSpec[] };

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
 *   cheese   milk the cows in the meadow, bring the milk to the cheese dairy, make cheese there (Kaas.tsx)
 */
export type FarmTask = 'plough' | 'sow' | 'compost' | 'pests' | 'ducks' | 'harvest' | 'herd' | 'market' | 'cheese' | 'butcher' | 'weigh';
// ducks: slugs eat the orchard; open the duck house by the pond, lead the runner ducks to the trees (Slakken.tsx).
// weigh: play the game in De Waag to the end: what a plate of beans or of meat costs the earth (Waag.tsx).
// butcher: lead a pig (then a hen) to the slaughterhouse; what comes out goes to the butcher's (Slagerij.tsx).
export type FarmJob = JobBase & { kind: 'farm'; task: FarmTask; need: number };

/**
 * A job on the ice island that its own engine runs (ice.ts):
 *   sled   put a harness on each dog, then drive the sled to the camp (dogs + 1)
 *   power  bring wind turbines and solar panels from the ship and set them up, then switch the diesel off (sites + 1)
 *   measure  read every melt stake on the glacier, then put the readings on the board in the camp (stakes + 1)
 *   core   drill an ice core, get it into the freezer before it melts, and look at its air bubbles (cores)
 */
export type IceTask = 'sled' | 'power' | 'measure' | 'core' | 'white' | 'glass' | 'skate' | 'report';
export type IceJob = JobBase & { kind: 'ice'; task: IceTask; need: number };

/**
 * A job on Waterland that its own engine runs (waterland.ts). Every job makes the island cope better with
 * water or heat; see docs/waterland-plan.md for what each one will be.
 *   punt     the flat boat and the height pole       weather  the weather station: measuring, then and now
 *   sponge   tiles out, plants in, the wadi          rain     catch the rain: barrels, gutters, a green roof
 *   dike     check and raise the dike                river    room for the river: the side channel
 *   dune     marram grass, sand fences, the tide gate
 *   heat     a hot day: shade, water, the neighbours  drought  hold the water: weirs, the marsh, using less
 *   drill    the big storm drill: everything together
 */
export type WaterTask = 'punt' | 'weather' | 'sponge' | 'rain' | 'dike' | 'river' | 'dune' | 'heat' | 'drought' | 'jump' | 'drill';
export type WaterJob = JobBase & { kind: 'water'; task: WaterTask; need: number };

/**
 * A job on the Koraalzee that its own engine runs (src/world/reef). See docs/koraalzee-plan.md for each one.
 *   snorkel  dive gear from Kai, the snorkel trail, the first count     nets     animals out of nets, nets towed and weighed
 *   source   plastic back to where it comes from                       crumbs   the sieve, the food chain, the time line
 *   water    the reed filter                                           warm     the buoys, the coral up close, the sour sea
 *   nursery  the coral nursery                                         coast    mangroves and seagrass
 *   turtle   the turtle beach                                          jelly    jellyfish or bag?
 *   count    the last count, and the meeting of all islands
 */
export type ReefTask = 'snorkel' | 'nets' | 'source' | 'crumbs' | 'water' | 'warm' | 'nursery' | 'coast' | 'turtle' | 'jelly' | 'count';
export type ReefJob = JobBase & { kind: 'reef'; task: ReefTask; need: number };

export type Job = SortJob | TendJob | CraftJob | SwitchJob | EscortJob | FarmJob | IceJob | WaterJob | ReefJob;

/** An area with a fence around it: `gate` is where the opening is, on the fence. */
export type Pen = { x: number; y: number; w: number; h: number; gate?: P };

/** What a farm island has besides the usual (see farm.ts). */
export type FarmDef = {
  /** The runner ducks of the orchard (job 'eenden'): their house, and the middle of the pond they swim on. */
  ducks?: { house: P; pond: P };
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
  /** The stable: the cows, and where you lead them out from. */
  stable: P;
  /**
   * What goes on the compost heap, lying about the farm one of each (you look for them; the arrow helps):
   * a bucket of peels, a bucket of manure, a pile of leaves, eggshells. Each is taken once. As many as the
   * heap takes (LOADS in farm.ts).
   */
  scraps: { art: string; at: P }[];
  /** The insect hotel where the ladybugs live, and the shelf in the barn with the poison nobody should use. */
  bugs: P;
  /** The poison standing by the field (the spray first): unused, it all goes in the chemobox at the end of the aphid job. */
  poisons: { art: string; at: P }[];
  /** Where the wheelbarrow stands at first (it carries three crops at a time to the stall). */
  barrow?: P;
  /** The red box for chemical waste. */
  chemo: P;
  coop: Pen;
  meadow: Pen;
  sty: Pen;
  /** Fruit trees in the orchard: shake them for apples. */
  orchard: P[];
  /** The market: the stall (customers come here, your harvest goes in its crates). */
  stall: P;
  /**
   * The harbour, where food from far away comes in: the quay (you can walk on it), the crane (its legs),
   * the stack of containers it puts down, where the ship moors, and the road the lorries take to the shop
   * (from the quay to the shop).
   */
  harbour: { quay: { x: number; y: number; w: number; h: number }; crane: P; stack: P; ship: P; road: P[] };
  /** How many cows: in the stable at first, and how many of them go out to the meadow. */
  cows: number;
  /** The slaughterhouse (an animal goes in, the meat comes out) and the butcher's shop (see the job 'butcher'). */
  slaughter?: P;
  butcher?: P;
  /** The cheese dairy (kaasmakerij): where the milk goes, and where you go in to make cheese. */
  dairy: P;
};

/** A floe of sea ice: where it lies, and how big it is at its best (its size shrinks as the island gets warmer). */
export type Floe = { x: number; y: number; r: number };

/** What the ice island has besides the usual (see ice.ts). */
export type IceDef = {
  /** The floes in the bay. The first lies against the shore: from there you can walk out over the others. */
  floes: Floe[];
  /** The floe the polar bear likes best, by its place in `floes`. */
  bearFloe: number;
  /** Where the bear ends up on land when the ice is too small to carry it. */
  bearLand: P;
  /** The middle of the research camp: drive the sled here. */
  camp: P;
  /** The dog kennel (the dogs play around it until they are in harness), and where the sled waits at first. */
  kennel: P;
  dogs: number;
  sled: P;
  /**
   * The sled trail, from where the sled waits at first (its first point, by the kennel) to the edge of the camp
   * (its last point). It is drawn on the snow; riding it is the sled run (SledRun.tsx), after which the sled
   * stands at its end.
   */
  trail: P[];
  /** Where the ship left the crates for the camp: wind turbines and solar panels. */
  cargo: P;
  /** Where the wind turbines go (on the ridge) and the solar panels (by the station). */
  turbines: P[];
  panels: P[];
  /** The diesel generator, where you switch it off; and the camp's power meter. */
  generator: P;
  meter: P;
  /**
   * The melt stakes on the glacier: how many of their stripes stick out of the ice now, and how many did a
   * year ago. More stripes showing means the ice around it melted away.
   */
  stakes: { x: number; y: number; now: number; before: number }[];
  /** The ice drill on the glacier, the freezer by the station, and the measuring board in the camp. */
  drill: P;
  freezer: P;
  board: P;
  /** The experiment hut, where the cloth test and the glass test are done. */
  hut: P;
  /** The ice cave's entrance, in the glacier tongue. */
  cave: P;
  /**
   * The harbour: the container ship at sea, the shore-power post on the quay (the cable and the broom are
   * there), the spot on the quay where you plug the ship in, and the soot its funnel left on the snow.
   */
  ship: P;
  post: P;
  quay: P;
  soot: P[];
  /** The photo wall by the station: the same bay long ago and now (ThenNow.tsx). */
  photo: P;
  /** The radio post by the station, where the report goes out to the other islands (Radio.tsx). */
  radio: P;
  /** The heap of snow where you build your own snowman (BuildSnowman.tsx): it stands here afterwards. */
  snowman: P;
};

/** A rectangle on the ground. */
export type Box = { x: number; y: number; w: number; h: number };

/**
 * A low place where water comes to stand when there is more of it than the island can cope with.
 * `from`: what fills it: the rain itself, the river or the sea once it is higher than `at` (0-1).
 * `fix`: the job that stops it; without one it always fills (a floodplain: getting wet is what it is for).
 */
export type Basin = { id: string; x: number; y: number; rx: number; ry: number; from: 'rain' | 'river' | 'sea'; at?: number; fix?: WaterTask };

/** What Waterland has besides the usual (see waterland.ts). */
export type WaterDef = {
  /** The river: the middle of its bed from coast to coast, and half the width of that bed. */
  river: { line: P[]; half: number };
  /**
   * The waterways you can punt on (their places in `ditches`; each a straight line from west to east or from north
   * to south), and half their width. The first is the canal of job 1: `mooring` and `landing` lie on it.
   */
  canal: { ditches: number[]; half: number };
  /** Wide places in the waterways (ovals): where one ends, so the punt has room to lie and turn. */
  pools: { x: number; y: number; rx: number; ry: number }[];
  /** Landing stages besides the two of job 1: the middle of each jetty on the bank, `tall` when it lies along a waterway that runs north-south. */
  stages: { x: number; y: number; tall?: boolean }[];
  /** Where branches drift into the waterways in a storm (on a waterway, clear of bridges and landing stages). */
  drift: P[];
  /**
   * Job 1: the rack with the life jackets, where the punt lies at first (x along the canal), where it has to go
   * (the jetty of the islet), the islet in its pool (dry land with water all round), and the height pole on it.
   */
  rack: P;
  mooring: number;
  landing: number;
  islet: { x: number; y: number; rx: number; ry: number };
  pole: P;
  /** Job 2: the rain gauge, the weather hut with its thermometer, and the table with opa Koos's weather diary. */
  rainGauge: P;
  hut: P;
  diary: P;
  /** The ditches of the polder, each a line; all are `ditchHalf` wide on both sides. */
  ditches: P[][];
  ditchHalf: number;
  /** Where you can walk over the water: the bridge over the river, planks over the ditches. */
  crossings: (Box & { over: 'river' | 'ditch' })[];
  /** The dike between the river and the town: the middle of its crest, and half its width. */
  dike: { line: P[]; half: number };
  /** Where a path goes over the dike (the path is drawn again on top of it). */
  dikePaths: P[];
  basins: Basin[];
  /** The fields of the polder: they crack when it is dry for long. */
  fields: Box[];
  /** The dunes along the sea, as humps of sand. */
  dunes: { x: number; y: number; rx: number; ry: number }[];
  /** The water gauge in the river, by the bridge. */
  gauge: P;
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
  /** Bikes that stand ready to ride from the start (no job to fix them first): where each one is parked. */
  bikes?: P[];
  farm?: FarmDef;
  ice?: IceDef;
  water?: WaterDef;
  reef?: ReefDef;
};

// ---------- puzzles ----------

export type GreenLane = { art: string; n: number; riders: number };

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
  | {
      kind: 'split';
      devices: { art: string; need: number }[];
      panels: number[];
      /**
       * Bigger numbers for older players: the last set whose `from` age the player has reached replaces
       * `devices` and `panels` (those are for the youngest). The game gives no help with the sums.
       */
      ages?: { from: number; devices: { art: string; need: number }[]; panels: number[] }[];
    }
  /** Tap everything that is `good`. */
  | { kind: 'pick'; things: { art: string; good: boolean }[] }
  /**
   * The traffic light: lanes that wait for green, each with `n` of one vehicle (its picture) and `riders`
   * people in every one. Give them green in order: the lane that moves the most people first, then the next.
   * No two lanes may move as many people (scripts/check-isles.ts).
   * `ages`: as with `split`, the last set whose `from` age the player has reached replaces `lanes`
   * (those are for the youngest): more people per car to add up, and numbers closer together.
   */
  | { kind: 'green'; lanes: GreenLane[]; ages?: { from: number; lanes: GreenLane[] }[] }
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
  /** Why it matters, per round: stays under the cheer once solved. `{n}` is how many were picked up on a route. */
  after?: string[];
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
  /** On the ice island: the buttons and short messages of its own jobs (see ice.ts). */
  ice?: IceText;
  /** On Waterland: the buttons and short messages of its own things (see waterland.ts). */
  water?: WaterText;
  /** On the Koraalzee: see src/world/reef. */
  reef?: ReefText;
};

export type WaterText = {
  labels: Record<string, string>;
  hints: Record<string, string>;
  /** The later jobs and the pole-jump game, each with its own texts (src/world/water, src/i18n/water). */
  parts: WaterParts;
  /** The height pole on the square (HeightPole.tsx). */
  pole: {
    title: string; back: string; count: string; wrong: string; together: string; sea: string; seaWrong: string; seaRight: string;
    show: string; flood: string; next: string; dike: string; done: string;
    signs: { sea: string; dike: string };
  };
  /** Reading the rain gauge and the thermometer (Meter.tsx). */
  meter: {
    back: string; wrong: string; done: string;
    rain: { title: string; ask: string; right: string; empty: string; emptied: string; unit: string };
    temp: { title: string; ask: string; right: string; unit: string };
  };
  /** Fishing a jam of branches out of the waterway from the punt (DriftJam.tsx). `{n}` branches left. */
  jam: { title: string; back: string; ask: string; stuck: string; toBoat: string; out: string; clear: string; done: string };
  /** Opa Koos's weather diary (WeatherBook.tsx): two picture charts. */
  book: {
    title: string; back: string; then: string; now: string; wrong: string; next: string; done: string;
    /** Check the two rows you made; and when one is wrong ({row} is that summer). */
    check: string; recount: string;
    /** After "which summer": how many more? {a} then, {b} now. */
    moreWrong: string;
    charts: { name: string; intro: string; ask: string; more: string; right: string }[];
  };
};

export type IceText = {
  labels: Record<string, string>;
  hints: Record<string, string>;
  stake: StakeText;
  board: BoardText;
  core: CoreText;
  albedo: AlbedoText;
  glass: GlassText;
  cave: CaveText;
  match: MatchText;
  thenNow: ThenNowText;
  lake: LakeText;
  logbook: LogbookText;
  radio: RadioText;
  thermo: ThermoText;
  power: PowerText;
  snowman: SnowmanText;
};

/** Build your own snowman (BuildSnowman.tsx): roll three balls, then dress it. */
export type SnowmanText = {
  title: string;
  back: string;
  /** What to do for each ball in turn: the body, the belly, the head. */
  roll: string[];
  /** The ball cannot get any bigger. */
  big: string;
  /** The ball is as big as it may get on this pile. */
  full: string;
  /** Let go on the pile while it is too small for the sizer. */
  small: string;
  /** On the ring where the first ball goes; and what the ball is called (for a screen reader). */
  spot: string;
  ball: string;
  /** The three balls are stacked: dress it. `thaw` comes after it on a day that it thaws. */
  dress: string;
  thaw: string;
  /** Something is on already. */
  more: string;
  /** A thing was tapped: now tap where it goes. */
  tap: string;
  /** A thing from the tray was let go beside the snowman. */
  off: string;
  /** The things in the tray, by their picture. */
  names: Record<string, string>;
  /** The colours of the knitwear. */
  colour: string;
  colours: Record<'rood' | 'blauw' | 'groen' | 'geel', string>;
  again: string;
  done: string;
};

/** The thermometer by the station (Thermo.tsx): how cold the winter was here, then and now. `{t}` degrees, `{d}` the difference. */
export type ThermoText = {
  title: string;
  back: string;
  intro: string;
  eras: Record<'opa' | 'mama' | 'nu', { label: string; say: string }>;
  /** Said after the first time picked: was that the coldest one? */
  guess: { right: string; other: string };
  done: string[];
  close: string;
};

/** The power meter (Power.tsx): pick the weather and see which source makes power. */
export type PowerText = {
  title: string;
  back: string;
  intro: string;
  diesel: string;
  modes: Record<'sun' | 'wind' | 'both' | 'night', { label: string; say: string }>;
  /** The weather is there, but nothing is built yet that makes power of it. */
  missing: Record<'sun' | 'wind' | 'both' | 'night', string>;
  names: { diesel: string; turbine: string; turbines: string; panel: string; panels: string; battery: string };
  state: { on: string; off: string; todo: string; charge: string; give: string; dirty: string };
  close: string;
};

/** Reading a melt stake (StakeRead.tsx). `{n}` the stake's number, `{now}`/`{before}` stripes, `{d}` the difference. */
export type StakeText = {
  title: string;
  back: string;
  count: string;
  right: string;
  wrong: string;
  /** After a second wrong number the stripes are counted for you. */
  together: string;
  before: string;
  thinner: string;
  /** The button from "last year it was higher" to how much melted. */
  next: string;
  write: string;
};

/**
 * The measuring board in the camp (Board.tsx): each note shows a stake's two readings; drag it to the slot
 * for how many stripes the ice went down there. `{n}` a stake's number, or a number of stripes in `melted`.
 */
export type BoardText = {
  title: string;
  back: string;
  drag: string;
  wrong: string;
  stake: string;
  before: string;
  now: string;
  melted: string;
  /** Said once every note hangs on the board, one bubble per line. */
  done: string[];
  /** On the board after that, when you come to look again. */
  again: string;
};

/** The blanket test in the experiment hut (Albedo.tsx): two heaps of ice cubes, a black and a white blanket. */
export type AlbedoText = {
  title: string;
  back: string;
  /** Lay the two cloths on the snow. */
  lay: string;
  /** Which snow melts first? Tap a cloth. */
  guess: string;
  /** Switch the lamp on (said), and the button for it. */
  lamp: string;
  switch: string;
  /** While the lamp shines, and when it is done: lift the blankets. */
  watch: string;
  lift: string;
  right: string;
  wrong: string;
  /** What happened, one bubble per line. */
  done: string[];
  /** Labels on the screen. */
  black: string;
  white: string;
  /** The bubble over a heap the mouse is on: your guess, or (once the lamp is out) lifting it. */
  pick: { black: string; white: string };
  peek: string;
};

/** The ice-cube test (Glass.tsx): round 0 the two glasses, round 1 the little map. */
export type GlassText = {
  title: string;
  back: string;
  /** Round 0: put one cube in the water, one on the stone. */
  place: string;
  /** Drag the red line to the water in each glass. */
  mark: string;
  guess: string;
  lamp: string;
  switch: string;
  watch: string;
  right: string;
  wrong: string;
  done: string[];
  /** The button from the glasses to the map. */
  next: string;
  sea: string;
  land: string;
  /** Round 1: which ice raises the sea? */
  map: string;
  glacier: string;
  floe: string;
  mapRight: string;
  mapWrong: string;
  mapDone: string[];
  /** A second cube on a glass that has one already. */
  taken: string;
};

/**
 * The ice cave (IceCave.tsx): a label-the-picture game. Drag each word onto the right spot of the cave wall.
 * `names` and `facts` by key: layers, bubbles, blue, stone, drips, stream.
 */
export type CaveText = {
  title: string;
  back: string;
  intro: string;
  wrong: string;
  /** After two misses with a word its spot blinks. `{word}` the word. */
  hint: string;
  /** The button from the last label's fact to the closing words. */
  next: string;
  count: string;
  names: Record<string, string>;
  facts: Record<string, string>;
  /** Said once everything has its label; `stream` is added when the glass job wanted the meltwater found. */
  done: string;
  stream: string;
};

/**
 * Matching cause and effect (Match.tsx), at the shore-power post: draw a line from each cause on the left
 * to what it leads to on the right. Pairs in order: soot, diesel, shore, snow, water.
 */
export type MatchText = {
  title: string;
  back: string;
  intro: string;
  causes: string[];
  effects: string[];
  right: string;
  wrong: string;
  /** After two misses with a cause its effect blinks. */
  hint: string;
  /** An effect was tapped before a cause. */
  first: string;
  done: string[];
};

/**
 * Spot the difference (ThenNow.tsx), at the photo wall: the bay long ago and now. Tap what changed.
 * `found` by key: glacier, floes, bear, snow, pools, seals, flowers.
 */
export type ThenNowText = {
  title: string;
  back: string;
  intro: string;
  then: string;
  now: string;
  count: string;
  miss: string;
  /** After a few taps beside everything a ring blinks round a difference. */
  hint: string;
  found: Record<string, string>;
  done: string[];
};

/**
 * Measuring the lake ice before you skate (LakeIce.tsx): drill a hole, lower the stick till its hook clicks
 * out under the ice, read the thickness and decide with the safety rule. `{n}` centimetres.
 */
export type LakeText = {
  title: string;
  back: string;
  /** The four steps, numbered at the top: drill, measure, read, is it safe? */
  steps: string[];
  /** Two holes: the first close to the bank (too thin), the second in the middle. What to do at each. */
  first: string;
  second: string;
  /** "Hole {n} of 2", and where each hole is. */
  hole: string;
  spots: string[];
  lower: string;
  read: string;
  right: string;
  wrong: string;
  /** The question with the rule, and the sign that shows the rule. */
  rule: string;
  sign: string;
  yes: string;
  no: string;
  cm: string;
  ice: string;
  water: string;
  /** Answered right: one bubble per line. */
  done: string[];
  /** Said "no" although it was thick enough. */
  tooCareful: string;
  /** Said "yes" by the bank, where it is too thin; and saying "no" there, which is right ({n} cm). */
  tooBold: string;
  thin: string;
  /** The button that takes you from the first hole to the second. */
  onward: string;
};

/**
 * Noor's logbook (Logbook.tsx): fill in the blanks. Each line has one blank, written `___`; `words` are the
 * right words for the lines in order, `extra` words that fit none of them.
 */
export type LogbookText = {
  title: string;
  back: string;
  intro: string;
  right: string;
  wrong: string;
  /** After two wrong words in one gap its own word blinks. */
  hint: string;
  /** After three wrong words in all, the extra words are taken away. */
  fewer: string;
  lines: string[];
  words: string[];
  extra: string[];
  /** Every blank filled: one bubble per line. */
  done: string[];
};

/**
 * The radio post (Radio.tsx): tune in to each island and send the report. `{isle}` the island's name.
 * `calls` per island id: what its islander says back (one bubble per line).
 */
export type RadioText = {
  title: string;
  back: string;
  intro: string;
  near: string;
  /** Added to an island's answer while others have not heard the report yet. */
  next: string;
  /** "{n} of {of} islands". */
  count: string;
  /** The button from the last island's answer to the closing words. */
  more: string;
  found: string;
  send: string;
  sending: string;
  calls: Record<string, string[]>;
  done: string[];
};

/** Drilling an ice core and looking at it (IceCore.tsx). */
export type CoreText = {
  title: string;
  back: string;
  turn: string;
  pull: string;
  got: string;
  take: string;
  /** At the start in the freezer, one per core: each core is its own game (CoreLab.tsx). */
  intro: string[];
  /** The 1000-year core: which end of the core was at the top, and which deep down. */
  ends: string[];
  /** The 1000-year core: a bubble on the wrong year, on a bar that already has one; pulling up today's bar; and how close you were ({g}: your guess, {n}: the truth). */
  orderWrong: string;
  orderTaken: string;
  estimate: string;
  estClose: string;
  estLow: string;
  estHigh: string;
  /** The ice age: a thermometer on the wrong bar or a taken one, all done, the question about today, its answers (the last is right) and what follows. */
  warmWrong: string;
  warmTaken: string;
  warmAll: string;
  warmQ: string;
  warmA: string[];
  warmRight: string;
  warmNot: string;
  /** The hint button, and what it says in each part (order: {year} is where the blinking bubble goes). */
  hintBtn: string;
  hints: { measure: string; order: string; warm: string; today: string; estimate: string; guess: string; ask: string };
  /** The button from the last bubble's fact to how old this core's air is. */
  next: string;
  /** The air meter: what you guess about today's air, the three answers (the last is right), and what comes after. */
  guess: string;
  guesses: string[];
  right: string;
  wrong: string;
  /** The bubble of today's air, and what the meter says about it ({n}: its CO₂). */
  today: string;
  now: string;
  /** Under the bars on the meter's screen: today's bar, and the unit. */
  nowShort: string;
  unit: string;
  /** When each core's five bubbles are from, oldest first, and what those numbers are (a year, or years ago). */
  when: string[][];
  axis: string[];
  /** How old the three layers of the glacier are, from the top down: each core comes from one layer deeper. */
  ages: string[];
  /** What each air bubble tells you, in turn: a list per core (the first is young, each next one older). */
  bubbles: string[][];
  /** After the last bubble of each core: the deeper it came from, the older. One line per core. */
  done: string[];
};

export type FarmText = {
  /** What each crop is called, by its id in FarmDef.crops. */
  crops: Record<string, string>;
  labels: Record<string, string>;
  hints: Record<string, string>;
  /** Longer things people say, one bubble per line. */
  lines: Record<string, string[]>;
  market: MarketText;
  compost: CompostText;
  hotel: HotelText;
  /** Inside the lorry (Truck.tsx); a language without it speaks Dutch there. */
  truck?: TruckText;
  /** Behind the butcher's counter (Slagerij.tsx). */
  slagerij?: SlagerijText;
  cheese: CheeseText;
  milking: MilkText;
  /** The slug hunt with the runner ducks in the orchard (Slakken.tsx); a language without it speaks Dutch there. */
  ducks?: DuckText;
};

/**
 * The slug hunt in the orchard (Slakken.tsx): find where slugs hide, let the runner ducks eat them (a dry
 * evening, then after rain), bring the duck droppings to the trees, and close the circle of tree, slug, duck
 * and droppings.
 */
export type DuckText = {
  title: string;
  back: string;
  /** Where do slugs hide by day? Each hiding place says what you found (leaves, plank, stone). */
  hide: { ask: string; found: string[]; lawn: string; pond: string; all: string };
  hunt: {
    /** Before each round: a dry evening, then after the rain. */
    start: string[];
    /** Said when a slug reaches a tree and starts eating it. */
    tree: string;
    /** Said now and then while the ducks eat, in turn. */
    eat: string[];
    /** A round is over: `{n}` slugs eaten. */
    round: string[];
    /** How many are eaten so far: `{n}` of `{of}`. */
    count: string;
  };
  /**
   * Bring the droppings to the trees, `{n}` to every tree. `more`: this tree wants `{n}` more; `full`: this tree
   * has enough; `miss`: dropped on the grass instead of at a tree.
   */
  poop: { ask: string; fed: string[]; more: string; full: string; miss: string; done: string };
  cycle: {
    ask: string;
    /** What each place in the circle does: the tree, then the three you fill in. */
    roles: string[];
    poison: string;
    wrong: string;
    done: string[];
  };
  /** The things in the circle, for those who cannot see the pictures: tree, slug, duck, droppings, slug pellets. */
  names: string[];
  next: string;
  finish: string;
};

/** Inside the lorry (Truck.tsx): where the food in it comes from, on a map of the world. */
export type TruckText = {
  title: string;
  back: string;
  intro: string;
  /** The island on the map. */
  home: string;
  /** The two sides to drag a crate to. */
  here: string;
  far: string;
  /** After a trip: drag the crate to a side. */
  drag: string;
  /** The trip starts: `{thing}`, `{land}`, `{km}`, `{by}`. */
  trip: string;
  by: { plane: string; boat: string; truck: string };
  /** You grew and sold it yourself: `{thing}`. */
  local: string;
  /** After sorting something that grows here: grow it and sell it. */
  sell: string;
  /** The last question, and what is said to the answers (by picture, or `other`). */
  quiz: string;
  quizRight: string;
  quizWrong: Record<string, string>;
  /** Every food in the lorry, by picture: its name, where it comes from, a fact, and what is said when sorted. */
  foods: Record<string, { name: string; land: string; fact: string; right: string; wrong: string }>;
};

/** Inside the insect hotel (BeeHotel.tsx): six rooms with the lights off; tap one to meet who lives there. */
/** Milking a cow (Melken.tsx): bucket under her, wash the udder, then pull the teats in turn. */
export type MilkText = {
  title: string;
  back: string;
  /** What to do, step by step. */
  bucket: string;
  wash: string;
  washed: string;
  pull: string;
  /** Pulled the same teat twice: take turns. */
  turns: string;
  /** Pulled sideways or up instead of down. */
  down: string;
  /** How much is in the bucket: `{l}` litres. */
  litres: string;
  /** Said by the cow now and then. */
  moo: string[];
  full: string;
  take: string;
};

/**
 * Inside the cheese dairy (Kaas.tsx): from a vat of milk to a cheese, step by step. Between the steps a
 * question to think about (`guess`), a sum (`sum`) and a puzzle (ripening cheeses on the shelf by age).
 */
export type CheeseQuestion = { ask: string; right: string; wrong: string };

export type CheeseText = {
  title: string;
  back: string;
  /** What to do in each step, and what you learn once it is done: by step id (see STEPS in Kaas.tsx). */
  do: Record<string, string>;
  learn: Record<string, string>;
  /**
   * The questions, by id (FACTS, SUMS and SHELVES in Kaas.tsx): every new cheese asks the next one of each.
   * A fact to think about first, a sum after the pressing, and an order puzzle on the shelf at the end.
   * The wrong line is a tip, never the answer. `{l}` litres of milk, `{n}` kilos of cheese.
   */
  facts: Record<string, CheeseQuestion>;
  sums: Record<string, CheeseQuestion>;
  /** The shelf: `labels` under the places (in the right order), `notes` said when each thing is put right. */
  shelves: Record<string, CheeseQuestion & { labels: string[]; notes: string[] }>;
  /** Words after the numbers, for one and for more: litre, kilo, stomachs, hours, and whey (what is left of the milk). */
  units: Record<'litre' | 'kilo' | 'stomachs' | 'hours' | 'whey', [string, string]>;
  /** The hold button under the vat, the thermometer. */
  warm: string;
  press: string;
  /** The button under what you just learned: on to the next step (nothing moves on by itself). */
  next: string;
  /** The cross, halfway a cheese: do you really want to stop? And the two answers. */
  stop: { ask: string; stay: string; go: string };
  /** At the end, in two bubbles: the first two lines (the cheese is ready, what it took), then the rest (what that means). */
  done: string[];
};

export type HotelText = {
  title: string;
  back: string;
  intro: string;
  /** What each resident says when you tap its room, by picture; the lines take turns. */
  residents: Record<string, string[]>;
  /** A bumblebee that flies past: it does not live here. */
  visitor: string;
  count: string;
  /** Everyone met: one question (who eats the aphids?), asked again after a wrong room, and what each resident answers, by picture. */
  ask: string;
  askAgain: string;
  answers: Record<string, string>;
  /** After the right answer: the wrap-up. */
  done: string;
};

/**
 * Behind the butcher's counter (Slagerij.tsx), with the crate from the slaughterhouse: sort the meat onto
 * the tray of the animal it comes from, work out how much feed it cost, and think about how often you eat meat.
 * `{animal}`: the animal you brought (by `animals`), `{thing}`: a cut (by `names`).
 */
export type SlagerijText = {
  title: string;
  back: string;
  /** The sorting (there is always meat of all three animals), and the tray of each animal, by picture (varken, kip, koe). */
  sort: string;
  animals: Record<string, string>;
  names: Record<string, string>;
  /** One line per cut, by picture: where on the animal it comes from, or what is in it. */
  facts: Record<string, string>;
  wrong: string;
  /** The sum, by the animal you brought (varken, kip): `{kg}` kilo of meat, `{per}` kilo of feed per kilo. */
  sum: Record<string, string>;
  right: string;
  /** A wrong answer to the sum: `again` when it was close (one or two off), `far` when it was not. Same tip. */
  again: string;
  far: string;
  /** The same for older players, who see no rows of sacks to count: a tip to multiply. */
  againCalc: string;
  farCalc: string;
  /** After the sum: plants need no feed. */
  beans: string;
  /** How often meat? Three answers, and what the butcher says to each. */
  ask: string;
  choices: string[];
  replies: string[];
  /** The butcher's last words, by the animal you brought. */
  done: Record<string, string[]>;
  count: string;
  /**
   * Playing again without a crate (the shop stays open once the job is reached): only the sorting. The last
   * words: `{n}` of the `{of}` pieces were right at the first try (`all`: every one of them).
   */
  replay: { done: string; all: string };
};

/** Inside the compost heap (Compost.tsx): first sort what may go in, then feed the worms. */
export type CompostText = {
  title: string;
  back: string;
  feed: string;
  crate: string;
  /** Something that rots was put in the crate; something that does not was dropped on the heap. */
  keep: string;
  notIn: string;
  /** One line per thing, by picture. */
  facts: Record<string, string>;
  worms: string;
  /** Things to know about worms: one of them is told at the end, after `done` (not while you tap). */
  wormFacts: string[];
  /** A bit of plastic popped up instead of a worm. */
  trash: string;
  count: string;
  done: string[];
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
  /** A wrong check: more coins on the counter than it should be, or fewer. */
  tooMany: string;
  tooFew: string;
  sum: string;
  thanks: string[];
  coin: string;
  coins: string;
  later: string;
  /** The names of what is sold, one and more. */
  names: Record<string, [string, string]>;
  /** A wish the stall may not have: `{ask}` is what they want (`want`, joined). */
  ask: string;
  /** Over the stall's contents. */
  inStall: string;
  yes: string;
  no: string;
  /** Said yes but it is not there (enough): `{name}`, `{thing}`. */
  notThere: string;
  /** Said no: they ask you to arrange it. */
  sorry: string;
  /** The button: you will arrange it, and it goes on the order board. */
  promise: string;
  /** Leaving with a wish on the board (bubble), and the note after: `{name}`. */
  bye: string;
  ordered: string;
  /** Where to get it: `{thing}` (more), `{crop}` (the crop's name). */
  howTo: { crop: string; fruit: string; brood: string; ei: string };
  /** Back for a wish: `{ask}`. */
  back: string;
  /** Back, but it is still not (all) there: `{name}`, `{thing}`. */
  stillShort: string;
  /** Milk or cheese asked for and not in the stall: the button that says to try vegetables, what they say then, the note when the stall has none, and the button to sell them some. */
  veg: string;
  vegSay: string;
  vegLater: string;
  vegOk: string;
  /** Sold a wish you arranged: `{name}`. */
  arranged: string;
  /**
   * The job card while you arrange a wish (the oldest on the order board goes first). `{name}` who asked,
   * `{thing}` what (more), `{crop}` the crop's name, `{n}` how many lie in the stall, `{of}` how many they want. `also` is one line for each other wish on the board.
   */
  errand: { title: string; seed: string; sow: string; pick: string; wheat: string; mill: string; bake: string; fruit: string; egg: string; stall: string; sell: string; also: string };
};
