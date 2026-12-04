import type { DroughtText } from '../../world/water/droughtText';

// Dutch (the source): a dry summer: the weirs, the wet marsh, the water tank sums.
// Short sentences: a child of six should be able to read them. Keep nl-drought.ts and en-drought.ts in step.

const text: DroughtText = {
  job: {
    title: 'Houd het water vast',
    intro: [
      'Poeh, wat een droge zomer! De sloten staan bijna leeg en de akker scheurt.',
      'In de polder staan stuwen in de sloot. Zet ze goed: dan loopt het water niet meer weg.',
      'Het moeras droogt ook uit. Plant er riet en sluit de afvoer. En reken bij Sami uit hoeveel water een huis op een dag gebruikt!',
    ],
    done: [
      'Er is water genoeg, ook in een droge zomer!',
      'Houd water vast waar het valt. Een nat moeras bewaart water, en de CO₂ blijft in de grond.',
      'En wie thuis zuinig is, houdt water over.',
    ],
    steps: [
      'Zet de stuwen in de sloten van de polder ({n} van {of})',
      'Plant riet in het moeras ({n} van {of})',
      'Sluit de afvoer van het moeras',
      'Reken met de watertank bij Sami ({n} van {of})',
    ],
    labels: ['Zet de stuw', 'Plant', 'Sluit', 'Reken uit'],
  },
  labels: {
    weir: 'Zet de stuw',
    weirAgain: 'Zet de stuw nog eens',
    take: 'Pak een rietplant',
    plant: 'Plant het riet',
    drain: 'Sluit de afvoer',
    tank: 'Reken uit',
    tankAgain: 'Reken nog eens',
  },
  hints: {
    marshDry: 'Het moeras is droog en zakt in. Zie je de grijze wolkjes? Droog veen laat CO₂ los. Dat warmt de aarde op.',
    already: 'Je hebt al een rietplant vast! Breng die eerst naar een kale plek bij de plas. Volg de gele pijl.',
    toSpot: 'Breng het riet naar een kale plek bij de plas.',
    planted: 'Die staat! Riet houdt het water vast. Nog {n}.',
    reedsDone: 'Al het riet staat! Sluit nu de afvoer. Dan loopt het water niet meer weg.',
    drainShut: 'De afvoer is dicht. Het water blijft nu in het moeras. Plant er riet bij!',
    marshWet: 'Het moeras is weer nat! Nat veen bewaart water voor droge dagen. En de CO₂ blijft in de grond.',
    weirSet: 'De stuw staat goed. Kijk, het water blijft in de sloot! Nog {n}.',
    weirsDone: 'Alle stuwen staan goed! De sloten houden hun water vast, ook als het droog is.',
  },
  weirs: {
    title: 'De stuwen',
    back: 'Terug',
    rounds: [
      {
        ask: 'De stuwen staan laag. Al het water loopt weg! Sleep elke stuw omhoog, tot de wortels in het water staan.',
        right: 'Elk veld heeft water! Een stuw houdt het water vast in de sloot.',
      },
      {
        ask: 'Hier staat een stuw te hoog. Het water loopt over het veld! Zet elke stuw goed: niet te hoog en niet te laag.',
        right: 'Niet te nat en niet te droog! Met een stuw regel je het water voor het hele veld.',
      },
      {
        ask: 'Het middelste veld ligt hoog. Kijk goed: een hoge stuw houdt ook het water vóór de stuw ervoor tegen.',
        right: 'Knap! Eén stuw kan het water voor twee velden vasthouden.',
      },
    ],
    states: { dry: 'te droog', ok: 'goed', flood: 'te nat' },
    signs: { inflow: 'Hier komt het water', canal: 'Naar de vaart' },
    help: {
      dryUp: 'Veld {field} is te droog. Zet stuw {weir} hoger.',
      floodDown: 'Veld {field} is te nat. Zet stuw {weir} lager.',
      marks: 'Kijk naar de gele streep bij elke stuw. Zo hoog moet hij staan.',
    },
    notYet: 'Nog niet goed. De wortels moeten in het water staan. Maar het veld mag niet onderlopen.',
    done: 'Draai de stuw vast',
  },
  budget: {
    title: 'De watertank',
    back: 'Terug',
    day: 'Dag {n}',
    units: { bucket: ['emmer', 'emmers'], litre: ['liter', 'liter'] },
    bucketIs: 'Eén emmer is 10 liter.',
    needs: { wash: 'Wassen', toilet: 'De wc', teeth: 'Tanden poetsen', garden: 'De tuin', drink: 'Drinken en koken', dishes: 'Afwassen', laundry: 'De was' },
    uses: {
      shower: 'Korte douche',
      longShower: 'Lange douche',
      bath: 'In bad',
      flush: 'Doorspoelen',
      cup: 'Met een beker',
      tapOn: 'Kraan aan',
      barrel: 'Met regenwater',
      hose: 'Met de tuinslang',
      drink: 'Drinken en koken',
      dishes: 'In een teiltje',
      laundry: 'Vandaag wassen',
      laundryLater: 'Wachten tot de trommel vol is',
    },
    asks: {
      shower: 'Je doucht {a} minuten. Elke minuut kost {b} {unit}. Hoeveel is dat samen?',
      flush: 'Je spoelt de wc {a} keer door. Elke keer kost {b} {unit}. Hoeveel is dat samen?',
      tapOn: 'Je poetst {a} minuten met de kraan aan. Elke minuut kost {b} {unit}. Hoeveel is dat samen?',
      hose: 'Je sproeit {a} minuten met de tuinslang. Elke minuut kost {b} {unit}. Hoeveel is dat samen?',
    },
    askWrong: 'Tel nog eens. Elk plaatje is één keer.',
    askHelp: 'We tellen samen: {sum}.',
    askRight: 'Goed! Dat kost {n} {unit}.',
    choose: 'In de tank zit {tank} {unit} voor vandaag. Kies in elke rij één manier: sleep hem naar de tank. Past alles erin?',
    chooseDry: 'Het is al weken droog. Vandaag zit er maar {tank} {unit} in de tank. Kies in elke rij één manier. Past alles erin?',
    missing: 'Kies eerst in elke rij één manier.',
    test: 'Draai de kraan open',
    over: 'Dat past niet! De tank is leeg voor de dag om is. Je komt {n} {unit} te kort.',
    overHelp: 'Je komt {n} {unit} te kort. Kies de zuinige manier: die knippert.',
    fits: 'Het past! In de tank zat {tank} {unit}. Je gebruikt {used}. Hoeveel blijft er over?',
    leftWrong: 'Kijk nog eens naar de tank. Hoeveel blauw is er nog?',
    leftHelp: 'We rekenen samen: {sum}.',
    left: 'Er blijft {n} {unit} over. Dat is water voor een droge dag!',
    leftNone: 'Precies op! Er blijft niets over. Het past maar net.',
    full: 'vol',
    free: 'over',
    short: 'te kort',
    nothing: 'niets',
    go: 'Verder',
    next: 'Volgende dag',
    done: 'Klaar',
    lessons: [
      'Een bad kost veel meer water dan een korte douche. En de kraan dicht bij het poetsen scheelt ook!',
      'In een droge zomer telt elke druppel. Regenwater uit de ton kost geen drinkwater!',
    ],
  },
};

export default text;
