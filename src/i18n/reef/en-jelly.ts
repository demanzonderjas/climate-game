import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';

// The texts of job kwal and the game "Jellyfish or bag?" (English; Dutch is the source: nl-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: {
    title: 'Jellyfish or bag?',
    intro: ['A turtle eats jellyfish. But a plastic bag looks like a jellyfish!', 'Go to the post on the turtle beach. Swim through the sea as a turtle.'],
    done: ['You swam the first stretch!', 'Real turtles sometimes think a bag is a jellyfish. Then they eat plastic, and they get sick.', 'The game stays open. Swim again, or try a harder stretch!'],
    steps: ['Swim the first stretch as a turtle'],
    labels: ['Swim'],
  },
};

export const text: JellyText = {
  title: 'Jellyfish or bag?',
  how: 'You are a turtle. Eat the jellyfish. Leave the plastic alone!',
  steer: 'Hold your finger where you want to swim.',
  fact: 'It is true: sea turtles sometimes think a plastic bag is a jellyfish.',
  stretches: ['Along the coast', 'Open sea', 'The current'],
  news: ['Jellyfish and bags.', 'Now bottle caps too!', 'Now nets too. And it is fast!'],
  plastic: ['There is very much plastic in the sea.', 'There is a lot of plastic in the sea.', 'There is less plastic in the sea.', 'There is hardly any plastic left in the sea.'],
  cleaner: 'The less plastic comes from the land, the easier the swim.',
  again: 'Again',
  next: 'On to: {name}',
  back: 'Back to the beach',
  eaten: 'Jellyfish eaten',
  breaths: 'Breath',
  yum: ['Yummy!', 'What a hungry turtle!', 'Mmm, jellyfish!', 'Well spotted!'],
  bag: 'Yuck! That was a plastic bag. A turtle cannot eat that.',
  cap: 'Ouch! A bottle cap. Plastic is not food.',
  net: 'Oh no, an old net! You are stuck for a moment.',
  tips: [
    'Look closely: a jellyfish squeezes itself to swim.',
    'A bag does not swim. It only drifts along with the water.',
    'A jellyfish has thin strings. A bag has handles.',
    'Not sure? Then leave it alone.',
  ],
  rest: 'Time for a rest',
  restWhy: 'The turtle swims up to breathe. Plastic in your tummy does not feel good.',
  swum: 'You made it!',
  score: 'Jellyfish eaten: {n}',
  left: 'Plastic left alone: {n}',
  best: 'Your best: {n}',
  newBest: 'That is your best score!',
  firstPoints: '+2 climate points: the first time you swam this whole stretch!',
  betterPoint: '+1 climate point: better than ever!',
  label: 'Jellyfish or bag?',
  after: 'Well swum! The less plastic, the better for the turtles.',
};
