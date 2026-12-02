import type { JumpText } from '../../world/water/jumpText';

// English: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and en-jump.ts in step.

const text: JumpText = {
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
      sick: 'The island cannot cope with the water yet. The ditches are full and wide. The banks are mud. Slippery!',
      mid: 'The island can cope with more water now. The ditches get narrower and the banks firmer.',
      well: 'The island can cope with the water. The ditches are narrow and the banks firm. Great for jumping!',
    },
    how: {
      run: 'Run to the ditch. Press Pole when you are on the board. The nearer to the edge, the better.',
      climb: 'Climb! Every tap is one grip higher. The higher you are, the further you get.',
      auto: 'At this ditch the climbing goes by itself.',
      let: 'Let go when the cross is green. Too early? Splash!',
    },
    keys: 'With keys: space to run, plant the pole and let go. Arrow up to climb.',
    start: 'Start',
    buttons: { run: 'Run!', plant: 'Pole!', wait: 'Wait...', let: 'Let go!', climb: 'Climb!', again: 'Once more!', next: 'Go on!' },
    ditch: 'Ditch {n} of {of}',
    best: 'Record: {m} metres',
    decimal: '.',
    flag: '{m} m',
    pops: {
      early: 'Too early! Wait for the board.',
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
