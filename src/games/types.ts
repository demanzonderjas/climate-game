import type { Stars } from '../lib/util';

// The games inside a building (House.tsx) that have their own component: how they report the end.

export type GameResult = { stars: Stars; scoreText: string };

export type GameProps = { onFinish: (result: GameResult) => void };
