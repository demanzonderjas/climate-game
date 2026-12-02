import type { Strings } from '../i18n';
// Buildings you can go into for a learning game (see House.tsx): the houses on Kanjereiland
// and buildings on the other islands (a `room` on a prop or a craft door in src/world/isles).

/** What a word, a question or a statement is about; a building picks the subjects that suit it. */
export type Topic = 'nature' | 'animals' | 'weather' | 'energy' | 'travel' | 'waste' | 'sea' | 'food' | 'farm';

/**
 * The game inside (see House.tsx and HouseGames.tsx). Without topics, anything goes.
 *   search    word search            quiz      picture quiz          tf        true or not true
 *   kriskras  words into a crossword woordmix  unscramble a word     ijsje     guess the word before the ice melts
 *   groepen   sort cards into two groups        volgorde  put the steps in order
 *   waag      weigh what plant food and meat cost the earth (Waag.tsx)
 *   lab       the greenhouse lab (src/games)    memory    memory (src/games)
 */
export type Room = {
  game: 'search' | 'waag' | 'quiz' | 'tf' | 'kriskras' | 'woordmix' | 'ijsje' | 'groepen' | 'volgorde' | 'lab' | 'memory';
  topics?: Topic[];
};

/** What a building's game says (button, title, Bo's first words, the thank-you): the farm's word search talks about the farm. */
export function roomText(h: Strings['world']['houses'], room: Room) {
  const farm = room.game === 'search' && room.topics?.length === 1 && room.topics[0] === 'farm';
  return farm ? { ...h.games.search, ...h.farmSearch } : h.games[room.game];
}

/** A building with a room, as it stands in the world: `h` tall, `r` wide. `key` is unique on its island. */
export type RoomSpot = { key: string; x: number; y: number; h: number; r: number; art: string; room: Room };
