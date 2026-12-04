import type { IsleText, JobText } from '../../world/isles/types';
import type { ReefText } from '../../world/reef/types';
import * as Plastic from './nl-plastic';
import * as Clear from './nl-clear';
import * as Warm from './nl-warm';
import * as Coast from './nl-coast';
import * as Turtle from './nl-turtle';
import * as Jelly from './nl-jelly';
import * as Ending from './nl-ending';

// De Koraalzee, zoals hij wordt herbouwd (docs/koraalzee-plan.md): de intro, de klussen en de teksten van
// de lagune, het duiken, de netten en de weegschaal. Engels staat in en-koraal.ts, met dezelfde vorm.

export const intro: IsleText['intro'] = [
  'Welkom bij de Koraalzee, {name}!',
  'Onder water ligt een rif van koraal. Daar wonen heel veel vissen.',
  'Maar de zee is ziek. Er drijft plastic in, en oude netten.',
  'En het water is te warm. Daardoor wordt het koraal wit.',
  'Vuil en warmte: twee dingen. We pakken ze allebei aan!',
];

export const finish: IsleText['finish'] = {
  title: 'Alle eilanden zijn weer gezond!',
  body: 'Het rif leeft weer, en alle eilanden zijn gezond. Samen met iedereen heb jij de aarde geholpen, {name}. Dank je wel, klimaatkanjer!',
};

export const jobs: Record<string, JobText> = {
  snorkel: {
    title: 'Snorkel bij het rif',
    intro: ['Kai heeft duikspullen voor je. Ze hangen bij het rek.', 'Dan kun je zwemmen en duiken bij het rif!'],
    done: ['Je hebt het rif gezien en de dieren geteld!', 'Koraal lijkt op steen, maar het is een dier. Een heel huis vol vissen.', 'Wit koraal is ziek. Samen zorgen we dat het beter wordt.'],
    steps: ['Pak je duikspullen bij het rek', 'Duik bij de boeien van het snorkelpad ({n}/{of})', 'Tel de dieren bij de rand van het rif'],
    labels: ['Pak', 'Duik', 'Tel'],
  },
  netten: {
    title: 'Weg met de oude netten',
    intro: ['Oude visnetten drijven rond. Daar raken dieren in vast!', 'Haal de netschaar bij het rek van Kai.'],
    done: ['Alle dieren zijn vrij en de netten zijn uit zee!', 'Een verloren net vangt altijd door. Ook als niemand het meer gebruikt.'],
    steps: ['Haal de netschaar bij het rek', 'Knip de dieren los ({n}/{of})', 'Sleep de netten met de kano naar de haven ({n}/{of})'],
    labels: ['Pak', 'Knip', 'Weeg'],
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
    gear: 'Duikspullen',
    board: 'Instappen',
    out: 'Uitstappen',
    jumpIn: 'Spring erin',
    dive: 'Duik',
    scissors: 'Netschaar',
    cut: 'Knip los',
    hook: 'Haak vast',
    weigh: 'Wegen',
  },
  hints: {
    gearOn: 'Masker op, flippers aan! Loop maar de lagune in.',
    noShore: 'Hier kun je niet uitstappen. Peddel naar de kant.',
    trailLeft: 'Gevonden! Nog {n} boeien op het snorkelpad.',
    trailDone: 'Het snorkelpad is klaar! Duik nu bij de boei aan de rand van het rif.',
    firstCount: 'Lani bewaart je telling. Later tellen we nog een keer!',
    scissors: 'Je hebt de netschaar. Knip de dieren los!',
    needScissors: 'Je hebt de netschaar nodig. Die hangt bij het rek van Kai.',
    hooked: 'Het net hangt aan de kano. Peddel naar de haven!',
    harbourCloser: 'Peddel dichter naar de steiger van de haven.',
    netsLeft: 'Gewogen! Nog {n} netten in de lagune.',
    netsDone: 'Alle netten zijn uit het water!',
    animalsLeft: 'Vrij! Nog {n} dieren zitten vast.',
    animalsDone: 'Alle dieren zijn vrij!',
    deepNet: 'Onder deze boei zit een dier vast in een net. Duik naar beneden en knip het los!',
    toCanoe: 'Alle dieren zijn vrij! Stap nu in de kano en haal de netten uit de lagune.',
    netHeavy: 'Dit net is te zwaar om mee te zwemmen. Stap in de kano en sleep het naar de haven.',
  },
  dive: {
    up: 'Naar boven',
    air: 'Lucht',
    airOut: 'Je lucht is bijna op! Ga naar boven.',
    find: 'Hier verstopt zich een dier. Zwem rond en zoek het!',
    count: 'Tel alle dieren. Tik op elk dier één keer.',
    nets: 'Hier zit een dier vast in een net. Zwem erheen en tik erop.',
    look: 'Kijk maar rond bij het rif.',
    closer: 'Zwem eerst wat dichterbij.',
    noScissors: 'Je hebt de netschaar niet bij je. Die hangt bij het rek van Kai.',
    next: 'Gevonden! Ga naar boven en zwem naar de volgende boei.',
    onward: 'Verder',
    slate: 'De lei van Lani',
    counted: 'Klaar! Je telde {n} dieren. Ga maar naar boven.',
    freed: 'Vrij! Zwem maar weer naar boven.',
    how: 'Houd je vinger waar je heen wilt zwemmen.',
  },
  cut: {
    title: 'Knip het net los',
    back: 'Terug',
    how: 'Sleep de schaar naar het net en laat los om te knippen. Hij kan maar {k} keer knippen!',
    left: 'Touwtjes over: {n}. Knippen over: {k}.',
    blunt: 'Oei, de schaar is bot! Tip: waar twee touwtjes elkaar kruisen, knip je ze allebei tegelijk.',
    again: 'Nog een keer',
    free: 'Vrij!',
    why: 'Dit net was verloren. Het bleef dieren vangen, ook zonder visser.',
    done: 'Klaar',
  },
  scale: {
    title: 'De weegschaal in de haven',
    back: 'Klaar',
    read: 'Hoeveel kilo weegt dit net? Kijk waar de rode wijzer staat.',
    wrong: 'Kijk nog eens goed. Elk streepje is één kilo.',
    right: 'Ja! {n} kilo.',
    sum: 'Hoeveel wogen de drie netten samen? {a} + {b} + {c}',
    sumWrong: 'Nog niet. Tel {a} + {b} + {c} rustig op.',
    sumRight: 'Goed! {n} kilo net, uit één lagune.',
    more: 'Haal het volgende net.',
    done: 'Al dat net vangt nu niets meer.',
    kg: 'kilo',
  },
  creatures: {
    clownvis: { name: 'Clownvis', fact: 'Een clownvis woont in een anemoon. De anemoon prikt, maar niet bij de clownvis!' },
    papegaaivis: { name: 'Papegaaivis', fact: 'Een papegaaivis knabbelt algen van het koraal. Wat hij uitpoept, wordt wit zand!' },
    zeepaardje: { name: 'Zeepaardje', fact: 'Bij zeepaardjes draagt de vader de eitjes, in een buidel op zijn buik.' },
    rog: { name: 'Adelaarsrog', fact: 'Een rog zwemt alsof hij vliegt. Hij zoekt schelpjes in het zand.' },
    octopus: { name: 'Octopus', fact: 'Een octopus heeft acht armen en kan van kleur veranderen. Zo verstopt hij zich.' },
  },
  plastic: Plastic.text,
  clear: Clear.text,
  warm: Warm.text,
  coast: Coast.text,
  turtle: Turtle.text,
  jelly: Jelly.text,
  ending: Ending.text,
};
