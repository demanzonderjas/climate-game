import type { JobText } from '../../world/isles/types';
import type { ClearText } from '../../world/reef/clear';

// The texts of job water (Italian; Dutch is the source: nl-clear.ts).

export const jobs: Record<string, JobText> = {
  water: {
    title: 'Acqua pulita per la barriera',
    intro: ['L’acqua sporca del villaggio fa diventare verde la laguna.', 'Prima fai una prova nel laboratorio di Lani.'],
    done: ['Il tuo filtro pulisce l’acqua. La laguna diventa limpida!', 'L’acqua pulita rende forte la barriera.'],
    steps: ['Fai la prova del filtro nel laboratorio di Lani', 'Scava una buca vicino al ruscello', 'Metti [[emmer-grind]] ghiaia e [[emmer-zand]] sabbia ({n}/{of})', 'Pianta le [[riet]] canne ({n}/{of})', 'Fai passare il [[pijpstuk]] tubo nel filtro'],
    labels: ['Prova', 'Scava', 'Riempi', 'Pianta', 'Tubo'],
  },
};

export const text: ClearText = {
  labels: {
    test: 'Prova del filtro',
    spade: 'Pala',
    dig: 'Scava',
    gravel: 'Ghiaia',
    sand: 'Sabbia',
    pour: 'Versa',
    reed: 'Canna',
    plant: 'Pianta',
    pipe: 'Tubo',
    fit: 'Monta',
  },
  hints: {
    spade: 'Scava una buca nel campo!',
    needSpade: 'Ti serve la [[graafschep]] pala.',
    digMore: 'Bene! Scava ancora qualche volta.',
    dug: 'La buca è pronta!',
    gravelFirst: 'Prima la [[emmer-grind]] ghiaia, poi la [[emmer-zand]] sabbia.',
    gravelIn: 'La ghiaia ferma lo sporco grosso. Ora la [[emmer-zand]] sabbia!',
    sandFirst: 'Prendi prima il secchio di [[emmer-zand]] sabbia.',
    sandIn: 'La sabbia ferma lo sporco fine. Ora le [[riet]] canne!',
    reedFirst: 'Prima metti nella buca la [[emmer-grind]] ghiaia e la [[emmer-zand]] sabbia.',
    planted: 'La canna è piantata! Ne mancano {n}.',
    allPlanted: 'Il filtro è pronto! Fai passare il [[pijpstuk]] tubo nel filtro.',
    pipeFirst: 'Prendi prima il [[pijpstuk]] tubo vicino al campo.',
    pipeOn: 'Porta il tubo allo scarico [[regenput]] vicino al ruscello.',
    clearing: 'L’acqua passa nel filtro. Guarda, la laguna diventa limpida!',
    clearNow: 'La laguna è limpida! Le alghe sono sparite.',
    toField: 'Ora costruisci un filtro nel campo vicino al ruscello.',
    testFirst: 'Prima fai la prova del filtro con Lani.',
    putDown: 'Posa la [[graafschep]] pala per prendere la ghiaia.',
  },
  test: {
    title: 'La prova del filtro',
    back: 'Fatto',
    guess: 'Quattro imbuti: ghiaia, sabbia, canne e niente. Quale rende l’acqua più pulita? Tocca la tua idea!',
    guessed: 'Pensi: {what}. Facciamo la prova!',
    pour: 'Trascina la brocca di acqua sporca su un imbuto.',
    pouring: 'Bravo! Versa anche negli altri imbuti.',
    pick: 'Quale vasetto è il più limpido? Toccalo.',
    order: 'Tocca i vasetti, dal più limpido al più sporco.',
    orderNext: 'Bene! E quale viene dopo?',
    right: 'Sì! La sabbia rende l’acqua più limpida.',
    wrong: 'Guarda di nuovo con attenzione. Quale acqua è la più limpida?',
    guessRight: 'Avevi indovinato!',
    guessWrong: 'Pensavi {what}. Per fortuna abbiamo fatto la prova!',
    why: 'La ghiaia ferma i pezzi grossi. La sabbia ferma anche lo sporco fine. E le canne con le radici mangiano lo sporco che non si vede. Quello sporco è cibo per le alghe. Insieme funzionano meglio!',
    build: 'Costruisci il filtro',
    names: { gravel: 'la ghiaia', sand: 'la sabbia', reed: 'le canne', none: 'niente' },
  },
};
