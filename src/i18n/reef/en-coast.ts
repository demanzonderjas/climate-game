import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// The texts of job kust (English; Dutch is the source: nl-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Mangroves and seagrass',
    intro: [
      'No trees grow along the creek any more. And the seagrass in the lagoon is gone.',
      'Take a tray of young mangroves from the crate. At low tide you can plant them.',
    ],
    done: [
      'The coast is green again, above and below the water!',
      'Mangroves and seagrass break the waves. Young fish grow up safely in them.',
      'And their mud keeps a lot of carbon. So they help against the warming too.',
    ],
    steps: ['Plant mangroves along the creek ({n}/{of})', 'Plant seagrass in the lagoon', 'Find the young fish between the roots', 'Dig up some mud'],
    labels: ['Plant', 'Dive', 'Look', 'Dig'],
  },
};

export const text: CoastText = {
  labels: {
    tray: 'Young mangroves',
    plant: 'Plant',
    bank: 'Bare bank',
    dive: 'Dive at the seagrass',
    roots: 'Look between the roots',
    spade: 'Spade',
    dig: 'Dig',
  },
  hints: {
    tray: 'A tray of young mangroves! Plant them on the bare banks of the creek at low tide.',
    needTray: 'Mangroves should grow here. Fetch a tray from the crate first.',
    waitLow: 'The water is still high. Wait a moment: at low tide the mud comes up.',
    waitHigh: 'The water is low. Wait until the water comes back: then the fish swim between the roots.',
    growing: 'The mangroves are still growing. Come and look again soon!',
    planted: 'Well planted! {n} more stretches of bank.',
    banksDone: 'The whole creek has mangroves! Now the seagrass in the lagoon.',
    meadowDone: 'The seagrass is back. And look: the seahorse has come back!',
    fishDone: 'All those young fish! The roots are their nursery.',
    spade: 'You have the spade. Dig in the mud by the mangroves at low tide.',
    mudDone: 'The mud keeps old leaves for a very long time. And the carbon in them too!',
    toMeadow: 'Swim to the buoy at the seagrass, in the north-east of the lagoon, and dive down.',
    toRoots: 'The mangroves are big! Look between their roots at high tide.',
  },
  plant: {
    title: 'Planting mangroves',
    back: 'Done',
    how: 'Drag the young mangroves onto the banks. On both sides!',
    dry: 'Too dry! The sea never comes up here. The roots need salt water.',
    deep: 'Too deep! In the water the little plant washes away.',
    full: 'This side has enough. Plant the rest on the other side.',
    close: 'Too close to another little plant. Give it some room.',
    good: 'Good, in the wet mud! {n} more.',
    tide: 'They are all in! Look, the water is coming back.',
    why: 'At high tide the mangroves stand in the sea. Their roots hold on to the mud and break the waves.',
  },
  meadow: {
    say: 'There used to be a field of seagrass here. Drag the little plants onto the spots in the sand.',
    where: 'Put the little plant on a spot in the sand.',
    good: 'Planted! Seagrass holds on to the sand.',
    done: 'The seagrass is back! Look, here comes the seahorse. It holds on to the grass.',
  },
  roots: {
    title: 'Between the roots',
    back: 'Done',
    how: 'Young fish hide between the roots. Tap every fish you see!',
    found: 'Found! {n} of {of}.',
    shark: 'A young shark! Sharks grow up between the roots too.',
    done: 'All the fish found! Big fish do not fit between the roots. So the little ones are safe, until they are big enough for the reef.',
  },
  mud: {
    title: 'Old mud',
    back: 'Done',
    how: 'There are old leaves in the mud. How old is each layer? Drag the time to the right layer.',
    wrong: 'Look again: the deeper, the older.',
    right: 'Well done!',
    ages: ['From this year', 'From when grandpa was little', 'Hundreds of years old', 'Thousands of years old'],
    agesYoung: ['New', 'Old', 'Very, very old'],
    done: 'On land a leaf rots away in a year. But the wet mud keeps old leaves, and the carbon in them, for a very long time.',
  },
};
