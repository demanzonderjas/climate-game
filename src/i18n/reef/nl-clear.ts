import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';

// De teksten van job water (Dutch is the source; English in en-clear.ts).

export const jobs: Record<string, JobText> = {
  water: {
    title: 'Schoon water voor het rif',
    intro: ['Vies water uit het dorp maakt de lagune groen.', 'Doe eerst een proef in het lab van Lani.'],
    done: ['Je filter maakt het water schoon. De lagune wordt helder!', 'Schoon water houdt het rif sterk.'],
    steps: ['Doe de filterproef in het lab van Lani', 'Graaf een kuil bij de beek', 'Doe er [[emmer-grind]] grind en [[emmer-zand]] zand in ({n}/{of})', 'Plant het [[riet]] riet ({n}/{of})', 'Leg de [[pijpstuk]] pijp door het filter'],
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
    spade: 'Graaf een kuil in het veld!',
    needSpade: 'Daar heb je de [[graafschep]] schep voor nodig.',
    digMore: 'Goed zo! Nog een paar keer graven.',
    dug: 'De kuil is klaar!',
    gravelFirst: 'Eerst het [[emmer-grind]] grind, dan het [[emmer-zand]] zand.',
    gravelIn: 'Grind houdt grof vuil tegen. Nu het [[emmer-zand]] zand!',
    sandFirst: 'Haal eerst de [[emmer-zand]] emmer met zand.',
    sandIn: 'Zand houdt fijn vuil tegen. Nu het [[riet]] riet!',
    reedFirst: 'Doe eerst [[emmer-grind]] grind en [[emmer-zand]] zand in de kuil.',
    planted: 'Het riet staat! Nog {n}.',
    allPlanted: 'Het filter is klaar! Leg de [[pijpstuk]] pijp erdoor.',
    pipeFirst: 'Pak eerst de [[pijpstuk]] pijp bij het veld.',
    pipeOn: 'Breng de pijp naar de [[regenput]] afvoer bij de beek.',
    clearing: 'Het water gaat door het filter. Kijk, de lagune wordt helder!',
    clearNow: 'De lagune is helder! De algen zijn weg.',
    toField: 'Bouw nu een filter in het veld bij de beek.',
    testFirst: 'Doe eerst de filterproef bij Lani.',
    putDown: 'Leg de [[graafschep]] schep neer voor het grind.',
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
