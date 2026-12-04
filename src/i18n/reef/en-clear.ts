import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';

// The texts of job water (English; Dutch is the source: nl-clear.ts).

export const jobs: Record<string, JobText> = {
  water: {
    title: 'Clean water for the reef',
    intro: [
      'Look, the lagoon is green. That is because of the pipe in the village.',
      'Dirty water from sinks and toilets runs straight into the creek, and then into the sea.',
      "First do a test in Lani's lab. What makes dirty water clean?",
    ],
    done: [
      'Now the water goes through your filter of sand and reeds first. Only then into the sea.',
      'The lagoon is getting clear. The algae on the coral go away.',
      'Clean water helps the reef stay strong. But the biggest danger is warm water. We will work on that next.',
    ],
    steps: ["Do the filter test in Lani's lab", 'Dig a pit by the creek', 'Put in gravel and sand ({n}/{of})', 'Plant the reeds ({n}/{of})', 'Lead the pipe through the filter'],
    labels: ['Test', 'Dig', 'Fill', 'Plant', 'Pipe'],
  },
};

export const text: ClearText = {
  labels: {
    test: 'Filter test',
    spade: 'Spade',
    dig: 'Dig',
    gravel: 'Gravel',
    sand: 'Sand',
    pour: 'Tip in',
    reed: 'Reed',
    plant: 'Plant',
    pipe: 'Pipe',
    fit: 'Fit it',
  },
  hints: {
    spade: 'You have the spade. Dig a pit in the field!',
    needSpade: 'You need the spade for that.',
    digMore: 'Good! Dig a few more times.',
    dug: 'The pit is ready!',
    gravelFirst: 'First the gravel, then the sand.',
    gravelIn: 'Gravel at the bottom. It stops the big bits of dirt. Now the sand!',
    sandFirst: 'Get the bucket of sand first.',
    sandIn: 'Sand on top. It stops the fine dirt. Now the reeds!',
    reedFirst: 'First the pit has to be full of gravel and sand.',
    planted: 'The reed is in! {n} more to go.',
    allPlanted: 'The filter is ready! Now lead the pipe through it.',
    pipeFirst: 'Pick up the pipe first. It lies by the field.',
    pipeOn: 'Take the pipe to the drain by the creek.',
    clearing: 'The dirty water goes through the filter now. Watch the lagoon get clear!',
    clearNow: 'The lagoon is clear again! No more algae on the coral.',
    toField: 'Now build a real filter! The field is by the creek, in the village.',
    testFirst: 'First do the filter test with Lani.',
    putDown: 'Put the spade down. Then your hands are free for the gravel.',
  },
  test: {
    title: 'The filter test',
    back: 'Done',
    guess: 'Four funnels: gravel, sand, reeds and nothing. Which one makes the water cleanest? Tap your guess!',
    guessed: 'You think: {what}. Let us test it!',
    pour: 'Drag the jug of dirty water to a funnel.',
    pouring: 'Well done! Pour into the other funnels too.',
    pick: 'Which jar is clearest? Tap it.',
    order: 'Tap the jars, from clear to dirty.',
    orderNext: 'Good! And which one comes next?',
    right: 'Yes! Sand makes the water clearest.',
    wrong: 'Look again carefully. Which water is clearest?',
    guessRight: 'Your guess was right!',
    guessWrong: 'You thought {what}. Good thing we tested it!',
    why: 'Gravel stops big bits. Sand stops the fine dirt too. And reeds eat dirt you cannot see with their roots. That dirt is food for algae. Together they work best!',
    build: 'Build the filter',
    names: { gravel: 'gravel', sand: 'sand', reed: 'reeds', none: 'nothing' },
  },
};
