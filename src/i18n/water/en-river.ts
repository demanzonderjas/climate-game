import type { RiverText } from '../../world/water/riverText';

// English: room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and en-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Give the river room',
    intro: [
      'A higher dike is not always best.',
      'Give the water room. Then the river stays lower.',
      'How does that work? Look at the sand table, at the foot of the dike.',
    ],
    done: [
      'The river has room!',
      'The high water spreads out wide now: through the channel and over the grass.',
      'So the river stays lower by the village.',
    ],
    steps: ['Test three rivers at the sand table', 'Dig the channel: {n} of {of}', 'Take the sheep to the mound', 'Open the inlet'],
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
    tableFirst: 'Go to the sand table first. There you see what works best.',
    toSpade: 'Now for real! Take the spade by the river and dig a channel.',
    needSpade: 'You need the spade for this. The arrow shows where it is.',
    gotSpade: 'Dig between the pegs. Eight stretches, from the river to the river.',
    sod: 'The grass is off. Dig once more, then this stretch is deep enough.',
    dug: 'Dug: {n} of {of} stretches. Keep going!',
    allDug: 'The channel is done! Now take the sheep to the mound. Soon there is water here.',
    allDugGate: 'The channel is done! Now the inlet can open.',
    follow: 'The sheep walk along with you. Take them to the mound. The arrow shows the way.',
    stay: 'The sheep stay in the grass by the river. Walk back, then they come along again.',
    onMound: 'The sheep are on the mound. There they stay dry when the river is high.',
    wetSheep: 'The sheep are getting wet feet! On the mound it is dry.',
    digFirst: 'The channel is not done yet. Dig all eight stretches first.',
    sheepFirst: 'Wait! First the sheep to the mound. Soon there is water here.',
    opened: 'The inlet is open! Here comes the high water. Just look!',
    test: 'Here comes the high water. See what the channel does!',
    wadeChannel: 'There is water in the channel. That is how it should be: here the river has room.',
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
