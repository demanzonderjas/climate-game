import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';

// The texts of job telling (English; Dutch is the source: nl-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: {
    title: 'The big count',
    intro: ['Do you remember how many animals you counted at the edge of the reef?', 'Dive there one more time and count again!'],
    done: [
      'You counted twice. That shows you what has changed.',
      'The reef got better because of everything together. Because of you, and everyone on all the islands.',
      'Thank you, climate hero!',
    ],
    steps: ['Dive at the edge of the reef and count again', "Make the bars on Lani's board", 'Give every island a piece of cake ({n}/{of})', 'Party with Bo'],
    labels: ['Count', 'Board', 'Cake', 'Party'],
  },
};

export const text: EndingText = {
  labels: { board: 'Count board', slice: 'Piece of cake', greet: 'Cake for {who}', party: 'Disco!', discoOff: 'Disco off', discoOn: 'Disco on' },
  hints: {
    counted: 'Counted! Take the slate to Lani in the reef lab.',
    boardDone: 'What a difference! Look, a boat is coming.',
    boat: 'Here they are! People from all the islands are coming to the beach. And there is cake!',
    toBo: 'Everyone did something for the sea. Tap Bo for the party!',
    toCake: 'Take a piece of cake and bring it to an island.',
    giveSlice: 'Bring the cake to an island that has none yet.',
    toLab: 'Lani wants to put your count on her board. Go to the reef lab.',
    toBeach: 'Visitors are coming! Go to the beach by the pier.',
  },
  hello: {
    kanjer: 'Yum, cake! We come from Hero Island!',
    stad: 'Thank you! We come from City Island!',
    boer: 'Tasty! We come from Farm Island!',
    ijs: 'Yum! We come from Ice Island!',
    water: 'Thank you! We come from Waterland!',
  },
  told: {
    kanjer: 'Sam: We planted trees and the coal plant went off. Less CO2, so less warmth for the sea.',
    stad: 'Mo: On City Island we cycle and the sun gives us power. That keeps the earth and the sea less warm.',
    boer: 'Bram: We eat our own vegetables and less meat. And no more poison washes into the sea.',
    ijs: 'Noor: We measure the ice. Less warmth: then it melts less and the sea rises less.',
    water: 'Jet: We catch the rain and keep the water clean. Clean water is good for the sea.',
  },
  board: {
    title: "Lani's count board",
    back: 'Done',
    first: 'First',
    now: 'Now',
    how: 'Look at the slate. Drag a block to the "Now" bar for each animal.',
    tooMany: 'You did not count that many. Look at the slate again.',
    built: '{n} {a}. Just like on the slate!',
    allBuilt: 'All the bars are on the board!',
    most: 'Which animal came back the most? Tap it.',
    mostWrong: 'Look at the difference between the two bars.',
    mostRight: 'Yes! The {a} came back the most.',
    newKinds: 'Which animals were not there the first time? Tap all of them.',
    newWrong: 'That animal was there the first time already.',
    newRight: 'Well done! Those animals are back, because the reef is better.',
    sum: 'The first time you counted {a} animals. Now {b}. How many more is that?',
    sumWrong: 'Count on from {a} to {b}.',
    sumRight: 'Yes, {n} animals more!',
    why: 'Counting shows what has changed. And it changed because of everything together: less dirt here, and less warmth because of all the islands.',
    done: 'Done',
  },
  names: {
    'vis-zij': 'reef fish',
    clownvis: 'clownfish',
    papegaaivis: 'parrotfish',
    'schildpad-zij': 'turtles',
    zeepaardje: 'seahorses',
    rog: 'rays',
    octopus: 'octopuses',
  },
};
