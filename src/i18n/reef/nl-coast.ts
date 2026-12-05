import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// De teksten van job kust (Dutch is the source; English in en-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Mangroven en zeegras',
    intro: [
      'De kust is kaal: geen mangroven en geen zeegras meer.',
      'Pak jonge [[mangrove-bak]] mangroven bij de kist. Plant ze bij laag water.',
    ],
    done: ['De kust is weer groen, boven en onder water!', 'Ze breken de golven en bewaren koolstof in de modder.'],
    steps: ['Plant [[mangrove-bak]] mangroven langs de kreek ({n}/{of})', 'Plant zeegras in de lagune', 'Zoek de jonge vissen tussen de wortels', 'Graaf een stuk modder op'],
    labels: ['Plant', 'Duik', 'Kijk', 'Graaf'],
  },
};

export const text: CoastText = {
  labels: {
    tray: 'Jonge mangroven',
    plant: 'Plant',
    bank: 'Kale oever',
    dive: 'Duik bij het zeegras',
    roots: 'Kijk tussen de wortels',
    spade: 'Schep',
    dig: 'Graaf',
  },
  hints: {
    tray: 'Plant ze bij laag water langs de kreek.',
    needTray: 'Haal een [[mangrove-bak]] bak mangroven bij de kist.',
    waitLow: 'Het water is hoog. Wacht op laag water.',
    waitHigh: 'Wacht tot het water terugkomt.',
    growing: 'De mangroven groeien nog. Kijk zo nog eens!',
    planted: 'Mooi geplant! Nog {n}.',
    banksDone: 'De kreek is groen! Nu het zeegras.',
    meadowDone: 'Het zeegras is terug, en het zeepaardje ook!',
    fishDone: 'De wortels zijn een kinderkamer voor vissen!',
    spade: 'Graaf bij laag water in de modder.',
    mudDone: 'De modder bewaart koolstof heel lang!',
    toMeadow: 'Zwem naar de [[duikboei]] boei bij het zeegras en duik.',
    toRoots: 'Kijk bij hoog water tussen de wortels.',
  },
  plant: {
    title: 'Mangroven planten',
    back: 'Klaar',
    how: 'Sleep de jonge mangroven naar de oevers. Aan allebei de kanten!',
    dry: 'Te droog! Hier komt de zee nooit. De wortels hebben zout water nodig.',
    deep: 'Te diep! In het water spoelt het plantje weg.',
    full: 'Deze kant heeft genoeg. Plant de rest aan de andere kant.',
    close: 'Te dicht bij een ander plantje. Geef het wat ruimte.',
    good: 'Goed, in de natte modder! Nog {n}.',
    tide: 'Alles staat! Kijk, het water komt terug.',
    why: 'Bij hoog water staan de mangroven in de zee. Hun wortels houden de modder vast en breken de golven.',
  },
  meadow: {
    say: 'Hier was vroeger een veld van zeegras. Sleep de plantjes naar de plekken in het zand.',
    where: 'Zet het plantje op een plek in het zand.',
    good: 'Geplant! Zeegras houdt het zand vast.',
    done: 'Het zeegras is terug! Kijk, daar komt het zeepaardje. Het houdt zich vast aan het gras.',
  },
  roots: {
    title: 'Tussen de wortels',
    back: 'Klaar',
    how: 'Tussen de wortels verstoppen zich jonge vissen. Tik op elke vis die je ziet!',
    found: 'Gevonden! {n} van de {of}.',
    shark: 'Een jong haaitje! Ook haaien groeien op tussen de wortels.',
    done: 'Alle vissen gevonden! Grote vissen passen niet tussen de wortels. Zo zijn de kleintjes veilig, tot ze groot zijn voor het rif.',
  },
  mud: {
    title: 'Oude modder',
    back: 'Klaar',
    how: 'In de modder zitten oude bladeren. Hoe oud is elke laag? Sleep de tijd naar de goede laag.',
    wrong: 'Kijk nog eens: hoe dieper, hoe ouder.',
    right: 'Goed zo!',
    ages: ['Van dit jaar', 'Van toen opa klein was', 'Honderden jaren oud', 'Duizenden jaren oud'],
    agesYoung: ['Nieuw', 'Oud', 'Heel heel oud'],
    done: 'Op het land rot een blad in een jaar weg. Maar de natte modder bewaart oude bladeren, en de koolstof erin, heel lang.',
  },
};
