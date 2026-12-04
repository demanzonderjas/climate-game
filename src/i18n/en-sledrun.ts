// The dog sled ride along IJseiland's sled trail (src/world/SledRun.tsx). Dutch (nl-sledrun.ts) is the source.

import type { SledRunText } from './nl-sledrun';

export const sledrun: SledRunText = {
  title: 'The sled trail',
  back: 'Back',
  story: 'Olaf: "My dogs run without petrol. Off to the camp!"',
  groups: { jump: 'Jump over', steer: 'Steer past', grab: 'Grab' },
  melt: 'The island is warm: lots of meltwater!',
  start: 'Go, dogs!',
  go: 'Go!',
  jump: 'Jump',
  bump: ['Ouch, a rock!', 'Bump!', 'Oops!', 'Watch out!'],
  splash: 'Splash! Meltwater.',
  fish: 'Yum! Extra fast!',
  things: { rock: 'Rock', stump: 'Tree stump', melt: 'Meltwater', tree: 'Tree', ice: 'Ice block', fox: 'Arctic fox', deer: 'Reindeer', fish: 'Fish' },
  result: {
    title: 'You reached the camp!',
    time: 'Time: {t} seconds',
    best: 'Your best time: {t} seconds',
    newBest: 'Your fastest ride ever!',
    fish: 'Fish: {n}',
    bumps: 'Bumped: {n} times',
    noBumps: 'You didn’t bump into anything!',
    olaf: [
      'In Greenland, hunters ride dog sleds over the sea ice. But the ice stays for a shorter time every year, because the earth is getting warmer.',
      'A snowmobile runs on petrol. My dogs run on fish and a pat on the head!',
      'The colder the island, the less meltwater on the trail. So your work helps my dogs too.',
    ],
    again: 'Again',
    done: 'Get off',
  },
};
