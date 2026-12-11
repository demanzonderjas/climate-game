import type { RiverText } from '../../world/water/riverText';

// Italian: room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Short sentences: a child of six should be able to read them. Keep nl-river.ts and en-river.ts in step.

const text: RiverText = {
  job: {
    title: 'Dai spazio al fiume',
    intro: ['Dai spazio all’acqua. Così il fiume resta più basso.', 'Prima guarda il tavolo di sabbia [[zandtafel]], ai piedi dell’argine.'],
    done: ['Il fiume ha spazio!', 'L’acqua si allarga. Così vicino al villaggio resta più bassa.'],
    steps: ['Prova tre fiumi al tavolo di sabbia [[zandtafel]]', 'Scava il canale: {n} di {of}', 'Porta la pecora [[schaap]] sul rialzo', 'Apri la chiusa [[inlaat]]'],
    labels: ['Prova', 'Scava', 'Vieni', 'Apri'],
  },
  labels: {
    table: 'Tavolo di sabbia',
    spade: 'Prendi la pala',
    back: 'Rimetti a posto',
    dig: 'Scava',
    come: 'Vieni',
    pet: 'Accarezza',
    inlet: 'Apri',
    test: 'Piena',
  },
  hints: {
    tableFirst: 'Prima vai al tavolo di sabbia [[zandtafel]].',
    toSpade: 'Prendi la pala [[graafschep]] vicino al fiume.',
    needSpade: 'Prima prendi la pala [[graafschep]]. Segui la freccia.',
    gotSpade: 'Scava tra i paletti.',
    sod: 'Scava ancora!',
    dug: 'Scavato: {n} di {of}!',
    allDug: 'Il canale è pronto! Porta la pecora [[schaap]] sul rialzo.',
    allDugGate: 'Il canale è pronto! Ora la chiusa può aprirsi.',
    follow: 'Porta la pecora [[schaap]] sul rialzo. Segui la freccia.',
    stay: 'Torna indietro e la pecora ti seguirà di nuovo.',
    onMound: 'Le pecore stanno all’asciutto sul rialzo.',
    wetSheep: 'Piedi bagnati! Porta la pecora [[schaap]] sul rialzo.',
    digFirst: 'Prima scava tutti gli otto tratti.',
    sheepFirst: 'Aspetta! Prima le pecore sul rialzo.',
    opened: 'La chiusa è aperta! Guarda, arriva l’acqua!',
    test: 'Arriva la piena. Guarda il canale!',
    wadeChannel: 'Acqua nel canale: qui il fiume ha spazio.',
  },
  table: {
    title: 'Il tavolo di sabbia',
    back: 'Indietro',
    names: { narrow: 'Stretto, con argini alti', plain: 'Largo', channel: 'Largo, con un canale' },
    seen: {
      narrow: 'L’acqua non sa dove andare. Sale fino in cima all’argine... e lo scavalca!',
      plain: 'L’acqua si allarga sulla terra accanto al fiume. Resta molto più bassa.',
      channel: 'L’acqua ha anche un canale in più. Guarda quanto resta bassa!',
    },
    guess: 'Tre fiumi di sabbia. Tra poco arriva tanta acqua. Quale tiene il villaggio più asciutto? Metti lì la tua bandierina.',
    guessed: 'Pensi: {name}. Sarà giusto? Proviamo!',
    test: 'Prova',
    pour: 'Trascina l’annaffiatoio su un fiume. Ogni fiume riceve la stessa quantità d’acqua.',
    pouring: 'Arriva l’acqua...',
    high: 'Bagnato: {n}',
    ask: 'Guarda i misuratori vicino ai villaggi. In quale fiume l’acqua è rimasta più bassa?',
    wrong: 'Guarda ancora. Conta le strisce bagnate sul misuratore.',
    show: 'Guarda, è questo: qui sono bagnate solo {n} strisce.',
    rightGuess: 'Sì! Avevi indovinato. Il fiume con il canale tiene il villaggio più asciutto.',
    otherGuess: 'Sì! Prima pensavi: {name}. Ora lo sai di sicuro: il canale funziona meglio. A questo serve una prova!',
    next: 'Avanti',
    why: 'Gli argini alti stringono il fiume. Allora l’acqua deve salire. Dagli spazio e resta bassa. Con un canale, ancora più bassa.',
    done: 'Fatto',
    flag: 'La tua bandierina',
    can: 'L’annaffiatoio',
  },
};

export default text;
