// The skating race on IJseiland's frozen lake (src/world/Race.tsx). Same shape as nl-race.ts.

import type { RaceText } from './nl-race';

export const race: RaceText = {
  title: 'Skating race',
  back: 'Back',
  tracks: ['The loop', 'The bean', 'The hairpin', 'The grand final'],
  names: { kid: 'You', fox: 'Arctic fox', seal: 'Seal', bear: 'Polar bear' },
  the: { kid: 'You', fox: 'The arctic fox', seal: 'The seal', bear: 'The polar bear' },
  rivals: [
    'Arctic fox: "I\'m small and quick in the bends. Can you keep up with me?"',
    'Seal: "On my belly I slide fastest. You\'ll never pass me on the straights!"',
    'Polar bear: "I\'m big and strong. Don\'t come too close, or I\'ll push you aside!"',
    'Polar bear: "The grand final! Whoever wins gets the cup."',
  ],
  story: [
    'In the Netherlands, people used to skate on natural ice almost every winter.',
    'There was even a 200-kilometre tour past eleven towns: the Elfstedentocht.',
    'But the winters have become too warm. It hasn\'t been held since 1997.',
    'Here the ice is still thick enough. Shall we race?',
  ],
  how: {
    steer: 'Drag or point where you want to go.',
    auto: 'You skate by yourself. You steer!',
    items: 'Skate through an ice block and see what\'s inside.',
  },
  thin: {
    few: 'The island is nice and cold: there is only a little thin ice.',
    many: 'Careful: the island has got warm, there is lots of thin ice.',
  },
  start: 'Start!',
  toTracks: 'Pick a track',
  go: 'Go!',
  lap: 'Lap {n} of {of}',
  last: 'Last lap!',
  places: ['1st', '2nd', '3rd', '4th'],
  use: 'Use',
  items: {
    flake: 'Snowflake: super fast for a moment!',
    ball: 'Snowball: roll it at whoever is ahead.',
    wind: 'A cold wind blows you forward.',
    fish: 'Fish! A seal or polar bear stops to eat it.',
  },
  itemNames: { flake: 'Snowflake!', ball: 'Snowball!', wind: 'Cold wind!', fish: 'Fish!' },
  pops: {
    boost: 'Black ice: whoosh!',
    crack: 'Crack!',
    sink: 'Splash! Thin ice.',
    hitBy: '{name} hit you with a snowball!',
    youHit: 'Hit! {name} spins round.',
    coming: 'Look out, a snowball!',
    hit: 'Bonk!',
    eat: 'Yum!',
    bump: 'Shove!',
    slip: 'In the slipstream!',
  },
  result: {
    win: 'You won! The cup is yours!',
    place: 'You came {place}.',
    time: 'Time: {t} seconds',
    best: 'Your fastest time here: {t} seconds',
    again: 'Again',
    next: 'Next track',
    done: 'Done',
    olaf: [
      'Olaf: "Well skated! Again? I\'m sure you\'ll catch them."',
      'Olaf: "Take the bends on the inside, that\'s quicker. Try again!"',
      'Olaf: "Nearly! Grab the ice blocks, they help you along."',
    ],
    all: 'You won every track. What a champion!',
  },
};
