import type { RainText } from '../../world/water/rainText';

// Italian: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Short sentences: a child of six should be able to read them. Keep nl-rain.ts and en-rain.ts in step.

const text: RainText = {
  job: {
    title: 'Cattura la pioggia',
    intro: ['La pioggia dei tetti finisce dritta nel tombino. Che spreco!', 'Raccoglila nelle botti [[regenton]], in tre case.'],
    done: ['I giardini hanno ricevuto acqua dalle tue botti!', 'Mettere da parte la pioggia per i giorni asciutti è intelligente.'],
    steps: [
      'Posa la grondaia fino alla botte [[regenton]] in tre case ({n} di {of})',
      'Posa i tappeti di sedum [[sedummat]] sul tetto del capanno delle bici ({n} di {of})',
      'Lascia che la pioggia riempia le botti',
      'Innaffia i giardini asciutti con l’acqua delle tue botti ({n} di {of})',
    ],
    labels: ['Posa la grondaia', 'Posa sul tetto', 'Guarda', 'Innaffia'],
  },
  labels: {
    gutter: 'Posa la grondaia',
    gutterAgain: 'Guarda la grondaia',
    mat: 'Prendi un tappeto',
    roof: 'Posa sul tetto',
    fill: 'Riempi l’annaffiatoio',
    water: 'Innaffia',
  },
  hints: {
    barrelIn: 'La botte è a posto! Guarda come si riempie.',
    matTaken: 'Porta il tappeto di sedum [[sedummat]] al capanno delle bici.',
    needMat: 'Prendi un tappeto di sedum [[sedummat]] dalla pila.',
    roofMore: 'Steso! Ne mancano {n}.',
    roofDone: 'Il tetto è verde! Beve la pioggia.',
    rainComes: 'Arriva la pioggia. Le botti si riempiono!',
    dryComes: 'Ora fa caldo e secco. Guarda i giardini!',
    thirsty: 'I giardini sono asciutti! Riempi l’annaffiatoio [[watering-can]] a una botte.',
    filled: 'Porta l’acqua a un giardino asciutto.',
    needCan: 'Prima riempi l’annaffiatoio [[watering-can]] a una botte.',
    empty: 'Questa botte è vuota. Prova con un’altra.',
    allEmpty: 'Tutte le botti sono vuote. Aspetta la pioggia.',
    wateredMore: 'Il giardino sta bevendo! Ne mancano {n}.',
    wateredAll: 'Tutti i giardini hanno acqua. Grazie alla tua pioggia!',
  },
  gutter: {
    title: 'Il percorso della grondaia',
    back: 'Indietro',
    intro: [
      'L’acqua piovana cade dritta nel tombino. Trascina le grondaie fino al muro. L’acqua deve finire nella botte. E quella che avanza deve andare al giardino!',
      'Qui la botte è lontana. Servono più grondaie. Attento: l’acqua scorre solo in discesa.',
      'Il tettuccio manda l’acqua dalla parte sbagliata. Portala alla botte con le grondaie. E poi al giardino!',
    ],
    test: 'Fai piovere',
    build: 'Continua a costruire',
    done: 'Fatto',
    running: 'Arriva la pioggia. Guarda dove va l’acqua!',
    drain: 'Guarda: l’acqua cade dritta nel tombino e sparisce. Appendi le grondaie e prendila!',
    street: 'Splash! L’acqua cade sulla strada. Deve andare nella botte. Guarda dove cade dalla grondaia.',
    past: 'Il giardino riceve acqua, ma la botte resta vuota. Così non hai niente per i giorni asciutti.',
    spill: 'La botte è piena e trabocca sulla strada. Porta quell’acqua al giardino con una grondaia.',
    right: 'Ce l’hai fatta! L’acqua scorre nella botte. E quella che avanza la beve il giardino.',
    way: 'Guarda, i posti gialli mostrano la strada. Lì vanno le grondaie.',
    noFit: 'Questa grondaia non può stare lì. Cerca un posto libero sul muro.',
    barrel: 'botte',
    garden: 'giardino',
    tray: 'Grondaie',
  },
};

export default text;
