import type { ComponentType } from 'react';
import type { P } from '../geo';
import type { JobText } from '../isles/types';
import type { WaterEngine } from './index';

// What the layers of Waterland's engine share (see ../waterland.ts and ./index.ts).

/** Something of a job that stands on the map: `solid` you walk around, `touch` you walk up to. `r` is how much room it takes (0: none). */
export type WaterThing = { n: string; at: P; r: number; tall: number; kind: 'solid' | 'touch' };

/** What a learning screen gets: the engine (ask it for the screen's spec, tell it the result), and how to close. */
export type ScreenProps = { engine: WaterEngine; debug?: boolean; onClose: () => void };
/** The learning screens of a layer, by id ('sponge.pour'): the engine opens one with `openScreen(id)`. */
export type Screens = Record<string, ComponentType<ScreenProps>>;

/** The texts every layer has: what the buttons say and the short messages, by name. A layer adds its screens' texts. */
export type PartText = { labels: Record<string, string>; hints: Record<string, string> };
/** A layer that is a job also has the job's card: title, Bo's intro and reaction, the checklist. */
export type JobPartText = PartText & { job: JobText };
