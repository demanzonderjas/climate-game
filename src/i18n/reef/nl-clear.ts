import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';

// De teksten van job water (Dutch is the source; English in en-clear.ts).

export const jobs: Record<string, JobText> = {
  water: {
    title: 'Schoon water voor het rif',
    intro: [
      'Kijk, de lagune is groen. Dat komt door de pijp in het dorp.',
      'Vies water uit de gootsteen en de wc stroomt zo de beek in, en dan de zee in.',
      'Doe eerst een proef in het lab van Lani. Wat maakt vies water schoon?',
    ],
    done: [
      'Het water gaat nu eerst door je filter van zand en riet. Daarna pas de zee in.',
      'De lagune wordt helder. De algen op het koraal verdwijnen.',
      'Schoon water helpt het rif om sterk te blijven. Maar het grootste gevaar is warm water. Daar gaan we nog mee aan de slag.',
    ],
    steps: ['Doe de filterproef in het lab van Lani', 'Graaf een kuil bij de beek', 'Doe er grind en zand in ({n}/{of})', 'Plant het riet ({n}/{of})', 'Leg de pijp door het filter'],
    labels: ['Proef', 'Graaf', 'Vul', 'Plant', 'Pijp'],
  },
};

export const text: ClearText = {
  labels: {
    test: 'Filterproef',
    spade: 'Schep',
    dig: 'Graaf',
    gravel: 'Grind',
    sand: 'Zand',
    pour: 'Storten',
    reed: 'Riet',
    plant: 'Plant',
    pipe: 'Pijp',
    fit: 'Vastzetten',
  },
  hints: {
    spade: 'Je hebt de schep. Graaf een kuil in het veld!',
    needSpade: 'Daar heb je de schep voor nodig.',
    digMore: 'Goed zo! Nog een paar keer graven.',
    dug: 'De kuil is klaar!',
    gravelFirst: 'Eerst het grind, dan het zand.',
    gravelIn: 'Grind onderin. Dat houdt de grote stukken vuil tegen. Nu het zand!',
    sandFirst: 'Haal eerst de emmer met zand.',
    sandIn: 'Zand erop. Dat houdt het fijne vuil tegen. Nu het riet!',
    reedFirst: 'Eerst moet de kuil vol grind en zand.',
    planted: 'Het riet staat erin! Nog {n} plantjes.',
    allPlanted: 'Het filter is klaar! Leg nu de pijp erdoor.',
    pipeFirst: 'Pak eerst de pijp. Die ligt bij het veld.',
    pipeOn: 'Breng de pijp naar de afvoer bij de beek.',
    clearing: 'Het vieze water gaat nu door het filter. Kijk maar hoe de lagune helder wordt!',
    clearNow: 'De lagune is weer helder! Geen algen meer op het koraal.',
    toField: 'Bouw nu een echt filter! Het veld is bij de beek, in het dorp.',
    testFirst: 'Doe eerst de filterproef bij Lani.',
    putDown: 'Leg de schep neer. Dan heb je je handen vrij voor het grind.',
  },
  test: {
    title: 'De filterproef',
    back: 'Klaar',
    guess: 'Vier trechters: grind, zand, riet en niets. Welke maakt het water het schoonst? Tik op je gok!',
    guessed: 'Jij denkt: {what}. We gaan het testen!',
    pour: 'Sleep de kan met vies water naar een trechter.',
    pouring: 'Goed zo! Giet ook in de andere trechters.',
    pick: 'Welke pot is het helderst? Tik erop.',
    order: 'Tik de potten aan, van helder naar vies.',
    orderNext: 'Goed! En welke is de volgende?',
    right: 'Ja! Zand maakt het water het helderst.',
    wrong: 'Kijk nog eens goed. Welk water is het helderst?',
    guessRight: 'Je gok was goed!',
    guessWrong: 'Jij dacht {what}. Goed dat we het hebben getest!',
    why: 'Grind houdt grote stukken tegen. Zand ook het fijne vuil. En riet eet met zijn wortels vuil op dat je niet ziet. Dat is voer voor algen. Samen werken ze het best!',
    build: 'Bouw het filter',
    names: { gravel: 'grind', sand: 'zand', reed: 'riet', none: 'niets' },
  },
};
