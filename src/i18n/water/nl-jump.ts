import type { JumpText } from '../../world/water/jumpText';

// Dutch (the source): the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and en-jump.ts in step.

const text: JumpText = {
  labels: { go: 'Slootje springen' },
  hints: {},
  game: {
    title: 'Fierljeppen',
    back: 'Terug',
    story: [
      'In Friesland springen ze over sloten. Met een lange stok!',
      'Vroeger deden boeren dat om bij hun koeien te komen. Een brug was vaak ver weg.',
      'Nu is het een sport. Die heet fierljeppen. Dat is Fries voor: ver springen.',
    ],
    toCourses: 'Ik wil springen!',
    courses: ['De greppel', 'De sloot', 'Twee sloten', 'Drie sloten', 'De brede vaart'],
    row: { one: '1 sloot', many: '{n} sloten op een rij' },
    locked: 'Spring eerst over de sloot hiervoor.',
    isle: {
      sick: 'Het eiland kan het water nog niet aan. De sloten staan vol en breed. De oevers zijn modder. Glad!',
      mid: 'Het eiland kan al meer water aan. De sloten worden smaller en de oevers steviger.',
      well: 'Het eiland kan het water aan. De sloten zijn smal en de oevers stevig. Lekker springen!',
    },
    how: {
      run: 'Ren naar de sloot. Druk op Stok als je op de plank bent. Hoe dichter bij de rand, hoe beter.',
      climb: 'Klim! Elke tik is een greep hoger. Hoe hoger je zit, hoe verder je komt.',
      auto: 'Klimmen gaat bij deze sloot vanzelf.',
      let: 'Laat los als het kruisje groen is. Te vroeg? Plons!',
    },
    keys: 'Met toetsen: spatie voor rennen, stok en los. Pijltje omhoog om te klimmen.',
    start: 'Start',
    buttons: { run: 'Ren!', plant: 'Stok!', wait: 'Wacht...', let: 'Los!', climb: 'Klim!', again: 'Nog een keer!', next: 'Verder!' },
    ditch: 'Sloot {n} van {of}',
    best: 'Record: {m} meter',
    decimal: ',',
    flag: '{m} m',
    pops: {
      early: 'Te vroeg! Wacht op de plank.',
      plant: ['Stok erin!', 'Mooi gezet!', 'Precies op de rand!'],
      top: 'Helemaal boven!',
      over: 'Nu mag je los!',
      wait: 'Nog niet. Eerst over de top.',
      land: '{m} meter!',
      flop: 'Plof! {m} meter.',
      record: 'Nieuw record!',
      splash: ['Plons!', 'Nat pak!', 'Plons! Koud!'],
      now: 'Nu!',
    },
    why: {
      edge: 'Je rende de sloot in. Druk op Stok als je op de plank bent.',
      early: 'Te vroeg los. Wacht tot het kruisje groen is.',
      low: 'Je zat niet hoog genoeg. Klim hoger, dan kom je verder.',
      slip: 'Glibber! Je gleed van de modder. Spring er voorbij.',
    },
    help: 'Kijk naar de knop. Die wordt groen als het moment goed is.',
    result: {
      win: 'Je bent over!',
      dry: 'Droog over! De gouden klomp is voor jou.',
      wet: { one: '1 keer nat. Dat hoort erbij!', many: '{n} keer nat. Dat hoort erbij!' },
      line: 'Sloot {n}: {m} meter',
      record: 'Nieuw record!',
      tip: 'Help het eiland met het water. Dan worden de sloten smaller en de oevers stevig.',
      all: 'Je sprong over alle sloten van Waterland!',
      again: 'Nog een keer',
      next: 'Volgende',
      done: 'Klaar',
    },
  },
};

export default text;
