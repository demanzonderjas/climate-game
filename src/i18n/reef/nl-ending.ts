import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';

// De teksten van job telling (Dutch is the source; English in en-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: {
    title: 'De grote telling',
    intro: ['Weet je nog hoeveel dieren je telde bij de rand van het rif?', 'Duik daar nog één keer en tel opnieuw!'],
    done: ['Je telde twee keer. Het rif werd beter door iedereen samen!', 'Dank je wel, klimaatkanjer!'],
    steps: ['Duik bij de rand van het rif en tel opnieuw', 'Maak de staven op het bord van Lani', 'Geef elk eiland een stuk [[taartpunt]] taart ({n}/{of})', 'Vier feest met Bo'],
    labels: ['Tel', 'Bord', 'Taart', 'Feest'],
  },
};

export const text: EndingText = {
  labels: { board: 'Telbord', slice: 'Stuk taart', greet: 'Taart voor {who}', party: 'Disco!', discoOff: 'Disco uit', discoOn: 'Disco aan' },
  hints: {
    counted: 'Geteld! Breng de [[duiklei]] lei naar Lani.',
    boardDone: 'Wat een verschil! Kijk, er komt een boot aan.',
    boat: 'Mensen van alle eilanden komen. Er is taart!',
    toBo: 'Tik op Bo voor het feest!',
    toCake: 'Pak een stuk [[taartpunt]] taart en breng het naar een eiland.',
    giveSlice: 'Geef het aan een eiland zonder taart.',
    toLab: 'Ga naar Lani in het riflab.',
    toBeach: 'Er komt bezoek! Ga naar de steiger.',
  },
  hello: {
    kanjer: 'Mmm, taart! Wij komen van Kanjereiland!',
    stad: 'Dank je! Wij komen van Stadseiland!',
    boer: 'Lekker! Wij komen van Boereneiland!',
    ijs: 'Mmm! Wij komen van IJseiland!',
    water: 'Dank je wel! Wij komen van Waterland!',
  },
  told: {
    kanjer: 'Sam: Wij plantten bomen en de kolencentrale ging uit. Minder CO2, dus minder warmte voor de zee.',
    stad: 'Mo: In de stad fietsen we en de zon geeft stroom. Zo maken we de aarde en de zee minder warm.',
    boer: 'Bram: Wij eten onze eigen groente en minder vlees. En er spoelt geen gif meer naar de zee.',
    ijs: 'Noor: Wij meten het ijs. Minder warmte: dan smelt het minder en stijgt de zee minder.',
    water: 'Jet: Wij vangen regen op en houden het water schoon. Schoon water is goed voor de zee.',
  },
  board: {
    title: 'Het telbord van Lani',
    back: 'Klaar',
    first: 'Eerst',
    now: 'Nu',
    how: 'Kijk op de lei. Sleep voor elk dier een blokje naar de staaf "Nu".',
    tooMany: 'Zoveel telde je niet. Kijk nog eens op de lei.',
    built: '{n} {a}. Net als op de lei!',
    allBuilt: 'Alle staven staan op het bord!',
    most: 'Welk dier kwam het meest terug? Tik erop.',
    mostWrong: 'Kijk naar het verschil tussen de twee staven.',
    mostRight: 'Ja! De {a} kwamen het meest terug.',
    newKinds: 'Welke dieren waren er de eerste keer nog niet? Tik ze allemaal aan.',
    newWrong: 'Dat dier was er de eerste keer al.',
    newRight: 'Goed zo! Die dieren zijn terug, omdat het rif beter is.',
    sum: 'De eerste keer telde je {a} dieren. Nu {b}. Hoeveel meer is dat?',
    sumWrong: 'Tel van {a} verder tot {b}.',
    sumRight: 'Ja, {n} dieren meer!',
    why: 'Tellen laat zien wat er veranderd is. En het veranderde door alles samen: minder vuil hier, en minder warmte door alle eilanden.',
    done: 'Klaar',
  },
  names: {
    'vis-zij': 'rifvisjes',
    clownvis: 'clownvissen',
    papegaaivis: 'papegaaivissen',
    'schildpad-zij': 'schildpadden',
    zeepaardje: 'zeepaardjes',
    rog: 'roggen',
    octopus: 'octopussen',
  },
};
