import type { JumpText } from '../../world/water/jumpText';

// Dutch (the source): the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and en-jump.ts in step.

const text: JumpText = {
  job: {
    title: 'Fierljeppen',
    intro: ['Bij de sloot ligt een rek met lange stokken. Daarmee spring je over het water!', 'Spring over de greppel. En dan over de sloot.'],
    done: ['Droog over! Zo kwamen boeren vroeger bij hun koeien.', 'Hoe beter het eiland het water aankan, hoe smaller de sloten. Dan spring je makkelijker.'],
    steps: ['Spring over de greppel', 'Spring over de sloot. Nu klim je zelf!'],
    labels: ['Slootje springen'],
  },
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
      sick: 'De sloten zijn breed. De oevers zijn glad!',
      mid: 'De sloten worden smaller.',
      well: 'Smalle sloten. Lekker springen!',
    },
    how: {
      run: 'Tik snel op Ren. Stok op de plank.',
      climb: 'Klim hoog.',
      auto: 'Klimmen gaat vanzelf.',
      let: 'Los bij groen.',
    },
    keys: 'Pijltje omhoog: ren en klim. Spatie: stok en los.',
    start: 'Start',
    buttons: { run: 'Ren!', plant: 'Stok!', wait: 'Wacht...', let: 'Los!', climb: 'Klim!', again: 'Nog een keer!', next: 'Verder!' },
    ditch: 'Sloot {n} van {of}',
    best: 'Record: {m} meter',
    decimal: ',',
    flag: '{m} m',
    pops: {
      early: 'Te vroeg! Je stok zit vast.',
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
      plant: 'Te vroeg op Stok. Je stok bleef in het gras steken. Wacht tot je op de plank bent.',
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
