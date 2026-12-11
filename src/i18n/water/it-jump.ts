import type { JumpText } from '../../world/water/jumpText';

// Italian: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and en-jump.ts in step.

const text: JumpText = {
  job: {
    title: 'Salto con l’asta',
    intro: ['Prendi una lunga asta [[jump-paal]] dalla rastrelliera vicino al fosso.', 'Salta il fossetto, e poi salta il fosso!'],
    done: [
      'Sei passato all’asciutto! Così i contadini raggiungevano le loro mucche.',
      'L’isola sa gestire l’acqua? Allora i fossi diventano più stretti.',
    ],
    steps: ['Salta il fossetto', 'Salta il fosso. Ora ti arrampichi da solo!'],
    labels: ['Salta il fosso'],
  },
  labels: { go: 'Salta il fosso' },
  hints: {},
  game: {
    title: 'Salto con l’asta',
    back: 'Indietro',
    story: [
      'In Frisia la gente salta sopra i fossi. Con una lunga asta!',
      'Tanto tempo fa i contadini lo facevano per raggiungere le mucche. Il ponte era spesso lontano.',
      'Ora è uno sport. Si chiama fierljeppen. In frisone vuol dire: salto lontano.',
    ],
    toCourses: 'Voglio saltare!',
    courses: ['Il fossetto', 'Il fosso', 'Due fossi', 'Tre fossi', 'Il canale largo'],
    row: { one: '1 fosso', many: '{n} fossi di fila' },
    locked: 'Prima salta il fosso che viene prima di questo.',
    isle: {
      sick: 'I fossi sono larghi. Le rive sono scivolose!',
      mid: 'I fossi diventano più stretti.',
      well: 'Fossi stretti. Perfetti per saltare!',
    },
    how: {
      run: 'Tocca Corri veloce. Asta sulla tavola.',
      climb: 'Arrampicati in alto.',
      auto: 'Ti arrampichi da solo.',
      let: 'Lascia andare sul verde.',
    },
    keys: 'Freccia su: corri e arrampicati. Spazio: asta e lascia andare.',
    start: 'Via',
    buttons: { run: 'Corri!', plant: 'Asta!', wait: 'Aspetta...', let: 'Lascia!', climb: 'Su!', again: 'Ancora!', next: 'Avanti!' },
    ditch: 'Fosso {n} di {of}',
    best: 'Record: {m} metri',
    decimal: ',',
    flag: '{m} m',
    pops: {
      early: 'Troppo presto! La tua asta è bloccata.',
      plant: ['Asta piantata!', 'Piantata bene!', 'Proprio sul bordo!'],
      top: 'Fino in cima!',
      over: 'Ora puoi lasciare!',
      wait: 'Non ancora. Prima oltre la cima.',
      land: '{m} metri!',
      flop: 'Plof! {m} metri.',
      record: 'Nuovo record!',
      splash: ['Splash!', 'Bagnato fradicio!', 'Splash! Che freddo!'],
      now: 'Ora!',
    },
    why: {
      plant: 'Asta troppo presto. Si è piantata nell’erba. Aspetta di essere sulla tavola.',
      edge: 'Sei finito nel fosso. Premi Asta quando sei sulla tavola.',
      early: 'Hai lasciato troppo presto. Aspetta che la croce sia verde.',
      low: 'Non eri abbastanza in alto. Arrampicati di più, così vai più lontano.',
      slip: 'Che scivolo! Sei scivolato sul fango. Saltalo.',
    },
    help: 'Guarda il pulsante. Diventa verde quando è il momento giusto.',
    result: {
      win: 'Sei dall’altra parte!',
      dry: 'Dall’altra parte e all’asciutto! Lo zoccolo d’oro è tuo.',
      wet: { one: 'Bagnato 1 volta. Fa parte del gioco!', many: 'Bagnato {n} volte. Fa parte del gioco!' },
      line: 'Fosso {n}: {m} metri',
      record: 'Nuovo record!',
      tip: 'Aiuta l’isola con l’acqua. Così i fossi diventano più stretti e le rive più solide.',
      all: 'Hai saltato tutti i fossi di Waterland!',
      again: 'Ancora una volta',
      next: 'Avanti',
      done: 'Fatto',
    },
  },
};

export default text;
