import type { RiverText } from '../../world/water/riverText';

// English: room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and en-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Give the river room',
    intro: ['Give the water room. Then the river stays lower.', 'First look at the [[zandtafel]] sand table, at the foot of the dike.'],
    done: ['The river has room!', 'The water spreads out wide. So it stays lower by the village.'],
    steps: ['Test three rivers at the [[zandtafel]] sand table', 'Dig the channel: {n} of {of}', 'Take the [[schaap]] sheep to the mound', 'Open the [[inlaat]] inlet'],
    labels: ['Test', 'Dig', 'Come along', 'Open'],
  },
  labels: {
    table: 'Sand table',
    spade: 'Take the spade',
    back: 'Put back',
    dig: 'Dig',
    come: 'Come along',
    pet: 'Stroke',
    inlet: 'Open',
    test: 'High water',
  },
  hints: {
    tableFirst: 'Go to the [[zandtafel]] sand table first.',
    toSpade: 'Take the [[graafschep]] spade by the river.',
    needSpade: 'Take the [[graafschep]] spade first. Follow the arrow.',
    gotSpade: 'Dig between the pegs.',
    sod: 'Dig once more!',
    dug: 'Dug: {n} of {of}!',
    allDug: 'The channel is done! Take the [[schaap]] sheep to the mound.',
    allDugGate: 'The channel is done! Now the inlet can open.',
    follow: 'Take the [[schaap]] sheep to the mound. Follow the arrow.',
    stay: 'Go back, and the sheep will follow again.',
    onMound: 'The sheep stand dry on the mound.',
    wetSheep: 'Wet feet! Take the [[schaap]] sheep to the mound.',
    digFirst: 'Dig all eight stretches first.',
    sheepFirst: 'Wait! The sheep to the mound first.',
    opened: 'The inlet is open! Look, here comes the water!',
    test: 'Here comes the high water. Watch the channel!',
    wadeChannel: 'Water in the channel: here the river has room.',
  },
  table: {
    title: 'The sand table',
    back: 'Back',
    names: { narrow: 'Narrow, with high dikes', plain: 'Wide', channel: 'Wide, with a channel' },
    seen: {
      narrow: 'The water has nowhere to go. It climbs to the top of the dike... and runs over it!',
      plain: 'The water spreads out wide over the land beside the river. It stays much lower.',
      channel: 'The water has an extra channel too. See how low it stays!',
    },
    guess: 'Three rivers of sand. Soon a lot of water is coming. Which one keeps the village driest? Put your flag there.',
    guessed: 'You think: {name}. Could it be right? Let us test it!',
    test: 'Test',
    pour: 'Drag the watering can to a river. Every river gets the same amount of water.',
    pouring: 'Here comes the water...',
    high: 'Wet: {n}',
    ask: 'Look at the gauges by the villages. At which river did the water stay lowest?',
    wrong: 'Look again. Count the wet stripes on the gauge.',
    show: 'Look, it is this one: only {n} stripes are wet here.',
    rightGuess: 'Yes! Your guess was right. The river with the channel keeps the village driest.',
    otherGuess: 'Yes! First you thought: {name}. Now you know for sure: the channel works best. That is what a test is for!',
    next: 'Next',
    why: 'High dikes squeeze the river narrow. Then the water has to go up. Give it room and it stays low. With a channel, lower still.',
    done: 'Done',
    flag: 'Your flag',
    can: 'The watering can',
  },
};

export default text;
