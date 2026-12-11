import type { JobText } from '../../world/isles/types';
import type { EndingText } from '../../world/reef/ending';

// The texts of job telling (German; Dutch is the source: nl-ending.ts).

export const jobs: Record<string, JobText> = {
  telling: {
    title: 'Die große Zählung',
    intro: ['Weißt du noch, wie viele Tiere du am Rand des Riffs gezählt hast?', 'Tauche noch einmal dorthin und zähle nochmal!'],
    done: ['Du hast zweimal gezählt. Das Riff ist besser geworden, durch alle zusammen!', 'Danke, Klimaheld!'],
    steps: ['Tauche am Riffrand und zähle nochmal', 'Mach die Balken auf Lanis Tafel', 'Gib jeder Insel ein [[taartpunt]] Stück Kuchen ({n}/{of})', 'Feiere mit Bo'],
    labels: ['Zählen', 'Tafel', 'Kuchen', 'Feiern'],
  },
};

export const text: EndingText = {
  labels: { board: 'Zähltafel', slice: 'Stück Kuchen', greet: 'Kuchen für {who}', party: 'Disco!', discoOff: 'Disco aus', discoOn: 'Disco an' },
  hints: {
    counted: 'Gezählt! Bring die [[duiklei]] Schiefertafel zu Lani.',
    boardDone: 'Was für ein Unterschied! Schau, ein Boot kommt.',
    boat: 'Menschen von allen Inseln kommen. Es gibt Kuchen!',
    toBo: 'Tippe auf Bo für die Feier!',
    toCake: 'Nimm ein [[taartpunt]] Stück Kuchen und bring es zu einer Insel.',
    giveSlice: 'Gib es einer Insel ohne Kuchen.',
    toLab: 'Geh zu Lani ins Riff-Labor.',
    toBeach: 'Besuch kommt! Geh zum Steg.',
  },
  hello: {
    kanjer: 'Mmh, Kuchen! Wir kommen von der Heldeninsel!',
    stad: 'Danke! Wir kommen von der Stadtinsel!',
    boer: 'Lecker! Wir kommen von der Bauerninsel!',
    ijs: 'Mmh! Wir kommen von der Eisinsel!',
    water: 'Danke! Wir kommen von Wasserland!',
  },
  told: {
    kanjer: 'Sam: Wir haben Bäume gepflanzt und das Kohlekraftwerk ist aus. Weniger CO2, also weniger Wärme für das Meer.',
    stad: 'Mo: Auf der Stadtinsel fahren wir Rad und die Sonne gibt uns Strom. Das hält die Erde und das Meer kühler.',
    boer: 'Ben: Wir essen unser eigenes Gemüse und weniger Fleisch. Und kein Gift wird mehr ins Meer gespült.',
    ijs: 'Nora: Wir messen das Eis. Weniger Wärme: Dann schmilzt es weniger und das Meer steigt weniger.',
    water: 'Jette: Wir fangen den Regen auf und halten das Wasser sauber. Sauberes Wasser ist gut für das Meer.',
  },
  board: {
    title: 'Lanis Zähltafel',
    back: 'Fertig',
    first: 'Erst',
    now: 'Jetzt',
    how: 'Schau auf die Schiefertafel. Zieh für jedes Tier einen Block auf den Balken „Jetzt“.',
    tooMany: 'So viele hast du nicht gezählt. Schau nochmal auf die Schiefertafel.',
    built: '{n} {a}. Genau wie auf der Schiefertafel!',
    allBuilt: 'Alle Balken sind auf der Tafel!',
    most: 'Welches Tier ist am meisten zurückgekommen? Tippe darauf.',
    mostWrong: 'Schau auf den Unterschied zwischen den beiden Balken.',
    mostRight: 'Ja! Am meisten zurückgekommen sind: {a}.',
    newKinds: 'Welche Tiere waren beim ersten Mal nicht da? Tippe alle an.',
    newWrong: 'Dieses Tier war beim ersten Mal schon da.',
    newRight: 'Gut gemacht! Diese Tiere sind zurück, weil das Riff besser ist.',
    sum: 'Beim ersten Mal hast du {a} Tiere gezählt. Jetzt {b}. Wie viele mehr sind das?',
    sumWrong: 'Zähl von {a} weiter bis {b}.',
    sumRight: 'Ja, {n} Tiere mehr!',
    why: 'Zählen zeigt, was sich verändert hat. Und es hat sich durch alles zusammen verändert: weniger Schmutz hier und weniger Wärme durch alle Inseln.',
    done: 'Fertig',
  },
  names: {
    'vis-zij': 'Riff-Fische',
    clownvis: 'Clownfische',
    papegaaivis: 'Papageienfische',
    'schildpad-zij': 'Schildkröten',
    zeepaardje: 'Seepferdchen',
    rog: 'Rochen',
    octopus: 'Kraken',
  },
};
