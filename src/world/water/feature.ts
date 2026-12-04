import type { Ground, SoundName } from '../../lib/sound';
import type { Carry, Circle, Held, Inter, IsleAct, Offer, Poke, Roam } from '../engine';
import type { Animal } from '../geo';
import type { Look } from '../draw';
import type { WaterBase, Levels } from '../waterland';

// One job of Waterland, as a part of its own: the base (waterland.ts) runs the island and the punt, and asks each
// job's feature what it adds. A feature keeps its own state and its own part of the save, and reaches the
// game only through its kit: the base's helpers it may use, listed below (TypeScript checks them).
//
// Every hook is optional. Where the base asks for one answer (the job card, the arrow, an action), the first
// feature that gives one wins: a feature answers only for its own task and its own ops ('sponge.x'), and
// says `undefined` (or `false`) otherwise.

export type JobCard = ReturnType<WaterBase['job']>;
export type Target = { x: number; y: number; h: number; wide?: boolean };
export type InView = (x: number, y: number, pad?: number) => boolean;
export type Add = (x: number, y: number, draw: () => void) => void;
export type SeeThrough = (x: number, y: number, size: number) => number;
export type Passer = { name: string; look: Look; kind: 'kid' | 'adult' | 'old'; walker?: number };
export type Roamed = { x: number; y: number; flight?: boolean; then?: [number, number] };

export interface WaterFeature {
  /** What can be done in the world now (an `isle` offer with this feature's ops). */
  offers?(offer: Offer): void;
  /** Keeps another job's offer from being made for now (rain: a garden's plan waits while it is thirsty). */
  blocks?(act: IsleAct, x: number, y: number): boolean;
  /** Does an `isle` action of this feature's own; true when it was one. */
  act?(a: Inter): boolean;
  /** The job card while this feature's task is the one at hand; `base` is what the base would show. */
  job?(base: JobCard): JobCard | undefined;
  /** Where the arrow points while this feature's task is at hand (null: nowhere); undefined when not its task. */
  target?(): Target | null | undefined;
  /** What stands in the way on land. */
  solids?(): Circle[];
  /** Every frame, before the base and the jobs (drought: the dry spell comes before the water is eased). */
  prepare?(dt: number): void;
  /** Every frame. */
  ambient?(dt: number): void;
  /** What the weather asks of the water, changed by this job (drought: the weirs hold the ditches full). */
  wanted?(want: Levels): void;
  /** On the ground, under the base's water (a puddle lies over it). */
  drawUnder?(inView: InView, pulse: number): void;
  /** On the ground, over the base's water. */
  drawFlat?(inView: InView, pulse: number): void;
  /** Standing things, sorted by depth with everything else. */
  drawThings?(add: Add, seeThrough: SeeThrough, pulse: number): void;
  /** The testing screen jumps to job `to`: this feature's state as if every job before it was done. */
  debugJob?(to: number): void;
  /** A carried thing of this feature's that is a tool (no goal of its own when put down). */
  isTool?(item: Carry): boolean;
  /** How big a carried thing of this feature's is drawn in the hands; undefined: not one of its own. */
  heldSize?(item: Held): number | undefined;
  /** Draws a carried thing of this feature's its own way; true when it did. */
  drawItem?(item: Held, x: number, y: number, size: number): boolean;
  /** The sound of picking up a thing of this feature's; undefined: not one of its own. */
  carrySound?(item: Carry): SoundName | undefined;
  /** What an action of this feature's picks up (a sum may come first), null: nothing; undefined: not its own. */
  pickupArt?(a: Inter): string | null | undefined;
  /** Talking to somebody; true when this feature had something to say. */
  talk?(id: string, a: Inter): boolean;
  /** How fast the child walks, as a factor (river: slower while wading in the channel). */
  speed?(): number;
  /** What the child walks on (for the steps); undefined: not this feature's ground. */
  ground?(): Ground | undefined;
  /** Keeps a thing to tap on from being offered for now (heat: the old tree is for measuring first). */
  hidesPoke?(p: Poke): boolean;
  /** After the base has dressed the child (heat: the goggles in place of a hat). */
  dressed?(): void;
  /** The child picks other clothes (before the base dresses them again). */
  restyle?(): void;
  /** Where an animal of the island roams next; undefined: as it would anyway. */
  roam?(a: Animal, r: Roam, solids: Circle[]): Roamed | undefined;
  /** Things to tap on that only tell something (marram grass). */
  scenery?(poke: (p: Poke, range?: number) => void): void;
  /** Somebody walking about that this feature knows (by 'id'); undefined: not one of its own. */
  passerby?(who: string): Passer | null | undefined;
  /** How high the dike is at `x`, given how high it would be (`full`): the dike job changes one stretch. */
  dikeHeight?(x: number, full: number): number;
}

/**
 * What a feature may use of the game. Add a name here when a feature needs more; it has to be public on the
 * engine (engine.ts, isle.ts, waterland.ts), so it is part of what those promise.
 */
export type WaterKit = Pick<
  WaterBase,
  | 'burst' | 'coping' | 'ctx' | 'def' | 'dialog' | 'drawThing' | 'droppedHere' | 'face' | 'guard' | 'handsFull' | 'hint'
  | 'isleIndex' | 'jobOf' | 'jt' | 'active' | 'layDown' | 'levels' | 'load' | 'look' | 'nearest' | 'note' | 'offerIsle'
  | 'openScreen' | 'p' | 'part' | 'pickUp' | 'poked' | 'pop' | 'punting' | 'reachedTask' | 'resetPart' | 'rings' | 's'
  | 'save' | 'score' | 'setWeather' | 'solidsOf' | 'sprite' | 'task' | 'time' | 'toast' | 'wob' | 'wt' | 'wx' | 'act'
  | 'flights' | 'g' | 'hands' | 'hopAt' | 'anim' | 'catching' | 'drawTick' | 'putDown' | 'sparks' | 'stream' | 'wxWait'
  | 'appeared' | 'call' | 'canal' | 'carried' | 'deed' | 'dikeRidge' | 'fill' | 'finished' | 'groundLift' | 'landing' | 'paused'
  | 'say' | 'shown' | 'waters' | 'wd' | 'dikeHeight' | 'sfx' | 'hears' | 'nextStep' | 'pool' | 'wading' | 'carried' | 'chattingWith' | 'droppedGoal' | 'offerChat' | 'riverPath' | 'sand' | 't' | 'dress' | 'animalAt' | 'animalGround' | 'animalMay' | 'animalWay' | 'artWide' | 'earn' | 'foot' | 'grass' | 'imgs' | 'inField' | 'inPond' | 'later' | 'pathPts' | 'playerLift' | 'probe' | 'rain' | 'sponge' | 'standable' | 'visible' | 'walkable' | 'wxAt' | 'wxPrev' | 'lv' | 'told' | 'wanted' | 'dike' | 'drought' | 'dune' | 'river' | 'passerby' | 'st'
>;
