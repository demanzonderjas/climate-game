import { useEffect, useState } from 'react';
import { Age } from './screens/Age';
import { Players } from './screens/Players';
import { ageOf, saveAge } from './state/age';
import { activePlayer, addPlayer, choosePlayer, players } from './state/profiles';
import { World } from './world/World';

// The game is one island world (src/world). The earlier mini-games still live in
// src/games and can be opened from places on an island later on.
// Before it, each player on this device picks their own character; the very first player goes straight in.
// A player who has not said how old they are is asked first (the sums and words fit their age, see state/age.ts).
export function App() {
  const [player, setPlayer] = useState<string | null>(() => {
    const now = activePlayer();
    if (now || players().length) return now;
    const first = addPlayer();
    choosePlayer(first);
    return first;
  });
  // How old the player said they are; null until Bo has asked (once per player).
  const [age, setAge] = useState<number | null>(() => (player ? ageOf(player) : null));
  const pick = (id: string | null) => {
    if (id) choosePlayer(id);
    setAge(id ? ageOf(id) : null);
    setPlayer(id);
  };
  // Leaving a game: forget the player only after the world has closed, as it saves one last time under their name.
  useEffect(() => {
    if (!player) choosePlayer(null);
  }, [player]);

  if (!player) return <Players onPick={pick} onAdd={() => pick(addPlayer())} />;
  if (age === null) {
    return (
      <Age
        onPick={(n) => {
          saveAge(n, player);
          setAge(n);
        }}
      />
    );
  }
  // A new key builds the world afresh, from this player's own save.
  return <World key={player} onSwitch={() => pick(null)} />;
}
