import type { GameDef } from './types';
import { Lab } from './Lab';
import { Sorting } from './Sorting';
import { Energy } from './Energy';
import { Memory } from './Memory';
import { TrueFalse } from './TrueFalse';
import { Travel } from './Travel';
import { BikeRun } from './BikeRun';

// Titles and texts live in the language files under `games.<id>`.
export const games: GameDef[] = [
  { id: 'lab', color: '#8f6ff0', component: Lab },
  { id: 'sorting', color: '#3fbf63', component: Sorting },
  { id: 'energy', color: '#ffac1c', component: Energy },
  { id: 'memory', color: '#ff6f91', component: Memory },
  { id: 'quiz', color: '#2f9bff', component: TrueFalse },
  { id: 'travel', color: '#14b8a6', component: Travel },
  { id: 'bike', color: '#ff7f3f', component: BikeRun },
];

export const MAX_STARS = games.length * 3;
