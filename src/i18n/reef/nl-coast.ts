import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// De teksten van job kust (Dutch is the source; English in en-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Mangroven en zeegras',
    intro: [
      'Langs de kreek groeien geen bomen meer. En in de lagune is het zeegras weg.',
      'Pak een bak jonge mangroven bij de kist. Bij laag water kun je ze planten.',
    ],
    done: [
      'De kust is weer groen, boven en onder water!',
      'Mangroven en zeegras breken de golven. Jonge vissen groeien er veilig op.',
      'En hun modder bewaart heel veel koolstof. Zo helpen ze ook tegen de opwarming.',
    ],
    steps: ['Plant mangroven langs de kreek ({n}/{of})', 'Plant zeegras in de lagune', 'Zoek de jonge vissen tussen de wortels', 'Graaf een stuk modder op'],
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
    tray: 'Een bak jonge mangroven! Plant ze bij laag water op de kale oevers van de kreek.',
    needTray: 'Hier moeten mangroven komen. Haal eerst een bak bij de kist.',
    waitLow: 'Het water is nog hoog. Wacht even: bij laag water komt de modder boven.',
    waitHigh: 'Het water is laag. Wacht even tot het water terugkomt: dan zwemmen de vissen tussen de wortels.',
    growing: 'De mangroven groeien nog. Kijk zo nog eens!',
    planted: 'Mooi geplant! Nog {n} stukken oever.',
    banksDone: 'De hele kreek heeft mangroven! Nu het zeegras in de lagune.',
    meadowDone: 'Het zeegras staat er weer. En kijk: het zeepaardje is terug!',
    fishDone: 'Al die jonge vissen! De wortels zijn hun kinderkamer.',
    spade: 'Je hebt de schep. Graaf bij laag water in de modder bij de mangroven.',
    mudDone: 'De modder bewaart oude bladeren heel lang. En de koolstof erin ook!',
    toMeadow: 'Zwem naar de boei bij het zeegras, in het noordoosten van de lagune, en duik naar beneden.',
    toRoots: 'De mangroven zijn groot! Kijk bij hoog water tussen hun wortels.',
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
