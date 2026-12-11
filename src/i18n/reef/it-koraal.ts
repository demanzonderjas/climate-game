import type { IsleText, JobText } from '../../world/isles/types';
import type { ReefText } from '../../world/reef/types';
import * as Plastic from './it-plastic';
import * as Clear from './it-clear';
import * as Warm from './it-warm';
import * as Coast from './it-coast';
import * as Turtle from './it-turtle';
import * as Jelly from './it-jelly';
import * as Ending from './it-ending';

// The Coral Sea as it is being rebuilt (docs/koraalzee-plan.md). Dutch is the source: nl-koraal.ts.

export const intro: IsleText['intro'] = [
  'Benvenuto nel Mare dei Coralli, {name}!',
  'Sotto l’acqua c’è una barriera corallina. Ci vivono tantissimi pesci.',
  'Ma il mare sta male. Ci galleggia la plastica, e vecchie reti.',
  'E l’acqua è troppo calda. Così il corallo diventa bianco.',
  'Sporco e caldo: due cose. Le risolveremo tutte e due!',
];

export const finish: IsleText['finish'] = {
  title: 'Ogni isola è di nuovo sana!',
  body: 'La barriera è di nuovo viva e ogni isola è sana. Insieme a tutti, hai aiutato la Terra, {name}. Grazie, eroe del clima!',
};

export const jobs: Record<string, JobText> = {
  snorkel: {
    title: 'Snorkeling sulla barriera',
    intro: ['Kai ha l’attrezzatura da sub per te. È appesa al [[duikrek]] supporto.', 'Così puoi nuotare e tuffarti sulla barriera!'],
    done: ['Hai contato gli animali della barriera!', 'Il corallo è un animale. Il corallo bianco sta male.'],
    steps: ['Prendi l’attrezzatura da sub dal [[duikrek]] supporto', 'Tuffati alle [[duikboei]] boe del percorso snorkeling ({n}/{of})', 'Conta gli animali al bordo della barriera'],
    labels: ['Prendi', 'Tuffati', 'Conta'],
  },
  netten: {
    title: 'Via le vecchie reti',
    intro: ['Vecchie reti da pesca vanno alla deriva. Gli animali ci restano intrappolati!', 'Prendi le [[netschaar]] forbici per reti dal supporto di Kai.'],
    done: ['Tutti gli animali sono liberi e le reti sono fuori dal mare!', 'Una rete perduta continua a catturare.'],
    steps: ['Prendi le [[netschaar]] forbici per reti dal supporto', 'Libera gli animali tagliando ({n}/{of})', 'Rimorchia le reti al porto con la [[kano]] canoa ({n}/{of})'],
    labels: ['Prendi', 'Taglia', 'Pesa'],
  },
  ...Plastic.jobs,
  ...Clear.jobs,
  ...Warm.jobs,
  ...Coast.jobs,
  ...Turtle.jobs,
  ...Jelly.jobs,
  ...Ending.jobs,
};

export const reef: ReefText = {
  labels: {
    gear: 'Attrezzatura da sub',
    board: 'Sali',
    out: 'Scendi',
    jumpIn: 'Salta dentro',
    dive: 'Tuffati',
    scissors: 'Forbici per reti',
    cut: 'Libera',
    hook: 'Aggancia',
    weigh: 'Pesa',
  },
  hints: {
    gearOn: 'Maschera messa! Entra nella laguna.',
    noShore: 'Pagaia verso la riva per scendere.',
    trailLeft: 'Trovata! Ancora {n} boe.',
    trailDone: 'Fatto! Ora tuffati alla [[duikboei]] boa al bordo della barriera.',
    firstCount: 'Lani tiene il tuo conteggio.',
    scissors: 'Libera gli animali tagliando!',
    needScissors: 'Prendi le [[netschaar]] forbici per reti dal supporto di Kai.',
    hooked: 'Pagaia verso il porto!',
    harbourCloser: 'Pagaia più vicino al molo.',
    netsLeft: 'Pesata! Ancora {n} reti.',
    netsDone: 'Tutte le reti sono fuori dall’acqua!',
    animalsLeft: 'Libero! Ne mancano {n}.',
    animalsDone: 'Tutti gli animali sono liberi!',
    deepNet: 'Qui c’è un animale intrappolato. Tuffati e liberalo!',
    toCanoe: 'Prendi le reti con la [[kano]] canoa.',
    netHeavy: 'Troppo pesante! Rimorchiala con la [[kano]] canoa.',
  },
  dive: {
    up: 'Risali',
    air: 'Aria',
    airOut: 'L’aria sta per finire! Risali.',
    find: 'Qui si nasconde un animale. Nuota intorno e trovalo!',
    count: 'Conta tutti gli animali. Tocca ogni animale una volta.',
    nets: 'Qui un animale è intrappolato in una rete. Nuota da lui e toccalo.',
    look: 'Dai un’occhiata alla barriera.',
    closer: 'Prima nuota un po’ più vicino.',
    noScissors: 'Non hai con te le forbici per reti. Sono appese al supporto di Kai.',
    next: 'Trovato! Risali e nuota fino alla boa successiva.',
    onward: 'Avanti',
    slate: 'La lavagnetta di Lani',
    counted: 'Fatto! Hai contato {n} animali. Su si va.',
    freed: 'Libero! Risali a nuoto.',
    how: 'Tieni il dito dove vuoi nuotare.',
  },
  cut: {
    title: 'Taglia la rete',
    back: 'Indietro',
    how: 'Trascina le forbici sulla rete e lascia per tagliare. Possono tagliare solo {k} volte!',
    left: 'Fili rimasti: {n}. Tagli rimasti: {k}.',
    blunt: 'Oh no, le forbici non tagliano più! Consiglio: dove due fili si incrociano, tagli tutti e due insieme.',
    again: 'Riprova',
    free: 'Libero!',
    why: 'Questa rete era stata persa. Continuava a catturare animali, anche senza pescatore.',
    done: 'Fatto',
  },
  scale: {
    title: 'La bilancia del porto',
    back: 'Fatto',
    read: 'Quanti chili pesa questa rete? Guarda dove si ferma la lancetta rossa.',
    wrong: 'Guarda di nuovo con attenzione. Ogni tacca è un chilo.',
    right: 'Sì! {n} chili.',
    sum: 'Quanto pesavano le tre reti insieme? {a} + {b} + {c}',
    sumWrong: 'Non ancora. Somma {a} + {b} + {c} con calma.',
    sumRight: 'Bravo! {n} chili di rete, da una sola laguna.',
    more: 'Prendi la rete successiva.',
    done: 'Tutta quella rete non cattura più niente.',
    kg: 'chili',
  },
  creatures: {
    clownvis: { name: 'Pesce pagliaccio', fact: 'Il pesce pagliaccio vive in un’anemone. L’anemone punge, ma non il pesce pagliaccio!' },
    papegaaivis: { name: 'Pesce pappagallo', fact: 'Il pesce pappagallo mangiucchia le alghe dal corallo. Quello che fa la cacca diventa sabbia bianca!' },
    zeepaardje: { name: 'Cavalluccio marino', fact: 'Nei cavallucci marini è il papà a portare le uova, in una tasca sulla pancia.' },
    rog: { name: 'Razza aquila', fact: 'La razza nuota come se volasse. Cerca conchiglie nella sabbia.' },
    octopus: { name: 'Polpo', fact: 'Il polpo ha otto braccia e può cambiare colore. Così si nasconde.' },
  },
  plastic: Plastic.text,
  clear: Clear.text,
  warm: Warm.text,
  coast: Coast.text,
  turtle: Turtle.text,
  jelly: Jelly.text,
  ending: Ending.text,
};
