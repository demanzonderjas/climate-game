import type { JobText } from '../../world/isles/types';
import type { JellyText } from '../../world/reef/jelly';

// The texts of job kwal and the game "Jellyfish or bag?" (German; Dutch is the source: nl-jelly.ts).

export const jobs: Record<string, JobText> = {
  kwal: {
    title: 'Qualle oder Tüte?',
    intro: ['Eine Plastiktüte sieht aus wie eine Qualle!', 'Geh zum [[kwalpaal]] Pfahl am Strand und schwimm als Schildkröte.'],
    done: ['Du bist die erste Strecke geschwommen!', 'Schildkröten fressen manchmal eine Tüte, weil sie aussieht wie eine Qualle.'],
    steps: ['Schwimm die erste Strecke als Schildkröte'],
    labels: ['Schwimmen'],
  },
};

export const text: JellyText = {
  title: 'Qualle oder Tüte?',
  how: 'Du bist eine Schildkröte. Friss die Quallen. Lass das Plastik in Ruhe!',
  steer: 'Halte deinen Finger dorthin, wo du hinschwimmen willst.',
  fact: 'Es stimmt: Meeresschildkröten halten eine Plastiktüte manchmal für eine Qualle.',
  stretches: ['Entlang der Küste', 'Offenes Meer', 'Die Strömung'],
  news: ['Quallen und Tüten.', 'Jetzt auch Flaschenverschlüsse!', 'Jetzt auch Netze. Und es geht schnell!'],
  plastic: ['Es ist sehr, sehr viel Plastik im Meer.', 'Es ist viel Plastik im Meer.', 'Es ist weniger Plastik im Meer.', 'Es ist kaum noch Plastik im Meer.'],
  cleaner: 'Je weniger Plastik vom Land kommt, desto leichter das Schwimmen.',
  again: 'Nochmal',
  next: 'Weiter zu: {name}',
  back: 'Zurück zum Strand',
  eaten: 'Quallen gefressen',
  breaths: 'Atem',
  yum: ['Lecker!', 'Was für eine hungrige Schildkröte!', 'Mmm, Qualle!', 'Gut gesehen!'],
  bag: 'Igitt! Das war eine Plastiktüte. Die kann eine Schildkröte nicht fressen.',
  cap: 'Aua! Ein Flaschenverschluss. Plastik ist kein Futter.',
  net: 'Oje, ein altes Netz! Du steckst kurz fest.',
  tips: [
    'Schau genau hin: Eine Qualle drückt sich zusammen, um zu schwimmen.',
    'Eine Tüte schwimmt nicht. Sie treibt nur mit dem Wasser.',
    'Eine Qualle hat dünne Fäden. Eine Tüte hat Henkel.',
    'Unsicher? Dann lass es in Ruhe.',
  ],
  rest: 'Zeit zum Ausruhen',
  restWhy: 'Die Schildkröte schwimmt nach oben, um zu atmen. Plastik im Bauch fühlt sich nicht gut an.',
  swum: 'Geschafft!',
  score: 'Quallen gefressen: {n}',
  left: 'Plastik in Ruhe gelassen: {n}',
  best: 'Dein Bestwert: {n}',
  newBest: 'Das ist dein Bestwert!',
  firstPoints: '+2 Klimapunkte: das erste Mal, dass du diese ganze Strecke geschwommen bist!',
  betterPoint: '+1 Klimapunkt: besser als je zuvor!',
  label: 'Qualle oder Tüte?',
  after: 'Gut geschwommen! Je weniger Plastik, desto besser für die Schildkröten.',
};
