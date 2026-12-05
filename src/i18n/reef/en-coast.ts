import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// The texts of job kust (English; Dutch is the source: nl-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Mangroves and seagrass',
    intro: [
      'The coast is bare: no mangroves and no seagrass left.',
      'Take young [[mangrove-bak]] mangroves from the crate. Plant them at low tide.',
    ],
    done: ['The coast is green again, above and under water!', 'They break the waves and keep carbon in the mud.'],
    steps: ['Plant [[mangrove-bak]] mangroves along the creek ({n}/{of})', 'Plant seagrass in the lagoon', 'Find the young fish between the roots', 'Dig up some mud'],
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
    tray: 'Plant them along the creek at low tide.',
    needTray: 'Fetch a [[mangrove-bak]] tray of mangroves from the crate.',
    waitLow: 'The water is high. Wait for low tide.',
    waitHigh: 'Wait until the water comes back.',
    growing: 'The mangroves are still growing. Come and look again soon!',
    planted: 'Well planted! {n} to go.',
    banksDone: 'The creek is green! Now the seagrass.',
    meadowDone: 'The seagrass is back, and so is the seahorse!',
    fishDone: 'The roots are a nursery for fish!',
    spade: 'Dig in the mud at low tide.',
    mudDone: 'The mud keeps carbon for a very long time!',
    toMeadow: 'Swim to the [[duikboei]] buoy at the seagrass and dive.',
    toRoots: 'Look between the roots at high tide.',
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
