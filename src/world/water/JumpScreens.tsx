import { JumpGame } from './JumpGame';
import type { Screens } from './kit';

// The screens of the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('jump.<name>')`. There is one: the game itself.

export const JUMP_SCREENS: Screens = { 'jump.game': JumpGame };
