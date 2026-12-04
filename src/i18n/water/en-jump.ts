import type { JumpText } from '../../world/water/jumpText';

// English: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and en-jump.ts in step.

const text: JumpText = {
  job: {
    title: 'Pole jumping',
    intro: ['By the ditch is a rack of long poles. With one you jump over the water!', 'Jump the trench. Then jump the ditch.'],
    done: ['Across and dry! That is how farmers got to their cows long ago.', 'The better the island copes with water, the narrower the ditches. Then jumping is easier.'],
    steps: ['Jump the trench', 'Jump the ditch. Now you climb yourself!'],
    labels: ['Jump the ditch'],
  },
  labels: { go: 'Jump the ditch' },
  hints: {},
  game: {
    title: 'Pole jumping',
    back: 'Back',
    story: [
      'In Friesland people jump over ditches. With a long pole!',
      'Long ago farmers did that to get to their cows. A bridge was often far away.',
      'Now it is a sport. It is called fierljeppen. That is Frisian for: far jumping.',
    ],
    toCourses: 'I want to jump!',
    courses: ['The trench', 'The ditch', 'Two ditches', 'Three ditches', 'The wide canal'],
    row: { one: '1 ditch', many: '{n} ditches in a row' },
    locked: 'First jump the ditch before this one.',
    isle: {
      sick: 'The ditches are wide. The banks are slippery!',
      mid: 'The ditches get narrower.',
      well: 'Narrow ditches. Great for jumping!',
    },
    how: {
      run: 'Tap Run fast. Pole on the board.',
      climb: 'Climb high.',
      auto: 'Climbing goes by itself.',
      let: 'Let go on green.',
    },
    keys: 'Arrow up: run and climb. Space: pole and let go.',
    start: 'Start',
    buttons: { run: 'Run!', plant: 'Pole!', wait: 'Wait...', let: 'Let go!', climb: 'Climb!', again: 'Once more!', next: 'Go on!' },
    ditch: 'Ditch {n} of {of}',
    best: 'Record: {m} metres',
    decimal: '.',
    flag: '{m} m',
    pops: {
      early: 'Too early! Your pole is stuck.',
      plant: ['Pole in!', 'Nicely planted!', 'Right on the edge!'],
      top: 'All the way up!',
      over: 'Now you may let go!',
      wait: 'Not yet. Over the top first.',
      land: '{m} metres!',
      flop: 'Flop! {m} metres.',
      record: 'New record!',
      splash: ['Splash!', 'Soaking wet!', 'Splash! Cold!'],
      now: 'Now!',
    },
    why: {
      plant: 'Pole too early. It got stuck in the grass. Wait until you are on the board.',
      edge: 'You ran into the ditch. Press Pole when you are on the board.',
      early: 'You let go too early. Wait until the cross is green.',
      low: 'You were not high enough. Climb higher, then you get further.',
      slip: 'Slippery! You slid off the mud. Jump past it.',
    },
    help: 'Watch the button. It turns green when the moment is right.',
    result: {
      win: 'You are across!',
      dry: 'Across and dry! The golden clog is yours.',
      wet: { one: 'Wet 1 time. That is part of it!', many: 'Wet {n} times. That is part of it!' },
      line: 'Ditch {n}: {m} metres',
      record: 'New record!',
      tip: 'Help the island with the water. Then the ditches get narrower and the banks firm.',
      all: 'You jumped every ditch of Waterland!',
      again: 'Once more',
      next: 'Next',
      done: 'Done',
    },
  },
};

export default text;
