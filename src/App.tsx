import { World } from './world/World';

// The game is one island world (src/world). The earlier mini-games still live in
// src/games and can be opened from places on an island later on.
export function App() {
  return <World />;
}
