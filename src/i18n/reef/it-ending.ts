import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';

// The texts of job telling (Italian; Dutch is the source: nl-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: {
    title: 'Il grande conteggio',
    intro: ['Ti ricordi quanti animali hai contato al bordo della barriera?', 'Tuffati là ancora una volta e conta di nuovo!'],
    done: ['Hai contato due volte. La barriera è migliorata grazie a tutti insieme!', 'Grazie, eroe del clima!'],
    steps: ['Tuffati al bordo della barriera e conta di nuovo', 'Fai le barre sulla lavagna di Lani', 'Dai a ogni isola una fetta di [[taartpunt]] torta ({n}/{of})', 'Fai festa con Bo'],
    labels: ['Conta', 'Lavagna', 'Torta', 'Festa'],
  },
};

export const text: EndingText = {
  labels: { board: 'Lavagna dei conteggi', slice: 'Fetta di torta', greet: 'Torta per {who}', party: 'Discoteca!', discoOff: 'Discoteca spenta', discoOn: 'Discoteca accesa' },
  hints: {
    counted: 'Contato! Porta la [[duiklei]] lavagnetta a Lani.',
    boardDone: 'Che differenza! Guarda, arriva una barca.',
    boat: 'Arrivano persone da tutte le isole. C’è la torta!',
    toBo: 'Tocca Bo per la festa!',
    toCake: 'Prendi una fetta di [[taartpunt]] torta e portala a un’isola.',
    giveSlice: 'Dalla a un’isola senza torta.',
    toLab: 'Vai da Lani nel laboratorio della barriera.',
    toBeach: 'Stanno arrivando gli ospiti! Vai al molo.',
  },
  hello: {
    kanjer: 'Che buona, la torta! Veniamo dall’Isola degli Eroi!',
    stad: 'Grazie! Veniamo dall’Isola della Città!',
    boer: 'Che bontà! Veniamo dall’Isola della Fattoria!',
    ijs: 'Che buona! Veniamo dall’Isola del Ghiaccio!',
    water: 'Grazie! Veniamo da Terra d’Acqua!',
  },
  told: {
    kanjer: 'Sam: Abbiamo piantato alberi e la centrale a carbone si è spenta. Meno CO2, quindi meno caldo per il mare.',
    stad: 'Mo: Sull’Isola della Città andiamo in bici e il sole ci dà l’energia. Così la terra e il mare restano meno caldi.',
    boer: 'Bruno: Mangiamo le nostre verdure e meno carne. E nel mare non finisce più veleno.',
    ijs: 'Nora: Misuriamo il ghiaccio. Meno caldo: così si scioglie meno e il mare sale meno.',
    water: 'Giada: Raccogliamo la pioggia e teniamo pulita l’acqua. L’acqua pulita fa bene al mare.',
  },
  board: {
    title: 'La lavagna dei conteggi di Lani',
    back: 'Fatto',
    first: 'Prima',
    now: 'Ora',
    how: 'Guarda la lavagnetta. Per ogni animale trascina un blocco sulla barra “Ora”.',
    tooMany: 'Non ne hai contati così tanti. Guarda di nuovo la lavagnetta.',
    built: '{n} {a}. Proprio come sulla lavagnetta!',
    allBuilt: 'Tutte le barre sono sulla lavagna!',
    most: 'Quale animale è tornato di più? Toccalo.',
    mostWrong: 'Guarda la differenza tra le due barre.',
    mostRight: 'Sì! Sono tornati di più: {a}.',
    newKinds: 'Quali animali non c’erano la prima volta? Toccali tutti.',
    newWrong: 'Quell’animale c’era già la prima volta.',
    newRight: 'Bravo! Quegli animali sono tornati, perché la barriera sta meglio.',
    sum: 'La prima volta hai contato {a} animali. Ora {b}. Quanti in più sono?',
    sumWrong: 'Conta da {a} fino a {b}.',
    sumRight: 'Sì, {n} animali in più!',
    why: 'Contare mostra che cosa è cambiato. Ed è cambiato grazie a tutto insieme: meno sporco qui, e meno caldo grazie a tutte le isole.',
    done: 'Fatto',
  },
  names: {
    'vis-zij': 'pesci della barriera',
    clownvis: 'pesci pagliaccio',
    papegaaivis: 'pesci pappagallo',
    'schildpad-zij': 'tartarughe',
    zeepaardje: 'cavallucci marini',
    rog: 'razze',
    octopus: 'polpi',
  },
};
