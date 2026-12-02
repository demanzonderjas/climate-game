import type { Save } from '../engine';
import { BOER } from './boer';
import { IJS } from './ijs';
import { KORAAL } from './koraal';
import { isleHealth, stateOf } from './progress';
import { STAD } from './stad';
import type { IsleDef } from './types';
import { WATER } from './water';

/** The islands after Kanjereiland, in the order the boat reaches them. */
export const ISLES: IsleDef[] = [STAD, BOER, IJS, WATER, KORAAL];

/** For every later island: how healthy it is, from a save. */
export const ISLE_HEALTH = ISLES.map((def) => (s: Save) => (s.isles[def.id] ? isleHealth(def, stateOf(s.isles[def.id], def)) : 0));
