import type { JumpText } from '../../world/water/jumpText';

// German: the pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Short sentences: a child of six should be able to read them. Keep nl-jump.ts and de-jump.ts in step.

const text: JumpText = {
  job: {
    title: 'Polsprung',
    intro: ['Nimm eine lange Stange vom [[jump-paal]] Ständer am Graben.', 'Spring über den kleinen Graben und dann über den großen!'],
    done: [
      'Trocken drüber! So kamen die Bauern früher zu ihren Kühen.',
      'Kommt die Insel mit dem Wasser zurecht? Dann werden die Gräben schmaler.',
    ],
    steps: ['Spring über den kleinen Graben', 'Spring über den Graben. Jetzt kletterst du selbst!'],
    labels: ['Über den Graben springen'],
  },
  labels: { go: 'Über den Graben springen' },
  hints: {},
  game: {
    title: 'Polsprung',
    back: 'Zurück',
    story: [
      'In Friesland springen die Leute über Gräben. Mit einer langen Stange!',
      'Früher haben die Bauern das gemacht, um zu ihren Kühen zu kommen. Eine Brücke war oft weit weg.',
      'Heute ist es ein Sport. Er heißt Fierljeppen. Das ist Friesisch für: Weitspringen.',
    ],
    toCourses: 'Ich will springen!',
    courses: ['Der kleine Graben', 'Der Graben', 'Zwei Gräben', 'Drei Gräben', 'Der breite Kanal'],
    row: { one: '1 Graben', many: '{n} Gräben hintereinander' },
    locked: 'Spring erst über den Graben davor.',
    isle: {
      sick: 'Die Gräben sind breit. Die Ufer sind rutschig!',
      mid: 'Die Gräben werden schmaler.',
      well: 'Schmale Gräben. Super zum Springen!',
    },
    how: {
      run: 'Tippe auf Renn schnell. Stange aufs Brett.',
      climb: 'Klettere hoch.',
      auto: 'Das Klettern geht von selbst.',
      let: 'Bei Grün loslassen.',
    },
    keys: 'Pfeil nach oben: rennen und klettern. Leertaste: Stange und loslassen.',
    start: 'Start',
    buttons: { run: 'Renn!', plant: 'Stange!', wait: 'Warte ...', let: 'Loslassen!', climb: 'Klettern!', again: 'Nochmal!', next: 'Weiter!' },
    ditch: 'Graben {n} von {of}',
    best: 'Rekord: {m} Meter',
    decimal: ',',
    flag: '{m} m',
    pops: {
      early: 'Zu früh! Deine Stange steckt fest.',
      plant: ['Stange drin!', 'Schön gesetzt!', 'Genau am Rand!'],
      top: 'Ganz oben!',
      over: 'Jetzt darfst du loslassen!',
      wait: 'Noch nicht. Erst über die Spitze.',
      land: '{m} Meter!',
      flop: 'Plumps! {m} Meter.',
      record: 'Neuer Rekord!',
      splash: ['Platsch!', 'Klitschnass!', 'Platsch! Kalt!'],
      now: 'Jetzt!',
    },
    why: {
      plant: 'Stange zu früh. Sie ist im Gras steckengeblieben. Warte, bis du auf dem Brett bist.',
      edge: 'Du bist in den Graben gerannt. Drück auf Stange, wenn du auf dem Brett bist.',
      early: 'Du hast zu früh losgelassen. Warte, bis das Kreuz grün ist.',
      low: 'Du warst nicht hoch genug. Klettere höher, dann kommst du weiter.',
      slip: 'Rutschig! Du bist auf dem Schlamm abgerutscht. Spring daran vorbei.',
    },
    help: 'Achte auf den Knopf. Er wird grün, wenn der Moment richtig ist.',
    result: {
      win: 'Du bist drüben!',
      dry: 'Trocken drüber! Der goldene Holzschuh gehört dir.',
      wet: { one: '1 Mal nass. Das gehört dazu!', many: '{n} Mal nass. Das gehört dazu!' },
      line: 'Graben {n}: {m} Meter',
      record: 'Neuer Rekord!',
      tip: 'Hilf der Insel mit dem Wasser. Dann werden die Gräben schmaler und die Ufer fest.',
      all: 'Du bist über jeden Graben in Wasserland gesprungen!',
      again: 'Nochmal',
      next: 'Weiter',
      done: 'Fertig',
    },
  },
};

export default text;
