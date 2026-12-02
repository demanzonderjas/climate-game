import type { RainText } from '../../world/water/rainText';

// English: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and en-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Catch the rain',
    intro: ['The rain from the roofs runs straight down the drain. Gone! What a waste.', 'Catch it in barrels. Then you have water for dry days.', 'At three houses the drainpipe ends above a drain. Start there!'],
    done: ['It did not rain, and still the gardens got water. From your barrels!', 'Saving rain for dry days: that is smart.', 'A barrel does run empty one day. So be careful with water.'],
    steps: [
      'Lay the gutter to the rain barrel at three houses ({n} of {of})',
      'Lay sedum mats on the roof of the bike shed ({n} of {of})',
      'Let the rain fill the barrels',
      'Water the dry gardens from your barrels ({n} of {of})',
    ],
    labels: ['Lay the gutter', 'Lay on the roof', 'Look', 'Water'],
  },
  labels: {
    gutter: 'Lay the gutter',
    gutterAgain: 'Look at the gutter',
    mat: 'Take a mat',
    roof: 'Lay on the roof',
    fill: 'Fill the can',
    water: 'Water',
  },
  hints: {
    barrelIn: 'The barrel is in place! Here comes the rain. Watch it fill up.',
    matTaken: 'A mat full of sedum: little plants that can grow on a roof. Take it to the bike shed.',
    needMat: 'Fetch a sedum mat first. The stack is by the path to the dunes.',
    roofMore: 'Rolled out! {n} to go.',
    roofDone: 'The roof is green! Here comes the rain. The roof drinks it up, just like a sponge.',
    rainComes: 'Here comes the rain. Look: the barrels are filling up!',
    dryComes: 'The barrels are full. And now? It is getting hot and dry. Watch the gardens!',
    thirsty: 'The gardens are bone dry! Fill the watering can at a rain barrel.',
    filled: 'The can is full. Take the water to a dry garden.',
    needCan: 'Fill the watering can at a rain barrel first.',
    empty: 'This barrel is empty. Try another barrel.',
    allEmpty: 'All the barrels are empty. Wait for the rain: then they fill up again.',
    wateredMore: 'The garden is drinking! {n} to go.',
    wateredAll: 'All the gardens have water. Thanks to the rain you saved!',
  },
  gutter: {
    title: 'The gutter run',
    back: 'Back',
    intro: [
      'The rainwater falls straight down the drain. Drag gutters to the wall. The water must go into the barrel. And what is too much must go to the garden!',
      'Here the barrel is far away. You need more gutters. Mind: water only runs downhill.',
      'The little roof sends the water the wrong way. Bring it to the barrel with gutters. And then on to the garden!',
    ],
    test: 'Let it rain',
    build: 'Build on',
    done: 'Done',
    running: 'Here comes the rain. Watch where the water goes!',
    drain: 'Look: the water falls straight down the drain and is gone. Hang up gutters and catch it!',
    street: 'Splash! The water falls on the street. It must go into the barrel. Look where it drops off the gutter.',
    past: 'The garden gets water, but the barrel stays empty. So you have nothing for dry days.',
    spill: 'The barrel is full and runs over, onto the street. Lead that water to the garden with a gutter.',
    right: 'You did it! The water runs into the barrel. And what is too much, the garden drinks up.',
    way: 'Look, the yellow places show the way. That is where the gutters fit.',
    noFit: 'This gutter cannot hang there. Find a free place on the wall.',
    barrel: 'barrel',
    garden: 'garden',
    tray: 'Gutters',
  },
};

export default text;
