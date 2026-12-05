import type { RainText } from '../../world/water/rainText';

// English: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and en-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Catch the rain',
    intro: ['Rain from the roofs runs straight into the drain. What a waste!', 'Catch it in [[regenton]] barrels, at three houses.'],
    done: ['The gardens got water from your barrels!', 'Saving rain for dry days is smart.'],
    steps: [
      'Lay the gutter to the [[regenton]] rain barrel at three houses ({n} of {of})',
      'Lay [[sedummat]] sedum mats on the roof of the bike shed ({n} of {of})',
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
    barrelIn: 'The barrel is in! Watch it fill up.',
    matTaken: 'Take the [[sedummat]] sedum mat to the bike shed.',
    needMat: 'Get a [[sedummat]] sedum mat from the pile.',
    roofMore: 'Rolled out! {n} to go.',
    roofDone: 'The roof is green! It drinks up the rain.',
    rainComes: 'Here comes the rain. The barrels fill up!',
    dryComes: 'Now it gets hot and dry. Look at the gardens!',
    thirsty: 'The gardens are dry! Fill the [[watering-can]] watering can at a barrel.',
    filled: 'Take the water to a dry garden.',
    needCan: 'First fill the [[watering-can]] watering can at a barrel.',
    empty: 'This barrel is empty. Try another one.',
    allEmpty: 'All barrels are empty. Wait for rain.',
    wateredMore: 'The garden is drinking! {n} to go.',
    wateredAll: 'All gardens have water. Thanks to your rain!',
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
