import type { JobText } from '../../world/isles/types';
import type { CoastText } from '../../world/reef/coast';

// The texts of job kust (Italian; Dutch is the source: nl-coast.ts).

export const jobs: Record<string, JobText> = {
  kust: {
    title: 'Mangrovie e praterie di alghe marine',
    intro: [
      'La costa è spoglia: non ci sono più né mangrovie né alghe marine.',
      'Prendi dalla cassa le giovani [[mangrove-bak]] mangrovie. Piantale con la bassa marea.',
    ],
    done: ['La costa è di nuovo verde, sopra e sotto l’acqua!', 'Frenano le onde e tengono il carbonio nel fango.'],
    steps: ['Pianta le [[mangrove-bak]] mangrovie lungo il ruscello ({n}/{of})', 'Pianta le alghe marine nella laguna', 'Trova i pesciolini tra le radici', 'Scava un po’ di fango'],
    labels: ['Pianta', 'Tuffati', 'Guarda', 'Scava'],
  },
};

export const text: CoastText = {
  labels: {
    tray: 'Giovani mangrovie',
    plant: 'Pianta',
    bank: 'Riva spoglia',
    dive: 'Tuffati tra le alghe marine',
    roots: 'Guarda tra le radici',
    spade: 'Pala',
    dig: 'Scava',
  },
  hints: {
    tray: 'Piantale lungo il ruscello con la bassa marea.',
    needTray: 'Prendi dalla cassa un [[mangrove-bak]] vassoio di mangrovie.',
    waitLow: 'L’acqua è alta. Aspetta la bassa marea.',
    waitHigh: 'Aspetta che l’acqua torni.',
    growing: 'Le mangrovie stanno ancora crescendo. Torna a guardare presto!',
    planted: 'Ben piantata! Ne mancano {n}.',
    banksDone: 'Il ruscello è verde! Ora le alghe marine.',
    meadowDone: 'Le alghe marine sono tornate, e anche il cavalluccio marino!',
    fishDone: 'Le radici sono un asilo per i pesci!',
    spade: 'Scava nel fango con la bassa marea.',
    mudDone: 'Il fango tiene il carbonio per moltissimo tempo!',
    toMeadow: 'Nuota fino alla [[duikboei]] boa vicino alle alghe marine e tuffati.',
    toRoots: 'Guarda tra le radici con l’alta marea.',
  },
  plant: {
    title: 'Piantare le mangrovie',
    back: 'Fatto',
    how: 'Trascina le giovani mangrovie sulle rive. Su tutti e due i lati!',
    dry: 'Troppo asciutto! Il mare non arriva mai fin qui. Le radici hanno bisogno di acqua salata.',
    deep: 'Troppo profondo! Nell’acqua la piantina viene portata via.',
    full: 'Da questo lato ce ne sono abbastanza. Pianta le altre dall’altra parte.',
    close: 'Troppo vicino a un’altra piantina. Lasciale un po’ di spazio.',
    good: 'Bene, nel fango bagnato! Ne mancano {n}.',
    tide: 'Sono tutte piantate! Guarda, l’acqua sta tornando.',
    why: 'Con l’alta marea le mangrovie stanno nel mare. Le loro radici si aggrappano al fango e frenano le onde.',
  },
  meadow: {
    say: 'Qui c’era un prato di alghe marine. Trascina le piantine sui punti nella sabbia.',
    where: 'Metti la piantina su un punto nella sabbia.',
    good: 'Piantata! Le alghe marine tengono ferma la sabbia.',
    done: 'Le alghe marine sono tornate! Guarda, arriva il cavalluccio marino. Si aggrappa all’erba.',
  },
  roots: {
    title: 'Tra le radici',
    back: 'Fatto',
    how: 'I pesciolini si nascondono tra le radici. Tocca ogni pesce che vedi!',
    found: 'Trovato! {n} su {of}.',
    shark: 'Un piccolo squalo! Anche gli squali crescono tra le radici.',
    done: 'Hai trovato tutti i pesci! I pesci grandi non entrano tra le radici. Così i piccoli sono al sicuro, finché non sono abbastanza grandi per la barriera.',
  },
  mud: {
    title: 'Fango antico',
    back: 'Fatto',
    how: 'Nel fango ci sono foglie vecchie. Quanti anni ha ogni strato? Trascina il tempo sullo strato giusto.',
    wrong: 'Guarda di nuovo: più in basso, più vecchio.',
    right: 'Bravo!',
    ages: ['Di quest’anno', 'Di quando il nonno era piccolo', 'Vecchie di centinaia di anni', 'Vecchie di migliaia di anni'],
    agesYoung: ['Nuovo', 'Vecchio', 'Vecchissimo'],
    done: 'Sulla terra una foglia marcisce in un anno. Ma il fango bagnato conserva le foglie vecchie, e il carbonio che contengono, per moltissimo tempo.',
  },
};
