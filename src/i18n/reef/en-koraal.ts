import type { IsleText, JobText } from '../../world/isles/types';
import type { ReefText } from '../../world/reef/types';
import * as Plastic from './en-plastic';
import * as Clear from './en-clear';
import * as Warm from './en-warm';
import * as Coast from './en-coast';
import * as Turtle from './en-turtle';
import * as Jelly from './en-jelly';
import * as Ending from './en-ending';

// The Coral Sea as it is being rebuilt (docs/koraalzee-plan.md). Dutch is the source: nl-koraal.ts.

export const intro: IsleText['intro'] = [
  'Welcome to the Coral Sea, {name}!',
  'Under the water lies a coral reef. Lots and lots of fish live there.',
  'But the sea is ill. Plastic floats in it, and old nets.',
  'And the water is too warm. That turns the coral white.',
  'Dirt and warmth: two things. We will tackle them both!',
];

export const finish: IsleText['finish'] = {
  title: 'Every island is healthy again!',
  body: 'The reef is alive again, and every island is healthy. Together with everyone, you helped the earth, {name}. Thank you, climate hero!',
};

export const jobs: Record<string, JobText> = {
  snorkel: {
    title: 'Snorkel at the reef',
    intro: ['Kai has diving gear for you. It hangs on the [[duikrek]] rack.', 'Then you can swim and dive at the reef!'],
    done: ['You counted the animals at the reef!', 'Coral is an animal. White coral is ill.'],
    steps: ['Take your diving gear from the [[duikrek]] rack', 'Dive at the [[duikboei]] buoys of the snorkel trail ({n}/{of})', 'Count the animals at the edge of the reef'],
    labels: ['Take', 'Dive', 'Count'],
  },
  netten: {
    title: 'Away with the old nets',
    intro: ['Old fishing nets are drifting around. Animals get caught in them!', "Fetch the [[netschaar]] net scissors from Kai's rack."],
    done: ['All the animals are free and the nets are out of the sea!', 'A lost net keeps on catching.'],
    steps: ['Fetch the [[netschaar]] net scissors from the rack', 'Cut the animals free ({n}/{of})', 'Tow the nets to the harbour with the [[kano]] canoe ({n}/{of})'],
    labels: ['Take', 'Cut', 'Weigh'],
  },
  ...Plastic.jobs,
  ...Clear.jobs,
  ...Warm.jobs,
  ...Coast.jobs,
  ...Turtle.jobs,
  ...Jelly.jobs,
  ...Ending.jobs,
};

export const reef: ReefText = {
  labels: {
    gear: 'Diving gear',
    board: 'Get in',
    out: 'Get out',
    jumpIn: 'Jump in',
    dive: 'Dive',
    scissors: 'Net scissors',
    cut: 'Cut free',
    hook: 'Hook on',
    weigh: 'Weigh',
  },
  hints: {
    gearOn: 'Mask on! Walk into the lagoon.',
    noShore: 'Paddle to the shore to get out.',
    trailLeft: 'Found it! {n} more buoys.',
    trailDone: 'Done! Now dive at the [[duikboei]] buoy at the edge of the reef.',
    firstCount: 'Lani keeps your count.',
    scissors: 'Cut the animals free!',
    needScissors: 'Fetch the [[netschaar]] net scissors from Kai’s rack.',
    hooked: 'Paddle to the harbour!',
    harbourCloser: 'Paddle closer to the jetty.',
    netsLeft: 'Weighed! {n} more nets.',
    netsDone: 'All the nets are out of the water!',
    animalsLeft: 'Free! {n} to go.',
    animalsDone: 'All the animals are free!',
    deepNet: 'An animal is caught here. Dive and cut it free!',
    toCanoe: 'Fetch the nets with the [[kano]] canoe.',
    netHeavy: 'Too heavy! Tow it with the [[kano]] canoe.',
  },
  dive: {
    up: 'Go up',
    air: 'Air',
    airOut: 'Your air is nearly gone! Go up.',
    find: 'An animal is hiding here. Swim around and find it!',
    count: 'Count all the animals. Tap each animal once.',
    nets: 'An animal is caught in a net here. Swim to it and tap it.',
    look: 'Have a look around the reef.',
    closer: 'Swim a bit closer first.',
    noScissors: "You don't have the net scissors with you. They hang on Kai's rack.",
    next: 'Found it! Go up and swim to the next buoy.',
    onward: 'Onward',
    slate: "Lani's slate",
    counted: 'Done! You counted {n} animals. Up you go.',
    freed: 'Free! Swim back up.',
    how: 'Hold your finger where you want to swim.',
  },
  cut: {
    title: 'Cut the net',
    back: 'Back',
    how: 'Drag the scissors to the net and let go to snip. They can only snip {k} times!',
    left: 'Strands left: {n}. Snips left: {k}.',
    blunt: 'Oh no, the scissors are blunt! Tip: where two strands cross, you cut both at once.',
    again: 'Try again',
    free: 'Free!',
    why: 'This net was lost. It kept catching animals, even without a fisher.',
    done: 'Done',
  },
  scale: {
    title: 'The harbour scales',
    back: 'Done',
    read: 'How many kilos does this net weigh? Look where the red pointer is.',
    wrong: 'Look again carefully. Every mark is one kilo.',
    right: 'Yes! {n} kilos.',
    sum: 'How much did the three nets weigh together? {a} + {b} + {c}',
    sumWrong: 'Not yet. Add {a} + {b} + {c} slowly.',
    sumRight: 'Well done! {n} kilos of net, from just one lagoon.',
    more: 'Fetch the next net.',
    done: 'All that net catches nothing any more.',
    kg: 'kilos',
  },
  creatures: {
    clownvis: { name: 'Clownfish', fact: 'A clownfish lives in an anemone. The anemone stings, but not the clownfish!' },
    papegaaivis: { name: 'Parrotfish', fact: 'A parrotfish nibbles algae off the coral. What it poops out becomes white sand!' },
    zeepaardje: { name: 'Seahorse', fact: 'With seahorses, the father carries the eggs, in a pouch on his tummy.' },
    rog: { name: 'Eagle ray', fact: 'A ray swims as if it is flying. It looks for shells in the sand.' },
    octopus: { name: 'Octopus', fact: 'An octopus has eight arms and can change colour. That is how it hides.' },
  },
  plastic: Plastic.text,
  clear: Clear.text,
  warm: Warm.text,
  coast: Coast.text,
  turtle: Turtle.text,
  jelly: Jelly.text,
  ending: Ending.text,
};
