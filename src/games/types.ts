import type { ComponentType } from 'react';
import type { Stars } from '../lib/util';

export type GameId = 'lab' | 'sorting' | 'energy' | 'memory' | 'quiz' | 'travel' | 'bike';

export type GameResult = { stars: Stars; scoreText: string };

export type GameProps = { onFinish: (result: GameResult) => void };

export type GameDef = {
  id: GameId;
  /** Theme colour; the picture is public/art/icon-<id>.webp. */
  color: string;
  component: ComponentType<GameProps>;
};
